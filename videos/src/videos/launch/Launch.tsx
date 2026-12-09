import { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolateColors } from "remotion";
import { UserCursor, cursorAt, type CursorKey } from "../../kit/cursor";
import { TargetLog } from "../../kit/debug";
import { move, type Rect } from "../../kit/move";
import { Punchlines, type Card } from "../../kit/punchlines";
import { clamp01, useTime } from "../../kit/time";
import { Ending, Opening } from "./acts/Brand";
import { Capacity } from "./acts/Capacity";
import { CheckoutBody, SLOTS, continueRect, dateRect, slotRect } from "./acts/Checkout";
import { OrdersBody, STATUSES, exportRect, newBadgeRect } from "./acts/Orders";
import { Settings, settingsCursorKeys } from "./acts/Settings";
import { CUE, b } from "./cues";
import { C, FONT } from "./tokens";
import { Browser, ease, enterLeave } from "./ui";

const CARDS: Card[] = [
  {
    lines: [
      [{ text: "Let", at: b(3, 1) }, { text: "customers", at: b(3, 1, 0.5) }, { text: "schedule", at: b(3, 2) }],
      [{ text: "delivery", at: b(3, 3), accent: true }, { text: "or", at: b(3, 3, 0.5), accent: true }, { text: "pickup.", at: b(3, 4), accent: true }],
    ],
    out: b(4, 1) - 0.12,
    y: 540,
    size: 132,
  },
  {
    lines: [
      [{ text: "Full", at: b(11, 1) }, { text: "slots", at: b(11, 1, 0.5) }],
      [{ text: "stay", at: b(11, 2) }, { text: "full.", at: b(11, 3), accent: true }],
    ],
    out: b(12, 1) - 0.12,
    y: 540,
    size: 150,
  },
  {
    lines: [
      [{ text: "Delivery", at: b(18, 1) }, { text: "and", at: b(18, 1, 0.5) }, { text: "pickup,", at: b(18, 2) }],
      [{ text: "on", at: b(18, 3) }, { text: "schedule.", at: b(18, 3, 0.5), accent: true }],
    ],
    out: b(19, 1) - 0.12,
    y: 540,
    size: 140,
  },
];

const pt = (r: Rect, fx: number, fy: number) => ({ x: r.x + r.w * fx, y: r.y + r.h * fy });

/** Cursor stops in screen space for bars 4-10; settings adds its own. */
function cursorKeys(): CursorKey[] {
  const day = pt(dateRect(9), 0.72, 0.78);
  const slot = pt(slotRect(0), 0.86, 0.84);
  const cont = pt(continueRect(), 0.8, 0.75);
  const badge = (i: number) => pt(newBadgeRect(STATUSES[i]), 0.9, 0.86);
  const exp = pt(exportRect(), 0.78, 0.8);
  return [
    { t: CUE.checkoutIn + 0.4, x: 1560, y: 1000 },
    { t: CUE.clickDate, ...day, click: true },
    { t: CUE.clickSlot, ...slot, click: true },
    { t: CUE.clickContinue, ...cont, click: true },
    { t: CUE.moveStart + 0.6, x: 1600, y: 975 },
    { t: CUE.statusClicks[0], ...badge(0), click: true },
    { t: CUE.statusClicks[1], ...badge(1), click: true },
    { t: CUE.statusClicks[2], ...badge(2), click: true },
    { t: CUE.clickExport, ...exp, click: true },
    { t: CUE.ordersOut, x: 1700, y: 1100 },
    ...settingsCursorKeys(),
  ];
}
const KEYS = cursorKeys();

/** The selected slot's navy block becomes the new order's status badge. */
function Traveler({ t }: { t: number }) {
  if (t < CUE.moveStart || t >= CUE.moveLand) return null;
  const from = slotRect(0);
  const to = newBadgeRect("SCHEDULED");
  const r = move(t, CUE.moveStart, from, to);
  const u = clamp01((t - CUE.moveStart) / (CUE.moveLand - CUE.moveStart));
  const words = 1 - clamp01((t - CUE.moveStart) / 0.15);
  return (
    <div
      style={{
        position: "absolute",
        left: r.x,
        top: r.y,
        width: r.w,
        height: r.h,
        borderRadius: 8 - 2 * u,
        background: interpolateColors(u, [0, 1], [C.navy, C.ink]),
        boxShadow: `0 ${20 * Math.sin(Math.PI * u)}px ${40 * Math.sin(Math.PI * u)}px -10px rgb(0 0 0 / 35%)`,
        overflow: "hidden",
        fontFamily: FONT,
        color: C.white,
      }}
    >
      <div style={{ padding: "16px 18px", opacity: words, filter: words < 1 ? `blur(${(1 - words) * 8}px)` : undefined }}>
        <div style={{ fontSize: 19, fontWeight: 600 }}>{SLOTS[0].name}</div>
        <div style={{ fontSize: 17 }}>{SLOTS[0].time}</div>
      </div>
    </div>
  );
}

/** Wait for Inter before any frame is captured. */
function useFonts() {
  const [handle] = useState(() => delayRender("Loading Inter"));
  useEffect(() => {
    Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 24px Inter`))).then(() => continueRender(handle));
  }, [handle]);
}

export const Launch = ({ debug }: { fps: number; debug: boolean }) => {
  useFonts();
  const t = useTime();
  const win = enterLeave(t, CUE.checkoutIn, CUE.ordersOut - 0.2, 120);
  const swap = ease(t, CUE.moveStart, 0.25);
  const ordersEnter = ease(t, CUE.moveStart + 0.15, 0.35);
  const cursor = cursorAt(t, KEYS, (x, y) => ({ x, y }));
  const cursorShown =
    (t > CUE.checkoutIn + 0.3 && t < CUE.ordersOut - 0.15) || (t > CUE.settingsIn + 0.2 && t < CUE.settingsOut - 0.15);

  return (
    <AbsoluteFill style={{ background: C.navy }}>
      <Opening t={t} />
      {win.visible && (
        <Browser
          style={win.style}
          url={t < CUE.moveStart + 0.1 ? "www.hearthandbloom.com/checkout" : "manage.wix.com/dashboard/delivery-scheduler/orders"}
        >
          {swap < 1 && <CheckoutBody t={t} swapOut={swap} />}
          {t >= CUE.moveStart && <OrdersBody t={t} enter={ordersEnter} />}
        </Browser>
      )}
      <Traveler t={t} />
      <Capacity t={t} />
      <Settings t={t} />
      <Ending t={t} />
      <Punchlines t={t} cards={CARDS} theme={{ font: FONT, color: C.white, accent: C.teal, weight: 700 }} />
      {cursorShown && <UserCursor x={cursor.x} y={cursor.y} squash={cursor.squash} />}
      {debug && <TargetLog />}
    </AbsoluteFill>
  );
};
