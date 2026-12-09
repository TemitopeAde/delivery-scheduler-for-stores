import { at, type Grid } from "../../kit/time";

/** Silent film on a 120 BPM grid: one beat 0.5 s, one bar 2 s. 20 bars = 40 s. */
export const GRID: Grid = { bpm: 120, firstBeat: 0, pickupBeats: 0, beatsPerBar: 4 };
export const b = (bar: number, beat = 1, fraction = 0) => at(GRID, bar, beat, fraction);
export const DURATION = b(21);

export const CUE = {
  // Bars 1-2: opening lockup
  iconIn: b(1, 1),
  word1: b(1, 3),
  word2: b(1, 4),
  sub: b(2, 2),
  openOut: b(2, 4, 0.5),

  // Bar 3: punchline 1
  // Bars 4-7: checkout
  checkoutIn: b(4, 1),
  clickDate: b(4, 3),
  slotsIn: b(4, 4),
  clickSlot: b(5, 3),
  summaryIn: b(5, 4),
  clickContinue: b(6, 3),
  moveStart: b(7, 1),
  moveLand: b(7, 3),

  // Bars 7-10: orders
  ordersIn: b(7, 1),
  countUp: b(7, 4),
  statusClicks: [b(9, 1), b(9, 3), b(10, 1)] as const,
  clickExport: b(10, 3),
  ordersOut: b(11, 1),

  // Bar 11: punchline 2
  // Bars 12-14: capacity, closures, cut-off
  capIn: b(12, 1),
  capTicks: [b(12, 2), b(12, 3), b(12, 4), b(13, 1)] as const, // 3 left -> 2 -> 1 -> 0... last = Full
  closureIn: b(13, 2),
  closureDays: [b(13, 3), b(13, 3, 0.5), b(13, 4)] as const,
  cutoffOn: b(14, 1),
  cutoffDay: b(14, 2),
  capOut: b(15, 1),

  // Bars 15-17: settings and product rules
  settingsIn: b(15, 1),
  clickDeliveryTab: b(15, 2),
  clickSunday: b(15, 4),
  clickAppearanceTab: b(16, 1),
  clickColors: b(16, 3),
  recolor: b(16, 3, 0.5),
  clickRules: b(17, 1),
  rulesRows: [b(17, 2), b(17, 2, 0.5), b(17, 3), b(17, 3, 0.5), b(17, 4)] as const,
  settingsOut: b(18, 1),

  // Bars 18-20: ending
  lockupIn: b(19, 1),
  builtFor: b(19, 3),
  cta: b(20, 1),
} as const;
