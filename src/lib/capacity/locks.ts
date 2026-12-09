import type { FulfilmentMethod } from '../schemas';

/**
 * Capacity is enforced with one lock item per unit of capacity ("seat"). A seat
 * item's `_id` is deterministic (`<scope>|<seat>`), and claiming it is an
 * insert: the store's primary-key uniqueness makes exactly one concurrent
 * insert win, so two requests can never both take the last seat. This avoids
 * read-then-write counting, which cannot prevent overbooking.
 *
 * Removing a lock is the one step the store cannot make conditional, so a lock
 * with an expiry is only ever removed by whoever wins its *removal token* (see
 * `removeExclusively`). Without that, two claimers that both saw the same
 * lapsed seat could interleave read → (other claimer reclaims) → remove, and
 * the slow one would delete the seat the other had just taken: both would be
 * told they hold it.
 */

export type LockKind = 'slot' | 'day';

export interface LockScope {
  kind: LockKind;
  method: FulfilmentMethod;
  localDate: string;
  /** `day` for day-level locks. */
  slotId: string;
}

export interface LockRecord extends LockScope {
  _id: string;
  scopeKey: string;
  reservationId: string;
  /** Null once the reservation is confirmed against an order. */
  expiresAt: Date | null;
}

export interface LockStore {
  /** Must fail with 'duplicate' when an item with the same `_id` already exists. */
  insert(lock: LockRecord): Promise<'inserted' | 'duplicate'>;
  get(id: string): Promise<LockRecord | null>;
  remove(id: string): Promise<void>;
  listByScope(scopeKey: string): Promise<LockRecord[]>;
  setExpiry(id: string, expiresAt: Date | null): Promise<void>;
}

export function scopeKeyOf(scope: LockScope): string {
  return `${scope.kind}|${scope.method}|${scope.localDate}|${scope.slotId}`;
}

export function isLockActive(lock: Pick<LockRecord, 'expiresAt'>, now: Date): boolean {
  return lock.expiresAt === null || lock.expiresAt.getTime() > now.getTime();
}

/** One token per lock generation: the same seat re-taken later gets a new token. */
function removalTokenId(lock: LockRecord): string {
  return `${lock._id}|rm|${lock.reservationId}|${lock.expiresAt?.getTime() ?? 'none'}`;
}

/**
 * Removes `lock` only if this caller wins its removal token (a unique insert),
 * so of every party racing to remove the same lock generation exactly one
 * does. Tokens are stored already expired under their own scope key, so they
 * never count as capacity. Returns true when this caller removed the lock.
 */
async function removeExclusively(store: LockStore, lock: LockRecord, actor: string, now: Date): Promise<boolean> {
  const token: LockRecord = {
    ...lock,
    _id: removalTokenId(lock),
    scopeKey: `rm|${lock.scopeKey}`,
    reservationId: actor,
    expiresAt: now,
  };
  if ((await store.insert(token)) === 'duplicate') return false;
  await store.remove(lock._id);
  return true;
}

async function reclaimIfExpired(store: LockStore, seen: LockRecord, claimant: string, now: Date): Promise<void> {
  // Re-read so a lock re-claimed since the listing is left alone; the token
  // then makes sure only one claimer removes this lapsed generation.
  const fresh = await store.get(seen._id);
  if (!fresh || fresh.reservationId !== seen.reservationId || isLockActive(fresh, now)) return;
  if (fresh.expiresAt?.getTime() !== seen.expiresAt?.getTime()) return;
  await removeExclusively(store, fresh, claimant, now);
}

/**
 * Claims one seat of `capacity` for `reservationId`. With `capacity` 0 the
 * scope is unlimited: a seat keyed by the reservation is still written so usage
 * can be counted. Returns the lock ID, or null when every seat is taken.
 */
export async function claimSeat(
  store: LockStore,
  scope: LockScope,
  capacity: number,
  reservationId: string,
  expiresAt: Date | null,
  now: Date,
): Promise<string | null> {
  const scopeKey = scopeKeyOf(scope);
  const base = { ...scope, scopeKey, reservationId, expiresAt };

  if (capacity <= 0) {
    const id = `${scopeKey}|r:${reservationId}`;
    const result = await store.insert({ ...base, _id: id });
    if (result === 'inserted') return id;
    const existing = await store.get(id);
    return existing?.reservationId === reservationId ? id : null;
  }

  const existing = new Map((await store.listByScope(scopeKey)).map((l) => [l._id, l]));
  for (const held of existing.values()) {
    if (held.reservationId === reservationId && isLockActive(held, now)) return held._id;
  }

  for (let seat = 0; seat < capacity; seat += 1) {
    const id = `${scopeKey}|${seat}`;
    const seen = existing.get(id);
    if (seen && isLockActive(seen, now)) continue;
    if (seen) await reclaimIfExpired(store, seen, reservationId, now);

    const result = await store.insert({ ...base, _id: id });
    if (result === 'duplicate') continue;
    // Confirm ownership: guards the narrow window where a concurrent reclaim
    // removed and replaced this seat between our insert and now.
    const verify = await store.get(id);
    if (verify?.reservationId === reservationId) return id;
  }
  return null;
}

/** Removes locks only when they still belong to `reservationId`. */
export async function releaseLocks(
  store: LockStore,
  lockIds: string[],
  reservationId: string,
  now = new Date(),
): Promise<void> {
  for (const id of lockIds) {
    const lock = await store.get(id);
    if (!lock || lock.reservationId !== reservationId) continue;
    // A lock with an expiry may lapse and be reclaimed at any moment, so it is
    // removed through the same token as reclaims. Confirmed locks (no expiry)
    // can never be reclaimed, so a plain remove is safe.
    if (lock.expiresAt === null) await store.remove(id);
    else await removeExclusively(store, lock, reservationId, now);
  }
}

/** True when every lock still exists and belongs to the reservation. */
export async function ownsAllLocks(
  store: LockStore,
  lockIds: string[],
  reservationId: string,
  now?: Date,
): Promise<boolean> {
  for (const id of lockIds) {
    const lock = await store.get(id);
    if (!lock || lock.reservationId !== reservationId) return false;
    // With `now`, a lapsed lock is not owned: anyone may reclaim it at any
    // moment, so it must be re-claimed before it can be confirmed.
    if (now && !isLockActive(lock, now)) return false;
  }
  return true;
}
