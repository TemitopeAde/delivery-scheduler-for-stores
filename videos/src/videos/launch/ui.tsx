import type { CSSProperties, ReactNode } from "react";
import { Easing, interpolateColors } from "remotion";
import { step } from "../../kit/spring";
import { clamp01 } from "../../kit/time";
import { C, FONT } from "./tokens";

/* ------------------------------------------------------------------ */
/* Motion helpers (pure functions of t)                                */
/* ------------------------------------------------------------------ */

const soft = { stiffness: 150, damping: 20 };
export const land = Easing.bezier(0.22, 1, 0.36, 1);

/** Rise in from below with a blur, leave with a blur. */
export function enterLeave(t: number, start: number, end = Infinity, distance = 60) {
  const u = step(t - start, soft);
  const out = end === Infinity ? 0 : clamp01((t - end) / 0.22);
  const shown = clamp01(u) * (1 - out);
  return {
    visible: t >= start - 0.01 && out < 1,
    style: {
      opacity: shown,
      translate: `0 ${(1 - u) * distance - out * 24}px`,
      filter: shown < 0.995 ? `blur(${(1 - shown) * 12}px)` : undefined,
    } as CSSProperties,
  };
}

/** 0 -> 1 on a short ease, starting at `start`. */
export const ease = (t: number, start: number, length = 0.3) => land(clamp01((t - start) / length));

/** A value that flips at a moment, blurring the swap. Returns the index of the current value and a style. */
export function flip(t: number, moments: readonly number[]) {
  let index = 0;
  for (const m of moments) if (t >= m) index++;
  const last = index > 0 ? moments[index - 1] : -Infinity;
  const u = clamp01((t - last) / 0.22);
  return { index, style: { opacity: u, filter: u < 1 ? `blur(${(1 - u) * 6}px)` : undefined } as CSSProperties };
}

/** A press: scale dips right after a click. */
export const press = (t: number, at: number) => (t >= at && t < at + 0.2 ? 1 - 0.05 * Math.sin((Math.PI * (t - at)) / 0.2) : 1);

/* ------------------------------------------------------------------ */
/* Browser window                                                       */
/* ------------------------------------------------------------------ */

export const WIN = { x: 120, y: 84, w: 1680, h: 930, bar: 52 } as const;
/** Screen position of a point given in window-body coordinates. */
export const bodyToScreen = (x: number, y: number) => ({ x: WIN.x + x, y: WIN.y + WIN.bar + y });

export function Browser({ url, children, style, bodyColor = C.body }: { url: ReactNode; children: ReactNode; style?: CSSProperties; bodyColor?: string }) {
  return (
    <div
      style={{
        position: "absolute",
        left: WIN.x,
        top: WIN.y,
        width: WIN.w,
        height: WIN.h,
        borderRadius: 14,
        overflow: "hidden",
        background: bodyColor,
        boxShadow: "0 40px 90px -30px rgb(0 0 0 / 55%)",
        fontFamily: FONT,
        color: C.ink,
        ...style,
      }}
    >
      <div style={{ position: "absolute", inset: "0 0 auto 0", height: WIN.bar, background: C.panel, borderBottom: `1px solid ${C.line}` }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((color, i) => (
          <span key={color} style={{ position: "absolute", left: 22 + i * 22, top: 20, width: 13, height: 13, borderRadius: "50%", background: color }} />
        ))}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 10,
            translate: "-50% 0",
            width: 620,
            height: 32,
            borderRadius: 8,
            background: C.white,
            border: `1px solid ${C.line}`,
            display: "grid",
            placeItems: "center",
            fontSize: 16,
            color: "#3f3f46",
          }}
        >
          {url}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, top: WIN.bar, right: 0, bottom: 0 }}>{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Icons (lucide paths, as used by the dashboard shell)                 */
/* ------------------------------------------------------------------ */

const ICONS: Record<string, string[]> = {
  calendar: ["M8 2v4", "M16 2v4", "M3 10h18", "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M8 14h.01", "M12 14h.01", "M16 14h.01", "M8 18h.01", "M12 18h.01"],
  overview: ["M3 3h7v9H3z", "M14 3h7v5h-7z", "M14 12h7v9h-7z", "M3 16h7v5H3z"],
  orders: ["M21 8 12 3 3 8v8l9 5 9-5z", "M3 8l9 5 9-5", "M12 13v8"],
  rules: ["M21 4h-7", "M10 4H3", "M21 12h-9", "M8 12H3", "M21 20h-5", "M12 20H3", "M14 2v4", "M8 10v4", "M16 18v4"],
  logs: ["M15 12h-5", "M15 8h-5", "M19 17V5a2 2 0 0 0-2-2H4", "M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"],
  settings: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68 1.65 1.65 0 0 0 10 3.17V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"],
  help: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3", "M12 17h.01"],
  guide: ["M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z", "M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"],
  download: ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"],
  truck: ["M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2", "M15 18H9", "M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14", "M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M17 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"],
  brush: ["M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08", "M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"],
  check: ["M20 6 9 17l-5-5"],
  ban: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M4.9 4.9l14.2 14.2"],
  clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 6v6l4 2"],
};

export function Icon({ name, size = 20, color = "currentColor", stroke = 2 }: { name: keyof typeof ICONS | string; size?: number; color?: string; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
      {(ICONS[name] ?? []).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Dashboard shell                                                      */
/* ------------------------------------------------------------------ */

export const SIDEBAR_W = 300;
const NAV = [
  ["overview", "Overview"],
  ["orders", "Orders"],
  ["rules", "Product rules"],
  ["logs", "Logs"],
  ["settings", "Settings"],
  ["help", "Help & diagnostics"],
  ["guide", "Setup guide"],
] as const;
export const NAV_Y = (index: number) => 112 + index * 52;
export type NavKey = (typeof NAV)[number][0];

/** The dashboard sidebar, from DashboardLayout.tsx and dashboard.css. `active` may switch at a moment. */
export function Sidebar({ active }: { active: NavKey }) {
  return (
    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: SIDEBAR_W, background: C.sidebar, borderRight: `1px solid ${C.line}` }}>
      <div style={{ position: "absolute", left: 26, top: 30, display: "flex", gap: 12, alignItems: "center" }}>
        <span style={{ display: "grid", placeItems: "center", width: 44, height: 44, borderRadius: 9, background: C.ink, color: C.white }}>
          <Icon name="calendar" size={23} />
        </span>
        <div>
          <div style={{ fontSize: 18, fontWeight: 650 }}>Delivery Scheduler</div>
          <div style={{ fontSize: 13, color: C.muted, marginTop: 3 }}>Store operations</div>
        </div>
      </div>
      {NAV.map(([key, label], index) => {
        const on = key === active;
        return (
          <div
            key={key}
            style={{
              position: "absolute",
              left: 18,
              right: 18,
              top: NAV_Y(index),
              height: 44,
              borderRadius: 7,
              display: "flex",
              alignItems: "center",
              gap: 13,
              padding: "0 14px",
              fontSize: 16.5,
              fontWeight: 500,
              background: on ? C.ink : "transparent",
              color: on ? C.white : "#52525b",
            }}
          >
            <Icon name={key} size={19} />
            {label}
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small components                                                     */
/* ------------------------------------------------------------------ */

export type Status = "SCHEDULED" | "PREPARING" | "READY" | "OUT FOR DELIVERY" | "COMPLETED" | "ACTIVE";
export const BADGE_W: Record<Status, number> = { SCHEDULED: 138, PREPARING: 138, READY: 88, "OUT FOR DELIVERY": 200, COMPLETED: 136, ACTIVE: 88 };
export const BADGE_H = 34;

export function Badge({ status, style }: { status: Status; style?: CSSProperties }) {
  const tone =
    status === "SCHEDULED"
      ? { bg: C.ink, fg: C.white }
      : status === "COMPLETED" || status === "ACTIVE"
        ? { bg: C.greenBadge, fg: C.greenText }
        : { bg: C.blueBadge, fg: C.white };
  return (
    <span
      style={{
        display: "inline-grid",
        placeItems: "center",
        width: BADGE_W[status],
        height: BADGE_H,
        borderRadius: 6,
        background: tone.bg,
        color: tone.fg,
        fontSize: 14.5,
        fontWeight: 600,
        letterSpacing: "0.04em",
        ...style,
      }}
    >
      {status}
    </span>
  );
}

/** A WDS-like toggle switch whose knob position is a number 0..1 (so it can animate). */
export function Toggle({ on, size = 1, color = "#116dff" }: { on: number; size?: number; color?: string }) {
  const w = 42 * size;
  const h = 24 * size;
  const k = 18 * size;
  return (
    <span style={{ position: "relative", display: "inline-block", width: w, height: h, borderRadius: h, background: interpolateColors(on, [0, 1], ["#c1c7d0", color]), flex: "none" }}>
      <span style={{ position: "absolute", top: (h - k) / 2, left: (h - k) / 2 + on * (w - h), width: k, height: k, borderRadius: "50%", background: C.white, boxShadow: "0 1px 2px rgb(0 0 0 / 25%)" }} />
    </span>
  );
}

export const card: CSSProperties = { position: "absolute", background: C.white, borderRadius: 10, boxShadow: "0 1px 2px rgb(22 45 61 / 8%), 0 0 0 1px #eceff3" };
