import { CUE } from "../cues";
import { C, FONT } from "../tokens";
import { Calendar, SLOTS, SlotCard } from "./Checkout";
import { Icon, Toggle, card, ease, enterLeave, flip, press } from "../ui";

const SUNDAYS = new Set([6, 13, 20, 27]);
const COUNTS = ["4 left", "3 left", "2 left", "1 left", "Full"];

/** Bars 12-14: a slot fills up to Full; a holiday closure and the daily cut-off remove dates. */
export function Capacity({ t }: { t: number }) {
  const left = enterLeave(t, CUE.capIn, CUE.capOut - 0.2);
  const right = enterLeave(t, CUE.capIn + 0.25, CUE.capOut - 0.2);
  if (!left.visible && !right.visible) return null;

  const tick = flip(t, CUE.capTicks);
  const afternoon = { name: "Afternoon", time: "1 PM – 3 PM", left: COUNTS[tick.index], full: tick.index === COUNTS.length - 1 };
  const bump = CUE.capTicks.reduce((s, at) => s * press(t, at), 1);
  const closure = ease(t, CUE.closureIn, 0.35);
  const cutoff = ease(t, CUE.cutoffOn, 0.2);

  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT, color: C.ink }}>
      {/* Slot capacity */}
      <div style={{ ...card, left: 150, top: 240, width: 700, height: 600, ...left.style }}>
        <div style={{ position: "absolute", left: 40, top: 36, display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ display: "grid", placeItems: "center", width: 48, height: 48, borderRadius: 12, background: "#eef4ff", color: "#116dff" }}>
            <Icon name="clock" size={26} />
          </span>
          <div>
            <div style={{ fontSize: 26, fontWeight: 650 }}>Orders per slot</div>
            <div style={{ fontSize: 18, color: C.muted, marginTop: 2 }}>Wed, Dec 9 · 4 orders per slot</div>
          </div>
        </div>
        <div style={{ position: "absolute", left: 40, top: 150, width: 620, height: 410, borderRadius: 12, background: C.panel }}>
          <div style={{ position: "absolute", left: 0, top: 0, scale: "1.3", transformOrigin: "0 0" }}>
            <SlotCard slot={{ ...SLOTS[0], left: "2 left" }} selected={0} style={{ left: 14, top: 16 }} />
            <SlotCard slot={SLOTS[1]} selected={0} style={{ left: 245, top: 16 }} />
            <SlotCard slot={afternoon} selected={0} style={{ left: 14, top: 140, scale: String(bump) }} />
            <SlotCard slot={SLOTS[3]} selected={0} style={{ left: 245, top: 140 }} />
          </div>
          <div style={{ position: "absolute", left: 24, right: 24, bottom: 28, display: "flex", alignItems: "center", gap: 12, fontSize: 20, color: "#3f3f46" }}>
            <span style={{ opacity: ease(t, CUE.capTicks[3], 0.3), display: "flex", alignItems: "center", gap: 10 }}>
              <Icon name="ban" size={22} color={C.muted} />
              A full slot can't be booked at checkout.
            </span>
          </div>
        </div>
      </div>

      {/* Closures and cut-off */}
      <div style={{ ...card, left: 900, top: 240, width: 870, height: 600, ...right.style }}>
        <div style={{ position: "absolute", left: 40, top: 36, display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ display: "grid", placeItems: "center", width: 48, height: 48, borderRadius: 12, background: "#eef4ff", color: "#116dff" }}>
            <Icon name="calendar" size={26} />
          </span>
          <div>
            <div style={{ fontSize: 26, fontWeight: 650 }}>Closures &amp; cut-offs</div>
            <div style={{ fontSize: 18, color: C.muted, marginTop: 2 }}>Today is Tue, Dec 8</div>
          </div>
        </div>
        <div style={{ position: "absolute", left: 40, top: 150 }}>
          <Calendar
            t={t}
            closed={SUNDAYS}
            blocked={[
              { day: 24, at: CUE.closureDays[0] },
              { day: 25, at: CUE.closureDays[1] },
              { day: 26, at: CUE.closureDays[2] },
              { day: 8, at: CUE.cutoffDay },
            ]}
          />
        </div>
        <div style={{ position: "absolute", left: 540, top: 150, width: 290, display: "grid", gap: 20 }}>
          <div style={{ opacity: closure, translate: `0 ${(1 - closure) * 14}px`, padding: "18px 20px", borderRadius: 10, border: `1px solid ${C.line}` }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: C.muted, letterSpacing: "0.05em" }}>CLOSURE PERIOD</div>
            <div style={{ fontSize: 21, fontWeight: 600, marginTop: 8 }}>Holiday break</div>
            <div style={{ fontSize: 18, color: "#3f3f46", marginTop: 2 }}>Dec 24 – Dec 26</div>
          </div>
          <div style={{ opacity: ease(t, CUE.closureDays[2], 0.3), padding: "18px 20px", borderRadius: 10, border: `1px solid ${C.line}` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 21, fontWeight: 600 }}>Daily cut-off</span>
              <Toggle on={cutoff} />
            </div>
            <div style={{ fontSize: 26, fontWeight: 650, marginTop: 8, color: cutoff > 0.5 ? C.ink : C.disabled }}>5:00 PM</div>
            <div style={{ fontSize: 16, color: C.muted, marginTop: 6, lineHeight: 1.4 }}>Orders placed after this time are treated as if placed the next day.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
