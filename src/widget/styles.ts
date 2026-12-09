import type { Appearance } from '../lib/schemas';

type FontFamily = Appearance['fontFamily'];

export interface SlotBrand {
  backgroundColor: string;
  textColor: string;
  buttonColor: string;
  buttonTextColor: string;
  selectionColor: string;
  cornerRadius: number;
}

const SYSTEM_STACK = "system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

/** Web fonts served from Google Fonts; everything else is a locally installed family. */
const WEB_FONTS: Partial<Record<FontFamily, string>> = {
  Inter: 'Inter:wght@400;500;600;700',
  'DM Sans': 'DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700',
  Manrope: 'Manrope:wght@400;500;600;700',
};

export function fontStack(family: FontFamily): string {
  if (family === 'System UI') return SYSTEM_STACK;
  const serif = family === 'Georgia' || family === 'Times New Roman';
  const mono = family === 'Courier New';
  return `'${family}',${serif ? "Georgia,'Times New Roman',serif" : mono ? 'monospace' : SYSTEM_STACK}`;
}

/**
 * Fonts must be registered on the document (an @font-face inside a shadow root
 * is ignored), so web fonts are loaded with a <link> in the document head.
 */
export function ensureWidgetFont(family: FontFamily): void {
  const spec = WEB_FONTS[family];
  if (!spec || typeof document === 'undefined') return;
  if (document.head.querySelector(`link[data-ds-font="${family}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${spec}&display=swap`;
  link.dataset.dsFont = family;
  document.head.appendChild(link);
}

const HEX = /^#[0-9a-fA-F]{3,8}$/;
const safeColor = (value: string | undefined, fallback: string) =>
  value && HEX.test(value) ? value : fallback;

/**
 * Theme variables. Merchant colours (validated hex) win when enabled; otherwise
 * the checkout's own brand is used so the widget matches a themed checkout.
 */
export function themeVariables(appearance: Appearance, brand: SlotBrand | null): string {
  const custom = appearance.useCustomColors || !brand;
  const text = custom ? appearance.textColor : safeColor(brand.textColor, appearance.textColor);
  const bg = custom ? appearance.backgroundColor : safeColor(brand.backgroundColor, appearance.backgroundColor);
  const accent = custom ? appearance.accentColor : safeColor(brand.buttonColor, appearance.accentColor);
  const accentText = custom
    ? appearance.accentTextColor
    : safeColor(brand.buttonTextColor, appearance.accentTextColor);
  const radius = custom ? appearance.borderRadius : Math.max(0, Math.min(24, Number(brand.cornerRadius) || 0));
  return [
    `--ds-text:${text}`,
    `--ds-bg:${bg}`,
    `--ds-border:${appearance.borderColor}`,
    `--ds-accent:${accent}`,
    `--ds-accent-text:${accentText}`,
    `--ds-radius:${radius}px`,
    `--ds-space:${appearance.spacing}px`,
    `--ds-font:${fontStack(appearance.fontFamily)}`,
    `--ds-size:${appearance.fontSize}px`,
    `--ds-weight:${appearance.fontWeight}`,
  ].join(';');
}

export const WIDGET_CSS = `
:host{display:block;min-width:0}
.ds{--ds-bg:#fff;--ds-text:#1b1f1d;--ds-border:#dfe3e1;--ds-accent:#245c45;--ds-accent-text:#fff;--ds-radius:10px;--ds-space:16px;--ds-font:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;--ds-size:15px;--ds-weight:400;--ds-soft:color-mix(in srgb,var(--ds-text) 4%,var(--ds-bg));--ds-muted:color-mix(in srgb,var(--ds-text) 62%,var(--ds-bg));--ds-line:color-mix(in srgb,var(--ds-border) 70%,var(--ds-bg));--ds-tint:color-mix(in srgb,var(--ds-accent) 10%,var(--ds-bg));--ds-bone:color-mix(in srgb,var(--ds-text) 7%,var(--ds-bg));position:relative;container-type:inline-size;background:var(--ds-bg);color:var(--ds-text);font-family:var(--ds-font);font-size:var(--ds-size);font-weight:var(--ds-weight);line-height:1.5;padding:var(--ds-space) 0;-webkit-font-smoothing:antialiased;font-feature-settings:'cv11','ss01'}
.ds *{box-sizing:border-box;font-family:inherit}
.ds svg{flex-shrink:0}

/* Dialog — a drawer docked to the inline-end edge */
.ds-dialog{position:fixed;inset:0 0 0 auto;margin:0;box-sizing:border-box;width:min(460px,100vw);max-width:100vw;height:100dvh;max-height:100dvh;padding:24px 24px 16px;border:0;border-radius:0;background:var(--ds-bg,#fff);color:var(--ds-text,#1b1f1d);overflow:auto;overscroll-behavior:contain;box-shadow:-24px 0 64px -16px rgb(0 0 0 / .3)}
.ds-dialog[dir="rtl"]{inset:0 auto 0 0;box-shadow:24px 0 64px -16px rgb(0 0 0 / .3)}
.ds-dialog[open]{animation:ds-drawer-in .38s cubic-bezier(.32,.72,0,1)}
.ds-dialog[dir="rtl"][open]{animation-name:ds-drawer-in-rtl}
.ds-dialog::backdrop{background:rgb(15 20 18 / .45);backdrop-filter:blur(2px)}
.ds-dialog[open]::backdrop{animation:ds-fade .3s ease-out}
.ds-dialog.is-closing{animation:ds-drawer-out .26s cubic-bezier(.4,0,1,1) forwards}
.ds-dialog[dir="rtl"].is-closing{animation-name:ds-drawer-out-rtl}
.ds-dialog.is-closing::backdrop{animation:ds-fade-out .26s ease-in forwards}
.ds-dialog > .ds-close{position:absolute;top:16px;inset-inline-end:16px;z-index:3;width:40px;height:40px;min-height:40px;min-width:40px;padding:0;border-radius:50%;border-color:transparent;background:transparent;color:inherit;display:flex;align-items:center;justify-content:center;cursor:pointer}
.ds-dialog > .ds-close:hover{background:color-mix(in srgb,currentColor 8%,transparent)}
.ds-dialog .ds-head{padding-inline-end:48px}
.ds-icon{display:inline-flex;align-items:center;justify-content:center;padding:8px;flex-shrink:0}
.ds-icon .ds-spinner{margin:0}

/* Launcher */
.ds-open{display:flex;align-items:center;gap:14px;width:100%;padding:14px 16px;text-align:start;font-weight:600;background:var(--ds-bg);border-color:var(--ds-border);box-shadow:0 1px 2px rgb(0 0 0 / .04)}
.ds-open-label{flex:1;min-width:0}
.ds-open-chev{opacity:.55;transition:transform .15s}
.ds-badge{display:grid;place-items:center;flex:0 0 40px;width:40px;height:40px;border-radius:calc(var(--ds-radius) - 2px);background:var(--ds-tint);color:var(--ds-accent)}
.ds[dir="rtl"] .ds-open-chev{transform:scaleX(-1)}

.ds-inner{display:flex;flex-direction:column;gap:calc(var(--ds-space) + 4px);min-width:0}
.ds-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.ds-title{margin:0;font-size:1.3em;line-height:1.3;font-weight:700;letter-spacing:-.02em}
.ds-muted{margin:0;font-size:.85em;color:var(--ds-muted);overflow-wrap:anywhere}
.ds fieldset{border:0;margin:0;padding:0;min-width:0}
.ds legend,.ds-section-label{font-size:.75em;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--ds-muted);margin:0 0 10px;padding:0}
.ds-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}

/* Method switch */
.ds-methods{display:flex;gap:4px;padding:4px;background:var(--ds-soft);border-radius:calc(var(--ds-radius) + 2px)}
.ds-methods .ds-btn{flex:1;border-color:transparent;background:transparent;font-weight:500}
.ds-methods .ds-btn[aria-pressed="true"]{background:var(--ds-bg);box-shadow:0 1px 3px rgb(0 0 0 / .1);border-color:transparent}

/* Buttons */
.ds-btn{min-height:44px;min-width:44px;padding:10px 16px;border:1px solid var(--ds-border);border-radius:var(--ds-radius);background:var(--ds-bg);color:inherit;cursor:pointer;font-size:1em;font-weight:500;line-height:1.4;overflow-wrap:anywhere;transition:background .15s,border-color .15s,box-shadow .15s,color .15s}
.ds-btn:focus-visible,.ds-day:focus-visible,.ds-link:focus-visible,.ds-close:focus-visible{outline:2px solid var(--ds-accent);outline-offset:2px}
.ds-btn[aria-checked="true"],.ds-btn[aria-pressed="true"]{border-color:var(--ds-accent);box-shadow:inset 0 0 0 1px var(--ds-accent);background:var(--ds-tint);font-weight:600}
.ds-filled .ds-btn[aria-checked="true"],.ds-filled .ds-btn[aria-pressed="true"]{background:var(--ds-accent);color:var(--ds-accent-text)}
.ds-btn[aria-disabled="true"]{cursor:not-allowed;opacity:.45}
.ds-btn-sm{min-height:36px;padding:6px 14px;font-size:.875em;border-radius:999px}
.ds-ghost{border-color:transparent;background:transparent}
.ds-link{background:none;border:0;color:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:44px;padding:0 4px;font-size:.875em;font-weight:500}

/* Calendar */
.ds-picker{display:grid;gap:calc(var(--ds-space) + 4px);min-width:0}
.ds-cal{border:1px solid var(--ds-line);border-radius:calc(var(--ds-radius) + 4px);padding:14px 14px 10px;min-width:0}
.ds-cal-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.ds-cal-head .ds-btn{width:36px;height:36px;min-height:36px;min-width:36px;padding:0;display:grid;place-items:center;border-radius:50%;border-color:transparent;background:transparent}
.ds-cal-head .ds-btn[aria-disabled="true"]{opacity:.25}
.ds-cal-title{font-weight:600;font-size:1.02em;letter-spacing:-.01em}
.ds-grid{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed}
.ds-grid th{font-size:.72em;font-weight:600;letter-spacing:.04em;text-transform:uppercase;padding:8px 0;color:var(--ds-muted)}
.ds-grid td{padding:2px;text-align:center}
.ds-day{position:relative;width:100%;aspect-ratio:1/1;max-height:52px;min-height:40px;padding:0;border:1px solid transparent;border-radius:calc(var(--ds-radius) - 2px);background:transparent;color:inherit;cursor:pointer;font-size:.92em;font-variant-numeric:tabular-nums;transition:background .12s,color .12s,border-color .12s}
.ds-day[aria-disabled="true"]{cursor:not-allowed;color:color-mix(in srgb,var(--ds-text) 32%,var(--ds-bg))}
.ds-day.is-available{background:var(--ds-soft);font-weight:600}
.ds-day[aria-selected="true"]{background:var(--ds-accent);color:var(--ds-accent-text);border-color:var(--ds-accent);font-weight:700;box-shadow:0 4px 12px -4px color-mix(in srgb,var(--ds-accent) 60%,transparent)}
.ds-day.is-today:after{content:'';position:absolute;bottom:5px;inset-inline-start:calc(50% - 2px);width:4px;height:4px;border-radius:50%;background:var(--ds-accent)}
.ds-day.is-today[aria-selected="true"]:after{background:currentColor}
.ds[dir="rtl"] .ds-cal-head .ds-btn svg{transform:scaleX(-1)}

/* Time slots */
.ds fieldset.ds-slot-panel{padding:16px;background:var(--ds-soft);border-radius:calc(var(--ds-radius) + 4px)}
.ds-slot-panel legend{float:inline-start;width:100%}
.ds-slot-date{display:block;margin-top:4px;font-size:1.25em;font-weight:600;letter-spacing:-.01em;text-transform:none;color:var(--ds-text)}
.ds-slots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:8px;clear:both}
.ds-slots .ds-btn{text-align:start;font-size:.9em;font-variant-numeric:tabular-nums}
.ds-slot-sub{display:block;font-size:.85em;font-weight:400;margin-top:2px;opacity:.75}

.ds-context{display:flex;flex-direction:column;gap:4px;border-top:1px solid var(--ds-line);padding-top:12px}
.ds-alert{padding:12px 16px;border-radius:var(--ds-radius);border:1px solid var(--ds-border);background:var(--ds-soft);font-size:.9em}
.ds-alert[data-tone="error"]{border-inline-start:3px solid #b3261e}

/* Selected summary */
.ds-summary{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:16px;padding:14px 14px 14px 16px;border:1px solid var(--ds-border);border-radius:calc(var(--ds-radius) + 4px);background:var(--ds-bg);box-shadow:0 1px 2px rgb(0 0 0 / .04),0 4px 16px -8px rgb(0 0 0 / .08)}
.ds-date-tile{display:flex;flex-direction:column;align-items:center;width:52px;overflow:hidden;border-radius:calc(var(--ds-radius) - 1px);border:1px solid var(--ds-border);background:var(--ds-bg);text-align:center;line-height:1}
.ds-date-tile-month{display:block;width:100%;padding:4px 0 3px;background:var(--ds-accent);color:var(--ds-accent-text);font-size:.66em;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.ds-date-tile-day{display:block;padding:6px 0 7px;font-size:1.35em;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.ds-summary-text{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;overflow-wrap:anywhere}
.ds-chip{display:inline-flex;align-items:center;gap:5px;margin-bottom:2px;padding:2px 8px 2px 6px;border-radius:999px;background:var(--ds-tint);color:var(--ds-accent);font-size:.72em;font-weight:600;letter-spacing:.02em}
.ds-summary-main{font-weight:600;line-height:1.35;letter-spacing:-.01em}
.ds-summary-time{display:inline-flex;align-items:center;gap:6px;font-size:.9em;color:var(--ds-muted);font-variant-numeric:tabular-nums}
.ds-summary-actions{display:flex;align-items:center;gap:4px}
.ds-summary .ds-remove{width:36px;height:36px;min-width:36px;min-height:36px;padding:0;border-radius:50%;color:var(--ds-muted)}
.ds-summary .ds-remove:not([aria-disabled="true"]):hover{color:#b3261e;background:color-mix(in srgb,#b3261e 8%,var(--ds-bg))}
@container (max-width:420px){.ds-summary{grid-template-columns:auto minmax(0,1fr);gap:12px 14px}.ds-summary-actions{grid-column:1 / -1;justify-content:flex-end;padding-top:10px;border-top:1px solid var(--ds-line)}}

/* Loading */
.ds-loading-overlay{position:absolute;inset:0;z-index:2;display:grid;place-items:center;background:color-mix(in srgb,var(--ds-bg) 85%,transparent);cursor:wait}
.ds-loading-overlay .ds-spinner{width:1.5em;height:1.5em;margin:0;color:var(--ds-accent)}
.ds-placeholder{min-height:420px}
.ds-skeleton{position:relative;display:grid;gap:20px;overflow:hidden;animation:ds-fade .3s ease-out both}
.ds-skeleton::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 20%,color-mix(in srgb,var(--ds-bg) 70%,transparent) 50%,transparent 80%);transform:translateX(-100%);animation:ds-sweep 1.5s ease-in-out infinite;pointer-events:none}
.ds-bone{display:block;background:var(--ds-bone);border-radius:6px}
.ds-sk-head{display:grid;gap:10px;padding-inline-end:48px}
.ds-sk-title{height:22px;width:min(320px,70%)}
.ds-sk-sub{height:12px;width:min(200px,45%)}
.ds-sk-label{height:10px;width:56px;margin-bottom:-8px}
.ds-sk-cal{padding:14px;border:1px solid var(--ds-line);border-radius:calc(var(--ds-radius) + 4px);display:grid;gap:10px}
.ds-sk-cal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px}
.ds-sk-nav{width:28px;height:28px;border-radius:50%}
.ds-sk-month{height:14px;width:min(140px,40%)}
.ds-sk-week,.ds-sk-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.ds-sk-week .ds-bone{height:8px;width:50%;margin:0 auto}
.ds-sk-days .ds-bone{aspect-ratio:1/1;max-height:52px;min-height:36px;border-radius:calc(var(--ds-radius) - 2px)}
.ds-sk-days .is-dim{opacity:.45}
.ds-sk-foot{height:10px;width:min(260px,60%);margin-top:4px}

.ds-spinner{display:inline-block;width:1em;height:1em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:ds-spin .8s linear infinite;vertical-align:-2px;margin-inline-end:6px}
.ds-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

@container (min-width:580px){.ds-picker:has(.ds-slot-panel){grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);align-items:start}}
@container (max-width:340px){.ds-cal{padding:8px}.ds-grid td{padding:1px}.ds-btn{padding-inline:10px}.ds fieldset.ds-slot-panel{padding:12px}.ds-open{gap:10px;padding:12px}}
@media (max-width:480px){.ds-dialog{padding:16px 16px 8px}}
@media (hover:hover){
.ds-btn:not([aria-disabled="true"]):hover{border-color:var(--ds-accent);background:var(--ds-tint)}
.ds-day.is-available:not([aria-selected="true"]):hover{border-color:var(--ds-accent);background:var(--ds-tint);color:var(--ds-accent)}
.ds-cal-head .ds-btn:not([aria-disabled="true"]):hover,.ds-dialog > .ds-close:not(:disabled):hover,.ds-ghost:not([aria-disabled="true"]):hover{border-color:transparent;background:var(--ds-soft)}
.ds-methods .ds-btn:not([aria-pressed="true"]):hover{border-color:transparent;background:color-mix(in srgb,var(--ds-text) 5%,transparent)}
.ds-open:hover .ds-open-chev{transform:translateX(3px)}
.ds-filled .ds-btn[aria-pressed="true"]:hover{background:var(--ds-accent)}}
@keyframes ds-spin{to{transform:rotate(360deg)}}
@keyframes ds-sweep{to{transform:translateX(100%)}}
@keyframes ds-fade{from{opacity:0}}
@keyframes ds-drawer-in{from{transform:translateX(100%)}}
@keyframes ds-drawer-in-rtl{from{transform:translateX(-100%)}}
@keyframes ds-drawer-out{to{transform:translateX(100%)}}
@keyframes ds-drawer-out-rtl{to{transform:translateX(-100%)}}
@keyframes ds-fade-out{to{opacity:0}}
@media (prefers-reduced-motion:reduce){.ds-spinner,.ds-skeleton,.ds-skeleton::after,.ds-dialog,.ds-dialog::backdrop{animation:none!important}.ds-btn,.ds-day,.ds-open-chev{transition:none}}
`;
