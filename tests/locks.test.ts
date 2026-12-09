import { describe, expect, it } from 'vitest';
import {
  claimSeat,
  ownsAllLocks,
  releaseLocks,
  type LockRecord,
  type LockScope,
  type LockStore,
} from '../src/lib/capacity/locks';

/** In-memory store with the same uniqueness contract as Wix Data `_id`s, and real interleaving. */
class MemoryLockStore implements LockStore {
  items = new Map<string, LockRecord>();
  private tick = () => new Promise<void>((resolve) => setTimeout(resolve, Math.random() * 3));

  async insert(lock: LockRecord) {
    await this.tick();
    if (this.items.has(lock._id)) return 'duplicate' as const;
    this.items.set(lock._id, { ...lock });
    return 'inserted' as const;
  }
  async get(id: string) {
    await this.tick();
    const lock = this.items.get(id);
    return lock ? { ...lock } : null;
  }
  async remove(id: string) {
    await this.tick();
    this.items.delete(id);
  }
  async listByScope(scopeKey: string) {
    await this.tick();
    return [...this.items.values()].filter((l) => l.scopeKey === scopeKey).map((l) => ({ ...l }));
  }
  async setExpiry(id: string, expiresAt: Date | null) {
    const lock = this.items.get(id);
    if (lock) lock.expiresAt = expiresAt;
  }
}

const scope: LockScope = { kind: 'slot', method: 'delivery', localDate: '2026-10-28', slotId: '0900-1100' };
const now = new Date('2026-10-27T10:00:00Z');
const later = new Date('2026-10-27T10:30:00Z');

describe('claimSeat', () => {
  it('lets only one of many simultaneous requests take the final seat', async () => {
    for (let run = 0; run < 25; run += 1) {
      const store = new MemoryLockStore();
      const results = await Promise.all(
        Array.from({ length: 8 }, (_, i) => claimSeat(store, scope, 1, `r${i}`, later, now)),
      );
      expect(results.filter((r) => r !== null)).toHaveLength(1);
      expect(store.items.size).toBe(1);
    }
  });

  it('never grants more seats than capacity under contention', async () => {
    const store = new MemoryLockStore();
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) => claimSeat(store, scope, 3, `r${i}`, later, now)),
    );
    expect(results.filter((r) => r !== null)).toHaveLength(3);
  });

  it('is idempotent for the same reservation', async () => {
    const store = new MemoryLockStore();
    const first = await claimSeat(store, scope, 2, 'r1', later, now);
    const again = await claimSeat(store, scope, 2, 'r1', later, now);
    expect(again).toBe(first);
    expect(store.items.size).toBe(1);
  });

  it('reclaims an expired hold but never a confirmed one', async () => {
    const store = new MemoryLockStore();
    await claimSeat(store, scope, 1, 'expired', new Date('2026-10-27T09:00:00Z'), now);
    expect(await claimSeat(store, scope, 1, 'fresh', later, now)).not.toBeNull();

    const confirmed = new MemoryLockStore();
    await claimSeat(confirmed, scope, 1, 'order', null, now);
    expect(await claimSeat(confirmed, scope, 1, 'other', later, now)).toBeNull();
  });

  it('lets only one of many simultaneous requests take over an expired seat', async () => {
    const past = new Date('2026-10-27T09:00:00Z');
    for (let run = 0; run < 1500; run += 1) {
      const store = new MemoryLockStore();
      await claimSeat(store, scope, 1, 'stale', past, past);
      const results = await Promise.all(
        Array.from({ length: 20 }, (_, i) => claimSeat(store, scope, 1, `r${i}`, later, now)),
      );
      expect(results.filter((r) => r !== null)).toHaveLength(1);
    }
  }, 60_000);

  it('counts unlimited scopes without blocking', async () => {
    const store = new MemoryLockStore();
    const ids = await Promise.all(['a', 'b', 'c'].map((r) => claimSeat(store, scope, 0, r, later, now)));
    expect(ids.every((id) => id !== null)).toBe(true);
    expect(store.items.size).toBe(3);
  });
});

describe('release and ownership', () => {
  it('releases only locks that still belong to the reservation', async () => {
    const store = new MemoryLockStore();
    const id = await claimSeat(store, scope, 1, 'r1', later, now);
    expect(id).not.toBeNull();
    if (!id) return;
    await releaseLocks(store, [id], 'someone-else');
    expect(await ownsAllLocks(store, [id], 'r1')).toBe(true);
    await releaseLocks(store, [id], 'r1');
    expect(await ownsAllLocks(store, [id], 'r1')).toBe(false);
  });
});

/**
 * Deterministic interleavings. Each actor gets its own view of one shared map;
 * an actor's `remove` can be held at a gate so another actor runs in between.
 */
function sharedStore() {
  const items = new Map<string, LockRecord>();
  const gates = new Map<string, Promise<void>>();
  const view = (actor: string): LockStore => ({
    async insert(lock) {
      if (items.has(lock._id)) return 'duplicate';
      items.set(lock._id, { ...lock });
      return 'inserted';
    },
    async get(id) {
      const lock = items.get(id);
      return lock ? { ...lock } : null;
    },
    async remove(id) {
      await gates.get(actor);
      items.delete(id);
    },
    async listByScope(key) {
      return [...items.values()].filter((l) => l.scopeKey === key).map((l) => ({ ...l }));
    },
    async setExpiry() {},
  });
  const gate = (actor: string) => {
    let open!: () => void;
    gates.set(actor, new Promise<void>((resolve) => (open = resolve)));
    return () => open();
  };
  const seatOwners = () =>
    [...items.values()].filter((l) => !l.scopeKey.startsWith('rm|')).map((l) => l.reservationId);
  return { view, gate, seatOwners };
}

const past = new Date('2026-10-27T09:00:00Z');
const flush = () => new Promise((resolve) => setTimeout(resolve, 5));

describe('lapsed-seat races', () => {
  it('a slow claimer cannot delete a seat another claimer just reclaimed', async () => {
    const { view, gate, seatOwners } = sharedStore();
    await claimSeat(view('stale'), scope, 1, 'stale', past, past);

    const openB = gate('B');
    const b = claimSeat(view('B'), scope, 1, 'B', later, now); // B sees the lapsed seat, stalls on remove
    await flush();
    const a = await claimSeat(view('A'), scope, 1, 'A', later, now); // A reclaims and verifies meanwhile
    openB();
    const bResult = await b;

    // Exactly one claimer is told it holds the seat, and it really does.
    expect([a, bResult].filter(Boolean)).toHaveLength(1);
    expect(seatOwners()).toEqual([a ? 'A' : 'B']);
  });

  it('a late release of a lapsed hold cannot delete the seat it was reclaimed into', async () => {
    const { view, gate, seatOwners } = sharedStore();
    const staleId = await claimSeat(view('stale'), scope, 1, 'stale', past, past);
    expect(staleId).not.toBeNull();

    const openRelease = gate('stale');
    const release = releaseLocks(view('stale'), [staleId!], 'stale', now); // e.g. the expiry sweeper
    await flush();
    const a = await claimSeat(view('A'), scope, 1, 'A', later, now);
    openRelease();
    await release;

    // Whichever side won the token removed the lapsed lock; A's seat survives.
    expect(seatOwners()).toEqual(a ? ['A'] : []);
    if (!a) expect(await claimSeat(view('A'), scope, 1, 'A', later, now)).not.toBeNull();
  });

  it('a lapsed lock no longer counts as owned when checked against the clock', async () => {
    const { view } = sharedStore();
    const id = await claimSeat(view('r1'), scope, 1, 'r1', past, past);
    expect(await ownsAllLocks(view('r1'), [id!], 'r1')).toBe(true);
    expect(await ownsAllLocks(view('r1'), [id!], 'r1', now)).toBe(false);
  });
});
