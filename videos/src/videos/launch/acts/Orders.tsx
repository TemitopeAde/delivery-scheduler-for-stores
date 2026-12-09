import type { ReactNode } from "react";
import { track } from "../../../kit/spring";
import { CUE } from "../cues";
import { C } from "../tokens";
import { BADGE_H, BADGE_W, Badge, Icon, Sidebar, bodyToScreen, ease, flip, press, type Status } from "../ui";

/** Layout of the orders page (window-body coordinates), after market-listing/04-scheduled-orders.png. */
export const OR = {
  table: { x: 380, y: 176, w: 1220 },
  head: 56,
  row: 78,
  cols: { when: 24, order: 290, customer: 400, method: 600, status: 760, items: 990 },
  exportBtn: { x: 1430, y: 52, w: 170, h: 46 },
} as const;

export const STATUSES: Status[] = ["SCHEDULED", "PREPARING", "READY", "OUT FOR DELIVERY"];

/** Screen rect of the new order's status badge (row 0) for a given status. */
export function newBadgeRect(status: Status = "SCHEDULED") {
  const p = bodyToScreen(OR.table.x + OR.cols.status, OR.table.y + OR.head + (OR.row - BADGE_H) / 2);
  return { x: p.x, y: p.y, w: BADGE_W[status], h: BADGE_H };
}

export function exportRect() {
  const p = bodyToScreen(OR.exportBtn.x, OR.exportBtn.y);
  return { x: p.x, y: p.y, w: OR.exportBtn.w, h: OR.exportBtn.h };
}

const ROWS: Array<{ date: string; slot: string; order: string; customer: string; method: string; status: Status; items: string }> = [
  { date: "Dec 8, 2026", slot: "Morning (9 AM – 11 AM)", order: "#1048", customer: "Daniel Ortiz", method: "Delivery", status: "OUT FOR DELIVERY", items: "Gift Card × 1" },
  { date: "Dec 8, 2026", slot: "Midday (11 AM – 1 PM)", order: "#1047", customer: "Hannah Brooks", method: "Pickup", status: "READY", items: "Artisan Sourdough Box × 2" },
  { date: "Dec 8, 2026", slot: "Afternoon (1 PM – 3 PM)", order: "#1046", customer: "Samuel Chen", method: "Delivery", status: "PREPARING", items: "Matcha Pastry Hamper × 1" },
  { date: "Dec 9, 2026", slot: "Midday (11 AM – 1 PM)", order: "#1044", customer: "Claire Dubois", method: "Pickup", status: "SCHEDULED", items: "Holiday Cookie Tin × 3" },
  { date: "Dec 7, 2026", slot: "Late afternoon (3 PM – 5 PM)", order: "#1043", customer: "Noah Patel", method: "Delivery", status: "COMPLETED", items: "Gourmet Brunch Crate × 1" },
  { date: "Dec 10, 2026", slot: "Morning (9 AM – 11 AM)", order: "#1042", customer: "Priya Shah", method: "Pickup", status: "SCHEDULED", items: "Signature Celebration Cake × 1" },
];

function RowCells({ r, badge }: { r: (typeof ROWS)[number]; badge: ReactNode }) {
  return (
    <>
      <div style={{ position: "absolute", left: OR.cols.when, top: 16 }}>
        <div style={{ fontSize: 17, fontWeight: 600 }}>{r.date}</div>
        <div style={{ fontSize: 14.5, color: C.muted, marginTop: 2 }}>{r.slot}</div>
      </div>
      <span style={{ position: "absolute", left: OR.cols.order, top: 27, fontSize: 17 }}>{r.order}</span>
      <span style={{ position: "absolute", left: OR.cols.customer, top: 27, fontSize: 17 }}>{r.customer}</span>
      <span style={{ position: "absolute", left: OR.cols.method, top: 27, fontSize: 17 }}>{r.method}</span>
      <span style={{ position: "absolute", left: OR.cols.status, top: (OR.row - BADGE_H) / 2 }}>{badge}</span>
      <span style={{ position: "absolute", left: OR.cols.items, top: 27, fontSize: 17, whiteSpace: "nowrap" }}>{r.items}</span>
    </>
  );
}

/** Bars 7-10. `enter` 0..1 blurs the page in as the checkout leaves. The new row's badge is hidden until the traveler lands. */
export function OrdersBody({ t, enter }: { t: number; enter: number }) {
  const shift = track(t, [[0, 0], [CUE.moveStart + 0.2, 1]], { stiffness: 150, damping: 22 });
  const newRow = ease(t, CUE.moveLand - 0.15, 0.3);
  const highlight = 1 - ease(t, CUE.statusClicks[0] - 0.5, 1.2);
  const count = flip(t, [CUE.countUp]);
  const status = flip(t, CUE.statusClicks);
  const fresh = { date: "Dec 9, 2026", slot: "Morning (9 AM – 11 AM)", order: "#1049", customer: "Maya Lin", method: "Delivery", status: STATUSES[status.index], items: "Winter Floral Bouquet × 1" };

  return (
    <div style={{ position: "absolute", inset: 0, background: C.page, opacity: enter, filter: enter < 1 ? `blur(${(1 - enter) * 10}px)` : undefined }}>
      <Sidebar active="orders" />
      <div style={{ position: "absolute", left: 380, top: 46, fontSize: 40, fontWeight: 500, letterSpacing: "-0.01em" }}>
        Scheduled orders <span style={{ color: C.muted, display: "inline-block", ...count.style }}>{6 + count.index}</span>
      </div>
      <div style={{ position: "absolute", left: 380, top: 108, fontSize: 18, color: "#3f3f46" }}>Manage and update customer delivery and pickup times.</div>
      <div
        data-target="export"
        style={{
          position: "absolute",
          left: OR.exportBtn.x,
          top: OR.exportBtn.y,
          width: OR.exportBtn.w,
          height: OR.exportBtn.h,
          boxSizing: "border-box",
          borderRadius: 7,
          border: `1px solid #a1a1aa`,
          background: t >= CUE.clickExport && t < CUE.clickExport + 0.3 ? "#f4f4f5" : C.white,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          fontSize: 16,
          fontWeight: 600,
          scale: String(press(t, CUE.clickExport)),
        }}
      >
        <Icon name="download" size={17} /> Export CSV
      </div>

      <div style={{ position: "absolute", left: OR.table.x, top: OR.table.y, width: OR.table.w, height: OR.head + OR.row * 7, background: C.white, borderRadius: 8, boxShadow: "0 1px 3px rgb(0 0 0 / 8%)", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: "0 0 auto 0", height: OR.head, background: C.sidebar, borderBottom: `1px solid ${C.line}`, fontSize: 15.5, color: "#52525b" }}>
          {[
            ["Scheduled for", OR.cols.when],
            ["Order", OR.cols.order],
            ["Customer", OR.cols.customer],
            ["Method", OR.cols.method],
            ["Schedule status", OR.cols.status],
            ["Items", OR.cols.items],
          ].map(([label, x]) => (
            <span key={label} style={{ position: "absolute", left: x as number, top: 18 }}>
              {label}
            </span>
          ))}
        </div>
        {/* New order, row 0 */}
        <div style={{ position: "absolute", left: 0, right: 0, top: OR.head, height: OR.row, background: `rgb(61 109 255 / ${0.07 * highlight * newRow})`, borderBottom: `1px solid ${C.line}` }}>
          <div style={{ opacity: newRow }}>
            <RowCells
              r={fresh}
              badge={
                t >= CUE.moveLand ? (
                  <span data-target="new-badge" style={{ display: "inline-block", ...status.style, scale: String(press(t, CUE.statusClicks[0]) * press(t, CUE.statusClicks[1]) * press(t, CUE.statusClicks[2])) }}>
                    <Badge status={fresh.status} />
                  </span>
                ) : null
              }
            />
          </div>
        </div>
        {/* Existing rows slide down to make room */}
        {ROWS.map((r, i) => (
          <div key={r.order} style={{ position: "absolute", left: 0, right: 0, top: OR.head + (i + shift) * OR.row, height: OR.row, borderBottom: `1px solid ${C.line}`, background: C.white }}>
            <RowCells r={r} badge={<Badge status={r.status} />} />
          </div>
        ))}
      </div>
    </div>
  );
}

