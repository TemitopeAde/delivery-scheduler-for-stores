import type { CSSProperties, ReactNode } from "react";
import { interpolateColors } from "remotion";
import type { CursorKey } from "../../../kit/cursor";
import { CUE } from "../cues";
import { C, FONT } from "../tokens";
import { Badge, Browser, Icon, NAV_Y, Sidebar, Toggle, bodyToScreen, ease, enterLeave, press } from "../ui";

/**
 * Twin of the v10.2.0 settings page (tabs, card with icon header, setting rows,
 * weekly hours table, sticky customer preview) and the product rules page.
 * Window-body coordinates.
 */
const MAIN = { x: 360, w: 900 };
const TABS = { y: 140, h: 52 };
const TAB_LIST = [
  ["General", 92],
  ["Schedule & capacity", 168],
  ["Delivery", 96],
  ["Pickup", 82],
  ["Closures & holidays", 170],
  ["Notifications", 122],
  ["Appearance & text", 170],
] as const;
const CARD = { y: 212, h: 610, pad: 28 };
const WEEK = { top: 196, row: 50, dayW: 130 }; // inside card
const SIDE = { x: 1290, w: 340, y: 140 };

const tabCenter = (index: number) => {
  let x = MAIN.x;
  for (let i = 0; i < index; i++) x += TAB_LIST[i][1];
  return bodyToScreen(x + TAB_LIST[index][1] / 2, TABS.y + TABS.h / 2);
};
const sundayToggle = () => bodyToScreen(MAIN.x + CARD.pad + 16 + WEEK.dayW + 21, CARD.y + WEEK.top + 6 * WEEK.row + WEEK.row / 2);
const colorsToggle = () => bodyToScreen(MAIN.x + MAIN.w - CARD.pad - 21, CARD.y + 341);
const rulesNav = () => bodyToScreen(150, NAV_Y(2) + 22);

export function settingsCursorKeys(): CursorKey[] {
  const nudge = (p: { x: number; y: number }, dx = 10, dy = 12) => ({ x: p.x + dx, y: p.y + dy });
  return [
    { t: CUE.settingsIn + 0.3, x: 1500, y: 1000 },
    { t: CUE.clickDeliveryTab, ...nudge(tabCenter(2), 30), click: true },
    { t: CUE.clickSunday, ...nudge(sundayToggle()), click: true },
    { t: CUE.clickAppearanceTab, ...nudge(tabCenter(6), 60), click: true },
    { t: CUE.clickColors, ...nudge(colorsToggle()), click: true },
    { t: CUE.clickRules, ...nudge(rulesNav(), 40), click: true },
    { t: CUE.rulesRows[4] + 0.4, x: 1500, y: 980 },
  ];
}

/* ------------------------------------------------------------------ */

const label: CSSProperties = { fontSize: 17, fontWeight: 500, color: "#162d3d" };
const desc: CSSProperties = { fontSize: 14.5, color: "#5f6b7a", marginTop: 3, lineHeight: 1.35 };
const groupTitle: CSSProperties = { fontSize: 13, fontWeight: 600, letterSpacing: "0.06em", color: "#868aa5" };

function SettingRow({ y, title, sub, control }: { y: number; title: string; sub?: string; control: ReactNode }) {
  return (
    <div style={{ position: "absolute", left: CARD.pad, right: CARD.pad, top: y, height: 62, display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `1px dashed #e6e9ee` }}>
      <div>
        <div style={label}>{title}</div>
        {sub && <div style={desc}>{sub}</div>}
      </div>
      {control}
    </div>
  );
}

const Field = ({ children, w }: { children: ReactNode; w: number }) => (
  <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "space-between", width: w, height: 38, boxSizing: "border-box", padding: "0 12px", border: "1px solid #c1e4fe", borderRadius: 6, fontSize: 15.5, background: C.white }}>
    {children}
    <span style={{ color: "#116dff", fontSize: 13 }}>▾</span>
  </span>
);

const TimeBox = ({ v }: { v: string }) => (
  <span style={{ display: "inline-grid", placeItems: "center", width: 74, height: 34, border: "1px solid #c1e4fe", borderRadius: 6, fontSize: 15, background: C.white }}>{v}</span>
);

function CardHeader({ icon, title, sub, suffix }: { icon: string; title: string; sub: string; suffix?: ReactNode }) {
  return (
    <div style={{ position: "absolute", left: CARD.pad, right: CARD.pad, top: 22, display: "flex", alignItems: "center", gap: 14 }}>
      <span style={{ display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: 10, background: "#eef4ff", color: "#116dff" }}>
        <Icon name={icon} size={21} />
      </span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 19, fontWeight: 600 }}>{title}</div>
        <div style={{ fontSize: 14.5, color: "#5f6b7a", marginTop: 2 }}>{sub}</div>
      </div>
      {suffix}
    </div>
  );
}

function GeneralCard() {
  return (
    <>
      <CardHeader icon="settings" title="General" sub="Turn scheduling on and set the basics every order uses." />
      <div style={{ position: "absolute", left: 0, right: 0, top: 88, borderTop: `1px solid #eceff3` }} />
      <SettingRow y={112} title="Scheduling enabled" sub="While off, the checkout widget is hidden." control={<Toggle on={1} />} />
      <SettingRow y={186} title="Scheduling requirement" sub="Which orders must have a delivery or pickup time." control={<Field w={330}>Required for all orders</Field>} />
      <SettingRow y={260} title="Store time zone" sub="All dates, cut-offs and capacity use this zone." control={<Field w={330}>America/New York</Field>} />
      <SettingRow y={334} title="Hold a selected time for (minutes)" sub="Capacity is reserved while the customer checks out." control={<Field w={140}>15</Field>} />
    </>
  );
}

const WEEK_ROWS: Array<[string, string, string]> = [
  ["Monday", "09:00", "17:00"],
  ["Tuesday", "09:00", "17:00"],
  ["Wednesday", "09:00", "17:00"],
  ["Thursday", "09:00", "17:00"],
  ["Friday", "09:00", "17:00"],
  ["Saturday", "10:00", "14:00"],
  ["Sunday", "10:00", "14:00"],
];

function DeliveryCard({ t }: { t: number }) {
  const sunday = ease(t, CUE.clickSunday, 0.2);
  return (
    <>
      <CardHeader
        icon="truck"
        title="Delivery"
        sub="Hours, dates and limits for orders you deliver."
        suffix={
          <span style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, fontWeight: 600 }}>
            On <Toggle on={1} />
          </span>
        }
      />
      <div style={{ position: "absolute", left: 0, right: 0, top: 88, borderTop: `1px solid #eceff3` }} />
      <div style={{ position: "absolute", left: CARD.pad, top: 108, ...groupTitle }}>AVAILABILITY</div>
      <div style={{ position: "absolute", left: CARD.pad, top: 136 }}>
        <div style={label}>Weekly hours</div>
        <div style={desc}>When this method is available on a normal week.</div>
      </div>
      <div style={{ position: "absolute", left: CARD.pad, right: CARD.pad, top: WEEK.top, height: WEEK.row * 7, border: "1px solid #e6e9ee", borderRadius: 10, overflow: "hidden" }}>
        {WEEK_ROWS.map(([day, from, to], i) => {
          const isSunday = i === 6;
          const open = isSunday ? sunday : 1;
          return (
            <div
              key={day}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: i * WEEK.row,
                height: WEEK.row,
                display: "flex",
                alignItems: "center",
                gap: 0,
                padding: "0 16px",
                borderTop: i ? "1px solid #eef0f3" : undefined,
                background: open < 0.5 ? "#fafbfc" : C.white,
              }}
            >
              <span style={{ width: WEEK.dayW, fontSize: 15.5, fontWeight: 500 }}>{day}</span>
              <span style={{ width: 130, display: "flex", alignItems: "center", gap: 8, fontSize: 14.5, color: open > 0.5 ? C.ink : C.muted }}>
                <Toggle on={open} size={0.85} />
                {open > 0.5 ? "Open" : "Closed"}
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 8, opacity: open, translate: `${(1 - open) * -10}px 0` }}>
                <TimeBox v={from} />
                <span style={{ color: "#868aa5" }}>–</span>
                <TimeBox v={to} />
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

function AppearanceCard({ t }: { t: number }) {
  const on = ease(t, CUE.clickColors, 0.2);
  const swatches = ease(t, CUE.recolor, 0.3);
  return (
    <>
      <CardHeader icon="brush" title="Appearance & text" sub="Match the checkout widget to your store's look and language." />
      <div style={{ position: "absolute", left: 0, right: 0, top: 88, borderTop: `1px solid #eceff3` }} />
      <div style={{ position: "absolute", left: CARD.pad, top: 108, ...groupTitle }}>TYPOGRAPHY</div>
      <SettingRow y={130} title="Font" sub="Web-safe fonts only, so checkout never waits for a download." control={<Field w={220}>Inter</Field>} />
      <SettingRow
        y={194}
        title="Font weight"
        control={
          <span style={{ display: "flex", border: "1px solid #c1e4fe", borderRadius: 6, overflow: "hidden" }}>
            {["400", "500", "600", "700"].map((w) => (
              <span key={w} style={{ width: 56, height: 34, display: "grid", placeItems: "center", fontSize: 14.5, background: w === "500" ? "#116dff" : C.white, color: w === "500" ? C.white : C.ink }}>
                {w}
              </span>
            ))}
          </span>
        }
      />
      <div style={{ position: "absolute", left: 0, right: 0, top: 272, borderTop: `1px solid #eceff3` }} />
      <div style={{ position: "absolute", left: CARD.pad, top: 288, ...groupTitle }}>COLORS</div>
      <SettingRow y={310} title="Use my own colors" sub="When off, the widget follows your checkout theme." control={<Toggle on={on} />} />
      <div style={{ position: "absolute", left: CARD.pad, right: CARD.pad, top: 392, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14, padding: 16, borderRadius: 10, background: "#f7f8fa", opacity: swatches, translate: `0 ${(1 - swatches) * 10}px` }}>
        {[
          ["Text", "#1b1f1d"],
          ["Background", "#ffffff"],
          ["Borders", "#dfe3e1"],
          ["Accent", C.coral],
          ["Text on accent", "#ffffff"],
        ].map(([name, hex]) => (
          <div key={name}>
            <div style={{ fontSize: 14, color: "#5f6b7a", marginBottom: 6 }}>{name}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, height: 36, padding: "0 8px", border: "1px solid #c1e4fe", borderRadius: 6, background: C.white, fontSize: 13.5 }}>
              <span style={{ width: 20, height: 20, borderRadius: 4, background: hex, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 12%)" }} />
              {hex}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/** Mini customer widget in the preview card; accent animates navy -> coral. */
function Preview({ t }: { t: number }) {
  const accent = interpolateColors(ease(t, CUE.recolor, 0.35), [0, 1], [C.navy, C.coral]);
  const slot = (name: string, time: string, sel: boolean) => (
    <div style={{ padding: "10px 12px", borderRadius: 7, border: `1px solid ${sel ? accent : C.slotLine}`, background: sel ? accent : C.white, color: sel ? C.white : C.ink, fontSize: 14, lineHeight: 1.35 }}>
      <div style={{ fontWeight: 600 }}>{name}</div>
      <div style={{ opacity: 0.85 }}>{time}</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: SIDE.x, top: SIDE.y, width: SIDE.w, height: 520, background: C.white, borderRadius: 10, boxShadow: "0 1px 2px rgb(22 45 61 / 8%), 0 0 0 1px #eceff3" }}>
      <div style={{ padding: "18px 22px", fontSize: 18, fontWeight: 600, borderBottom: "1px solid #eceff3" }}>Customer preview</div>
      <div style={{ margin: 18, border: "1px solid #e6e9ee", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ display: "flex", gap: 5, padding: "8px 12px", background: "#f7f8fa", borderBottom: "1px solid #eef0f3" }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: "#d5d9e0" }} />
          ))}
        </div>
        <div style={{ padding: 16, display: "grid", gap: 12 }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>Choose your delivery time</div>
          <div style={{ display: "flex", gap: 4, padding: 4, border: `1px solid ${C.slotLine}`, borderRadius: 8 }}>
            <span style={{ flex: 1, padding: "8px 0", textAlign: "center", borderRadius: 6, background: accent, color: C.white, fontSize: 14, fontWeight: 600 }}>Delivery</span>
            <span style={{ flex: 1, padding: "8px 0", textAlign: "center", fontSize: 14 }}>Pickup</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {slot("Morning", "9 – 11 AM", true)}
            {slot("Midday", "11 AM – 1 PM", false)}
            {slot("Afternoon", "1 – 3 PM", false)}
            {slot("Late", "3 – 5 PM", false)}
          </div>
          <div style={{ padding: "11px 0", textAlign: "center", borderRadius: 8, background: accent, color: C.white, fontSize: 15, fontWeight: 600 }}>Continue</div>
        </div>
      </div>
    </div>
  );
}

const RULES: Array<[string, string, string, string]> = [
  ["Signature Celebration Cake", "2 days", "Both", "Required"],
  ["Winter Floral Bouquet", "4 hours", "Both", "Required"],
  ["Same-Day Express Pastry Box", "2 hours", "Pickup", "Required"],
  ["Gourmet Brunch Crate", "1 day", "Delivery", "Required"],
  ["Holiday Cookie Tin", "None", "Both", "Optional"],
];

function RulesPage({ t }: { t: number }) {
  const cols = [28, 400, 590, 780, 960];
  const count = RULES.filter((_, i) => t >= CUE.rulesRows[i]).length;
  return (
    <>
      <div style={{ position: "absolute", left: MAIN.x, top: 40, fontSize: 38, fontWeight: 500, letterSpacing: "-0.01em" }}>
        Product rules <span style={{ color: C.muted }}>{count}</span>
      </div>
      <div style={{ position: "absolute", left: MAIN.x, top: 98, fontSize: 17, color: "#3f3f46" }}>Preparation time, allowed methods and required scheduling per product.</div>
      <div style={{ position: "absolute", right: 60, top: 44, padding: "11px 18px", borderRadius: 7, background: C.ink, color: C.white, fontSize: 16, fontWeight: 600 }}>+ Add product rule</div>
      <div style={{ position: "absolute", left: MAIN.x, top: 150, width: 1260, height: 56 + 76 * 5, background: C.white, borderRadius: 8, boxShadow: "0 1px 3px rgb(0 0 0 / 8%)", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: "0 0 auto 0", height: 56, background: C.sidebar, borderBottom: `1px solid ${C.line}`, fontSize: 15.5, color: "#52525b" }}>
          {["Product", "Preparation time", "Allowed methods", "Scheduling", "Status"].map((h, i) => (
            <span key={h} style={{ position: "absolute", left: cols[i], top: 18 }}>
              {h}
            </span>
          ))}
        </div>
        {RULES.map((r, i) => {
          const u = ease(t, CUE.rulesRows[i], 0.3);
          return (
            <div key={r[0]} style={{ position: "absolute", left: 0, right: 0, top: 56 + i * 76, height: 76, borderBottom: `1px solid ${C.line}`, opacity: u, translate: `0 ${(1 - u) * 14}px`, fontSize: 17 }}>
              {r.map((cell, j) => (
                <span key={j} style={{ position: "absolute", left: cols[j], top: 26, fontWeight: j === 0 ? 600 : 400 }}>
                  {cell}
                </span>
              ))}
              <span style={{ position: "absolute", left: cols[4], top: 21 }}>
                <Badge status="ACTIVE" />
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Bars 15-17. */
export function Settings({ t }: { t: number }) {
  const win = enterLeave(t, CUE.settingsIn, CUE.settingsOut - 0.2, 120);
  if (!win.visible) return null;
  const onRules = t >= CUE.clickRules + 0.05;
  const tab = t >= CUE.clickAppearanceTab ? 6 : t >= CUE.clickDeliveryTab ? 2 : 0;
  const tabSwap = Math.min(ease(t, CUE.clickDeliveryTab, 0.25) + (t < CUE.clickDeliveryTab ? 1 : 0), 1) * Math.min(ease(t, CUE.clickAppearanceTab, 0.25) + (t < CUE.clickAppearanceTab ? 1 : 0), 1);
  const pageIn = ease(t, CUE.clickRules + 0.05, 0.3);

  return (
    <Browser style={win.style} bodyColor={C.page} url={onRules ? "manage.wix.com/dashboard/delivery-scheduler/product-rules" : "manage.wix.com/dashboard/delivery-scheduler/settings"}>
      <div style={{ position: "absolute", inset: 0, fontFamily: FONT, color: C.ink }}>
        <Sidebar active={onRules ? "rules" : "settings"} />
        {!onRules && (
          <>
            <div style={{ position: "absolute", left: MAIN.x, top: 36, fontSize: 36, fontWeight: 600, letterSpacing: "-0.01em" }}>Settings</div>
            <div style={{ position: "absolute", left: MAIN.x, top: 90, fontSize: 17, color: "#3f3f46" }}>Delivery, pickup, capacity and how the checkout widget looks.</div>
            {/* Tabs */}
            <div style={{ position: "absolute", left: MAIN.x, top: TABS.y, width: MAIN.w, height: TABS.h, background: C.white, borderRadius: 8, boxShadow: "0 1px 2px rgb(22 45 61 / 8%)", display: "flex" }}>
              {TAB_LIST.map(([name, w], i) => {
                const active = i === tab;
                const pressed = i === 2 ? press(t, CUE.clickDeliveryTab) : i === 6 ? press(t, CUE.clickAppearanceTab) : 1;
                return (
                  <span
                    key={name}
                    style={{
                      width: w,
                      display: "grid",
                      placeItems: "center",
                      fontSize: 15,
                      fontWeight: active ? 600 : 400,
                      color: active ? "#116dff" : "#32536a",
                      boxShadow: active ? "inset 0 -3px 0 #116dff" : undefined,
                      scale: String(pressed),
                      whiteSpace: "nowrap",
                    }}
                  >
                    {name}
                  </span>
                );
              })}
            </div>
            {/* Active tab's card */}
            <div
              style={{
                position: "absolute",
                left: MAIN.x,
                top: CARD.y,
                width: MAIN.w,
                height: CARD.h,
                background: C.white,
                borderRadius: 10,
                boxShadow: "0 1px 2px rgb(22 45 61 / 8%), 0 0 0 1px #eceff3",
                opacity: tabSwap,
                filter: tabSwap < 1 ? `blur(${(1 - tabSwap) * 6}px)` : undefined,
              }}
            >
              {tab === 0 && <GeneralCard />}
              {tab === 2 && <DeliveryCard t={t} />}
              {tab === 6 && <AppearanceCard t={t} />}
            </div>
            <Preview t={t} />
          </>
        )}
        {onRules && (
          <div style={{ position: "absolute", inset: 0, opacity: pageIn, filter: pageIn < 1 ? `blur(${(1 - pageIn) * 8}px)` : undefined }}>
            <RulesPage t={t} />
          </div>
        )}
      </div>
    </Browser>
  );
}
