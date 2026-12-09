# Delivery Scheduler video kit

The look, rules, assets and code for every Delivery Scheduler film. Each film prompt points here and only adds its story.
Sources: `market-listing/*.png` (approved App Market images), `app-market-listing.md` (approved copy), `src/extensions/dashboard/dashboard.css` (dashboard shell), `src/extensions/dashboard/pages/delivery-scheduler/settings/*` (settings UI), `public/delivery-scheduler-app-icon.png` (icon). When this file and the repo disagree, the repo wins.

## The brief (from the interview, 2026-12-09)
- Plays: launch / demo video with sound (App Market listing, YouTube, site). Format: 16:9, 1920x1080. Length: 40 s.
- Music: **silent** (owner's choice; Epidemic Sound download was not licensed on the account). Motion keeps a 120 BPM grid so a track can be laid in later.
- Must show: checkout date & time picker, orders dashboard, capacity / cut-offs / closures, settings & product rules.
- Ingredients: app icon reveal + wordmark · big punchlines between scenes, word by word · magic moves · cursor interactions, Wix Stores context, a proof moment (a slot filling up to "Full"), a call to action.
- Ending: "Get it on the Wix App Market", "Built for Wix Stores", icon lockup.

## Hard rules
- Casing: sentence case for UI and punchlines; status badges are uppercase (source: listing image 04, 06).
- Type: Inter everywhere, 400/500/600/700 (source: widget `--ds-font`, listing images). No mono.
- Corners: windows 14 px, cards 8–10 px, slot/date cells 6–8 px, buttons 6 px (listing images, `dashboard.css`).
- Surfaces: backdrop navy `#032855`; white browser windows with a `#f3f5f8` toolbar; dashboard page `#f7f7f7`, sidebar `#fafafa`, cards white (listing images).
- Borders and shadows: 1 px hairlines `#e4e4e7` / `#d0d9e4`; windows carry a soft drop shadow on navy, nothing else does (listing images).
- Copy: plain words, no exclamation marks, no superlatives (default).

## Frame (1920x1080, 60 fps, navy backdrop)
- Framing: browser windows floating on navy, as in the listing images.
- Words: punchlines in Inter 700, white, 128–150 px, accent words teal `#21d4c8` (taken from the app icon).
- Scenes: UI text only; content 100 px from edges.

## Color
| Token | Value | Use |
|---|---|---|
| navy | `#032855` | backdrop, primary buttons, selected date/slot, checkout card border |
| ink | `#18181b` | dashboard text, active nav, dark badges |
| muted | `#71717a` | secondary text |
| page | `#f7f7f7` | dashboard page |
| sidebar | `#fafafa` | dashboard sidebar |
| line | `#e4e4e7` | dashboard hairlines |
| slotLine | `#d0d9e4` | checkout slot borders |
| cell | `#f6f6f7` | calendar day cells |
| teal | `#21d4c8` | punchline accent (from the icon) |
| coral | `#f25c4b` | icon coral; the "custom colors" preview swap |
| blueBadge | `#3d6dff` / white text | OUT FOR DELIVERY, READY, PREPARING |
| greenBadge | `#c9ebb4` / `#2f5d1c` | COMPLETED, ACTIVE |

## Signature elements
| Element | Look | Source | In films |
|---|---|---|---|
| Browser window | traffic lights, centered URL pill | listing images | redraw |
| Delivery / Pickup segmented control | navy filled active half | listing 02 | redraw |
| Slot card | 2 lines: name (time), "N left" / "Full" greyed | listing 02 | redraw, frame-driven |
| Status badges | uppercase pill | listing 04 | redraw |
| Settings tabs + setting rows | WDS tabs, label/description left, control right | settings/*.tsx (v10.2.0) | redraw |

## Logo and brand element
- Logo: `videos/public/brand/app-icon.png` (raster only). Animation: spring scale-in with a rounded-square mask reveal; no line drawing (no vector source).
- No mascot.
- Never: recolor or distort the icon; never show a Wix logo (name in text only).

## Cursors
- User: macOS arrow (`kit/cursor.tsx`). A click = short squash, then the target reacts.

## Components
| Need | Source | In films |
|---|---|---|
| Checkout widget | `src/widget/render.ts` | twin: real one reads the clock and uses `color-mix()` |
| Dashboard shell | `DashboardLayout.tsx` + `dashboard.css` | redraw (lucide icons as inline SVG) |
| Orders table, product rules | listing 04, 06 | redraw |
| Settings (tabs, rows, weekly hours, preview) | `settings/*.tsx` | redraw; WDS would need its own runtime |

## Motion
- Product UI uses short 120–160 ms ease transitions (`dashboard.css`). Film: springs stiffness 150 / damping 20 for travel, punchline ease `cubic-bezier(0.22, 1, 0.36, 1)`.
- Transitions: magic moves (the selected slot's navy block travels into the orders row's status badge).

## Claims
- Does: delivery & pickup scheduling at checkout; lead times, cut-offs, hours, holidays, closures; slot and daily capacity; orders dashboard with statuses; product preparation rules; CSV export (source: `app-market-listing.md`).
- Never show: replacing checkout or payments, guaranteed delivery, invented metrics or reviews.
- Approved lines: "Let customers schedule delivery or pickup." · "Prevent overbooking with slot capacity controls."
- Pro features (capacity, product rules, both methods) are shown without a price claim.

## Workspace
- `videos/` (own package.json, Remotion 4.0.549 pinned, React 18.3.1). Fonts: `@fontsource/inter`.
- Scripts: `npx tsx scripts/stills.ts`, `scripts/render.ts`; Python tools via the scratchpad venv (numpy + imageio-ffmpeg) since uv/bun are not installed.
