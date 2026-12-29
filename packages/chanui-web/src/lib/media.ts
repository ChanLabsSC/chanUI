// Media logic without interface: clock, synced lyrics, virtual window.

/** Seconds as « m:ss », or « h:mm:ss » from one hour. */
export function clock(seconds: number): string {
  const v = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const pad = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(v / 3600);
  const m = Math.floor(v / 60) % 60;
  return h ? `${h}:${pad(m)}:${pad(v % 60)}` : `${m}:${pad(v % 60)}`;
}

/** `time` in seconds; without it the line is not synced. */
export type LyricLine = { time?: number; text: string };

/** Reads LRC lyrics. Plain text (no time tag) comes back as unsynced lines. */
export function parseLrc(source: string): LyricLine[] {
  const synced: LyricLine[] = [];
  const plain: LyricLine[] = [];
  let offset = 0;
  for (const raw of source.trim().split(/\r?\n/)) {
    const shift = raw.match(/^\[offset:\s*([+-]?\d+)\]/i);
    if (shift) offset = Number(shift[1]) / 1000;
    if (/^\[[a-z#]+:.*\]$/i.test(raw.trim())) continue;
    const tags = [...raw.matchAll(/\[(\d+):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
    const text = raw.replace(/\[\d+:\d{1,2}(?:[.:]\d{1,3})?\]/g, '').trim();
    if (!tags.length) plain.push({ text });
    for (const [, m, s] of tags) synced.push({ time: Number(m) * 60 + Number(s.replace(':', '.')), text });
  }
  if (!synced.length) return plain;
  // A positive LRC offset makes the lyrics appear sooner.
  return synced.map((l) => ({ ...l, time: Math.max(0, l.time! - offset) })).sort((a, b) => a.time! - b.time!);
}

/** Index of the line being sung, or -1 before the first one. */
export function currentLine(lines: LyricLine[], position: number): number {
  return lines.reduce((found, l, i) => (l.time !== undefined && l.time <= position ? i : found), -1);
}

/** Rows to render for a scroll position: `[first, end)`, with `overscan` spare rows on each side. */
export function visibleRows(scrollTop: number, viewport: number, rowSize: number, rows: number, overscan = 3): [number, number] {
  if (!rows || rowSize <= 0) return [0, 0];
  const first = Math.max(0, Math.min(rows - 1, Math.floor(scrollTop / rowSize)) - overscan);
  return [first, Math.min(rows, Math.ceil((scrollTop + viewport) / rowSize) + overscan)];
}

/** Loudest point of each of the `count` slices of a sound, from 0 to 1: the bars of a `Waveform`. */
export function peaksFrom(samples: ArrayLike<number>, count = 60): number[] {
  const peaks = Array.from({ length: count }, (_, i) => {
    let top = 0;
    for (let k = Math.floor((i * samples.length) / count); k < Math.floor(((i + 1) * samples.length) / count); k++) top = Math.max(top, Math.abs(samples[k]));
    return top;
  });
  const loudest = Math.max(0, ...peaks);
  return loudest ? peaks.map((p) => p / loudest) : peaks;
}
