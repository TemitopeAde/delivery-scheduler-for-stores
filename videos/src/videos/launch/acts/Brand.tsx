import { Img, staticFile } from "remotion";
import { step } from "../../../kit/spring";
import { clamp01 } from "../../../kit/time";
import { CUE, b } from "../cues";
import { C, FONT } from "../tokens";
import { ease, land } from "../ui";

const pop = { stiffness: 170, damping: 17 };

/** The app icon: a spring scale with a rounded-square reveal (raster logo, no vector to draw). */
function AppIcon({ t, start, size }: { t: number; start: number; size: number }) {
  const s = step(t - start, pop);
  const reveal = clamp01((t - start) / 0.45);
  const r = 22 + (1 - land(reveal)) * 50; // corner radius opens from a circle to the icon's square
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: `${r}%`,
        overflow: "hidden",
        scale: String(0.6 + 0.4 * s),
        opacity: clamp01(reveal * 3),
        boxShadow: "0 30px 60px -20px rgb(0 0 0 / 45%), 0 0 0 1px rgb(255 255 255 / 10%)",
        flex: "none",
      }}
    >
      <Img src={staticFile("brand/app-icon.png")} style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}

function Word({ t, at, children, size, weight = 700, color = C.white }: { t: number; at: number; children: string; size: number; weight?: number; color?: string }) {
  const u = land(clamp01((t - at) / 0.3));
  return (
    <span style={{ display: "inline-block", fontSize: size, fontWeight: weight, color, opacity: u, filter: u < 1 ? `blur(${(1 - u) * 14}px)` : undefined, translate: `0 ${(1 - u) * 30}px` }}>
      {children}
    </span>
  );
}

/** Bars 1-2. */
export function Opening({ t }: { t: number }) {
  if (t > CUE.openOut + 0.3) return null;
  const out = clamp01((t - CUE.openOut) / 0.25);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 44,
        fontFamily: FONT,
        letterSpacing: "-0.02em",
        opacity: 1 - out,
        filter: out > 0 ? `blur(${out * 12}px)` : undefined,
      }}
    >
      <AppIcon t={t} start={CUE.iconIn} size={220} />
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", gap: 26, lineHeight: 1 }}>
          <Word t={t} at={CUE.word1} size={112}>Delivery</Word>
          <Word t={t} at={CUE.word2} size={112}>Scheduler</Word>
        </div>
        <Word t={t} at={CUE.sub} size={40} weight={500} color="#c9d6ea">
          Scheduling for Wix Stores
        </Word>
      </div>
    </div>
  );
}

/** Bars 19-20: lockup and call to action. */
export function Ending({ t }: { t: number }) {
  if (t < CUE.lockupIn - 0.05) return null;
  const cta = ease(t, CUE.cta, 0.35);
  const lift = step(t - CUE.cta, { stiffness: 120, damping: 22 });
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT, letterSpacing: "-0.02em" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 540 - lift * 70, translate: "0 -50%", display: "flex", alignItems: "center", justifyContent: "center", gap: 40 }}>
        <AppIcon t={t} start={CUE.lockupIn} size={180} />
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 26, lineHeight: 1 }}>
            <Word t={t} at={CUE.lockupIn + 0.25} size={96}>Delivery</Word>
            <Word t={t} at={b(19, 2)} size={96}>Scheduler</Word>
          </div>
          <Word t={t} at={CUE.builtFor} size={36} weight={500} color="#c9d6ea">
            Built for Wix Stores
          </Word>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 760,
          translate: `-50% ${(1 - cta) * 24}px`,
          opacity: cta,
          filter: cta < 1 ? `blur(${(1 - cta) * 10}px)` : undefined,
          padding: "20px 40px",
          borderRadius: 12,
          background: C.white,
          color: C.navy,
          fontSize: 34,
          fontWeight: 650,
          whiteSpace: "nowrap",
        }}
      >
        Get it on the Wix App Market
      </div>
    </div>
  );
}
