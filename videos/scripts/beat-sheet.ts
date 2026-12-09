import { CUE, DURATION, GRID } from "../src/videos/launch/cues";

/** Prints the beat sheet from cues.ts as a markdown table (bar.beat, seconds, cue). */
const beat = 60 / GRID.bpm;
const label = (s: number) => {
  const index = Math.round(s / beat * 2) / 2;
  const bar = Math.floor(index / GRID.beatsPerBar) + 1;
  const b = index - (bar - 1) * GRID.beatsPerBar + 1;
  return `${bar}.${b}`;
};
const rows: Array<[number, string]> = [];
for (const [name, value] of Object.entries(CUE)) {
  if (Array.isArray(value)) value.forEach((v, i) => rows.push([v, `${name}[${i}]`]));
  else rows.push([value as number, name]);
}
rows.sort((a, b) => a[0] - b[0]);
console.log(`| Bar.beat | Time | Cue |\n|---|---|---|`);
for (const [s, name] of rows) console.log(`| ${label(s)} | ${s.toFixed(2)} s | ${name} |`);
console.log(`\nDuration: ${DURATION} s at ${GRID.bpm} BPM.`);
