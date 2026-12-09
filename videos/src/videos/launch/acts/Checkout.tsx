import type { CSSProperties, ReactNode } from "react";
import { interpolateColors } from "remotion";
import { clamp01 } from "../../../kit/time";
import { CUE } from "../cues";
import { C } from "../tokens";
import { bodyToScreen, ease, press } from "../ui";

/**
 * Twin of the customer checkout widget (src/widget/render.ts) in the look of
 * market-listing/02-checkout-scheduling.png. Absolute layout so the cursor and
 * the magic move have exact targets. All coordinates are window-body relative.
 */
export const CO = {
  card: { x: 48, y: 96, w: 1040, h: 770 },
  cal: { x: 32, y: 232 }, // inside card
  cell: { w: 58, h: 50, pitchX: 64, pitchY: 56, top: 116, left: 14 },
  panel: { x: 530, y: 196, w: 478, h: 456 }, // inside card
  slot: { w: 215, h: 104, x0: 16, x1: 247, y0: 92, y1: 212 }, // inside panel
  summary: { x: 1120, y: 96, w: 512, h: 560 },
  button: { x: 24, y: 476, w: 464, h: 60 }, // inside summary
} as const;

/** December 2026 starts on a Tuesday. Mon-first grid. */
const DAYS: Array<number | null> = [null, ...Array.from({ length: 31 }, (_, i) => i + 1)];
const CLOSED = new Set([6, 13, 20, 25, 27, 29, 30, 31]);
const PAST = new Set([1, 2, 3, 4, 5, 7]);

function cellPos(day: number) {
  const index = DAYS.indexOf(day);
  return { col: index % 7, row: Math.floor(index / 7) };
}

/** Screen rect of a date cell. */
export function dateRect(day: number) {
  const { col, row } = cellPos(day);
  const p = bodyToScreen(CO.card.x + CO.cal.x + CO.cell.left + col * CO.cell.pitchX, CO.card.y + CO.cal.y + CO.cell.top + row * CO.cell.pitchY);
  return { x: p.x, y: p.y, w: CO.cell.w, h: CO.cell.h };
}

/** Screen rect of a slot card (0 morning, 1 midday, 2 afternoon, 3 late afternoon). */
export function slotRect(index: number) {
  const sx = index % 2 === 0 ? CO.slot.x0 : CO.slot.x1;
  const sy = index < 2 ? CO.slot.y0 : CO.slot.y1;
  const p = bodyToScreen(CO.card.x + CO.panel.x + sx, CO.card.y + CO.panel.y + sy);
  return { x: p.x, y: p.y, w: CO.slot.w, h: CO.slot.h };
}

export function continueRect() {
  const p = bodyToScreen(CO.summary.x + CO.button.x, CO.summary.y + CO.button.y);
  return { x: p.x, y: p.y, w: CO.button.w, h: CO.button.h };
}

export const SLOTS = [
  { name: "Morning", time: "9 AM – 11 AM", left: "3 left" },
  { name: "Midday", time: "11 AM – 1 PM", left: "5 left" },
  { name: "Afternoon", time: "1 PM – 3 PM", left: "Full", full: true },
  { name: "Late afternoon", time: "3 PM – 5 PM", left: "6 left" },
] as const;

/** One slot card. `selected` 0..1 animates the navy fill. */
export function SlotCard({ slot, selected, style }: { slot: { name: string; time: string; left: string; full?: boolean }; selected: number; style?: CSSProperties }) {
  const full = !!slot.full;
  return (
    <div
      style={{
        position: "absolute",
        width: CO.slot.w,
        height: CO.slot.h,
        borderRadius: 8,
        boxSizing: "border-box",
        padding: "16px 18px",
        background: full ? "#fafafa" : interpolateColors(selected, [0, 1], [C.white, C.navy]),
        border: `1px solid ${full ? "#eceef2" : interpolateColors(selected, [0, 1], [C.slotLine, C.navy])}`,
        color: full ? C.disabled : interpolateColors(selected, [0, 1], [C.ink, C.white]),
        ...style,
      }}
    >
      <div style={{ fontSize: 19, fontWeight: selected > 0.5 ? 600 : 500, lineHeight: 1.3 }}>{slot.name}</div>
      <div style={{ fontSize: 17, lineHeight: 1.35, opacity: full ? 1 : 0.85 }}>{slot.time}</div>
      <div style={{ fontSize: 15, marginTop: 6, fontWeight: 600 }}>{slot.left}</div>
    </div>
  );
}

export function Calendar({
  t,
  selected,
  blocked = [],
  closed = CLOSED,
}: {
  t: number;
  selected?: { day: number; at: number };
  blocked?: Array<{ day: number; at: number }>;
  closed?: ReadonlySet<number>;
}) {
  return (
    <div style={{ position: "relative", width: 470, height: 420, border: `1px solid ${C.slotLine}`, borderRadius: 10, background: C.white }}>
      <div style={{ position: "absolute", top: 26, left: 0, right: 0, display: "flex", justifyContent: "space-between", padding: "0 30px", fontSize: 20, fontWeight: 600 }}>
        <span style={{ color: C.muted }}>‹</span>December 2026<span style={{ color: C.muted }}>›</span>
      </div>
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
        <span key={d} style={{ position: "absolute", top: 80, left: CO.cell.left + i * CO.cell.pitchX, width: CO.cell.w, textAlign: "center", fontSize: 14, color: C.muted }}>
          {d}
        </span>
      ))}
      {DAYS.map((day, index) => {
        if (day === null) return null;
        const col = index % 7;
        const row = Math.floor(index / 7);
        const block = blocked.find((x) => x.day === day);
        const blockU = block ? ease(t, block.at, 0.25) : 0;
        const off = closed.has(day) || PAST.has(day);
        const sel = selected && selected.day === day ? ease(t, selected.at, 0.22) : 0;
        const cellBg = off ? "transparent" : interpolateColors(Math.max(sel, 0), [0, 1], [C.cell, C.navy]);
        return (
          <span
            key={day}
            data-target={`day-${day}`}
            style={{
              position: "absolute",
              left: CO.cell.left + col * CO.cell.pitchX,
              top: CO.cell.top + row * CO.cell.pitchY,
              width: CO.cell.w,
              height: CO.cell.h,
              borderRadius: 7,
              display: "grid",
              placeItems: "center",
              fontSize: 18,
              fontWeight: sel > 0.5 ? 700 : 500,
              background: blockU > 0 ? interpolateColors(blockU, [0, 1], [cellBg, "#ffffff"]) : cellBg,
              color: off ? C.disabled : blockU > 0 ? interpolateColors(blockU, [0, 1], [C.ink, C.disabled]) : interpolateColors(sel, [0, 1], [C.ink, C.white]),
              boxShadow: sel > 0 ? `0 0 0 ${2 * sel}px ${C.white}, 0 0 0 ${4 * sel}px ${C.navy}` : undefined,
              textDecoration: blockU > 0.5 ? "line-through" : undefined,
            }}
          >
            {day}
          </span>
        );
      })}
    </div>
  );
}

export function CheckoutBody({ t, swapOut }: { t: number; swapOut: number }) {
  const slotsShown = (i: number) => ease(t, CUE.slotsIn + i * 0.25, 0.3);
  const morningSel = ease(t, CUE.clickSlot, 0.22);
  const summary = ease(t, CUE.summaryIn, 0.3);
  const out = clamp01(swapOut);
  const fade: CSSProperties = { opacity: 1 - out, filter: out > 0 ? `blur(${out * 10}px)` : undefined };

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={fade}>
        <div style={{ position: "absolute", left: 48, top: 34, fontSize: 30, fontWeight: 700 }}>Hearth &amp; Bloom</div>
        <div style={{ position: "absolute", right: 48, top: 44, fontSize: 17, color: C.muted }}>
          1. Details › <b style={{ color: C.navy }}>2. Delivery &amp; schedule</b> › 3. Payment
        </div>

        {/* Main scheduling card */}
        <div style={{ position: "absolute", left: CO.card.x, top: CO.card.y, width: CO.card.w, height: CO.card.h, boxSizing: "border-box", border: `2px solid ${C.navy}`, borderRadius: 12, background: C.white }}>
          <div style={{ position: "absolute", left: 32, top: 28, fontSize: 26, fontWeight: 600 }}>Choose your delivery or pickup time</div>
          <div style={{ position: "absolute", left: 32, top: 70, fontSize: 18, color: "#4b5563" }}>Select a preferred window before completing your order.</div>
          <div style={{ position: "absolute", left: 32, top: 112, width: 976, height: 62, boxSizing: "border-box", border: `1px solid ${C.slotLine}`, borderRadius: 10, padding: 5, display: "flex", gap: 6 }}>
            <div style={{ flex: 1, borderRadius: 7, background: C.navy, color: C.white, display: "grid", placeItems: "center", fontSize: 19, fontWeight: 600 }}>Delivery</div>
            <div style={{ flex: 1, borderRadius: 7, display: "grid", placeItems: "center", fontSize: 19 }}>Pickup</div>
          </div>
          <div style={{ position: "absolute", left: 32, top: 196, fontSize: 18, fontWeight: 600 }}>Date</div>
          <div style={{ position: "absolute", left: CO.cal.x, top: CO.cal.y }}>
            <Calendar t={t} selected={{ day: 9, at: CUE.clickDate }} />
          </div>

          {/* Time panel */}
          <div style={{ position: "absolute", left: CO.panel.x, top: CO.panel.y, width: CO.panel.w, height: CO.panel.h, borderRadius: 10, background: C.panel }}>
            <div style={{ position: "absolute", left: 16, top: 18, fontSize: 18, fontWeight: 600 }}>Time</div>
            <div style={{ position: "absolute", left: 16, top: 50, fontSize: 17, color: "#4b5563", opacity: ease(t, CUE.clickDate, 0.25) }}>Wed, Dec 9, 2026</div>
            <div style={{ position: "absolute", left: 16, top: 50, fontSize: 17, color: C.muted, opacity: 1 - ease(t, CUE.clickDate, 0.15) }}>Pick a date to see times</div>
            {SLOTS.map((slot, i) => {
              const u = slotsShown(i);
              if (u <= 0) return null;
              // The morning card is handed to the traveler when the move starts.
              if (i === 0 && t >= CUE.moveStart) return null;
              return (
                <SlotCard
                  key={slot.name}
                  slot={slot}
                  selected={i === 0 ? morningSel : 0}
                  style={{
                    left: i % 2 === 0 ? CO.slot.x0 : CO.slot.x1,
                    top: (i < 2 ? CO.slot.y0 : CO.slot.y1) + (1 - u) * 18,
                    opacity: u,
                    scale: String(i === 0 ? press(t, CUE.clickSlot) : 1),
                  }}
                />
              );
            })}
          </div>
          <div style={{ position: "absolute", left: 32, right: 32, top: 690, borderTop: `1px solid ${C.line}`, paddingTop: 16, fontSize: 16, color: "#4b5563" }}>
            Times are shown in Eastern Standard Time. Local courier delivery within 15 miles.
          </div>
        </div>

        {/* Order summary */}
        <div style={{ position: "absolute", left: CO.summary.x, top: CO.summary.y, width: CO.summary.w, height: CO.summary.h, boxSizing: "border-box", padding: "26px 24px", borderRadius: 12, background: C.white, border: `1px solid ${C.line}` }}>
          <div style={{ fontSize: 21, fontWeight: 600, paddingBottom: 16, borderBottom: `1px solid ${C.line}` }}>Order summary (2)</div>
          {[
            ["W", "#fde4ee", "#d0246b", "Winter Floral Bouquet", "$68.00"],
            ["S", "#dff0fb", "#1a6aa0", "Signature Celebration Cake", "$56.00"],
          ].map(([letter, bg, fg, name, price]) => (
            <div key={name} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 18 }}>
              <span style={{ display: "grid", placeItems: "center", width: 50, height: 50, borderRadius: 7, background: bg, color: fg, fontSize: 20, fontWeight: 700 }}>{letter}</span>
              <span style={{ flex: 1, fontSize: 17, fontWeight: 600 }}>{name}</span>
              <span style={{ fontSize: 17, fontWeight: 600 }}>{price}</span>
            </div>
          ))}
          <div style={{ marginTop: 22, paddingTop: 16, borderTop: `1px solid ${C.line}`, display: "grid", gap: 10, fontSize: 17, color: "#4b5563" }}>
            <Row a="Subtotal" b="$124.00" />
            <Row a="Scheduled local delivery" b="$8.00" />
            <div style={{ opacity: summary, translate: `0 ${(1 - summary) * 8}px` }}>
              <Row a="Selected window" b={<b style={{ color: C.navy }}>Dec 9 · 9 AM – 11 AM</b>} />
            </div>
          </div>
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${C.line}`, display: "flex", justifyContent: "space-between", fontSize: 21, fontWeight: 700 }}>
            <span>Total</span>
            <span>$132.00</span>
          </div>
          <div
            data-target="continue"
            style={{
              position: "absolute",
              left: CO.button.x,
              top: CO.button.y,
              width: CO.button.w,
              height: CO.button.h,
              borderRadius: 8,
              background: interpolateColors(summary, [0, 1], ["#9aa7b8", C.navy]),
              color: C.white,
              display: "grid",
              placeItems: "center",
              fontSize: 19,
              fontWeight: 600,
              scale: String(press(t, CUE.clickContinue)),
            }}
          >
            Continue to payment
          </div>
        </div>
      </div>
    </div>
  );
}

const Row = ({ a, b }: { a: ReactNode; b: ReactNode }) => (
  <div style={{ display: "flex", justifyContent: "space-between" }}>
    <span>{a}</span>
    <span>{b}</span>
  </div>
);
