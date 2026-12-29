// Logique des composants de données, sans interface (testée à part, et reprise à l'identique côté natif).
import { addDays, parseDay, type Day } from './inputs';

export type GaugeLevel = 'normal' | 'warning' | 'critical';

/** Seuils des jauges : sous 70 % normal, de 70 à 90 % attention, au-delà critique. */
export function gaugeLevel(percent: number): GaugeLevel {
  if (percent > 90) return 'critical';
  if (percent >= 70) return 'warning';
  return 'normal';
}

/** Tracé SVG d'une courbe de tendance dans une boîte `width` × `height` (marge d'un trait en haut et en bas). */
export function sparkPath(values: number[], width = 100, height = 32): string {
  if (values.length < 2) return '';
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const pad = 2;
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = pad + (1 - (v - min) / span) * (height - 2 * pad);
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

export type DiffLine = { kind: 'same' | 'add' | 'del'; text: string; old?: number; new?: number };

/** Différence ligne à ligne (plus longue sous-suite commune). Numéros de ligne à partir de 1. */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.split('\n');
  const b = after.split('\n');
  // lcs[i][j] : longueur commune de a[i..] et b[j..].
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) out.push({ kind: 'same', text: a[i], old: ++i, new: ++j });
    // À égalité, la ligne retirée passe avant la ligne ajoutée.
    else if (i < a.length && (j >= b.length || lcs[i + 1][j] >= lcs[i][j + 1])) out.push({ kind: 'del', text: a[i], old: ++i });
    else out.push({ kind: 'add', text: b[j], new: ++j });
  }
  return out;
}

/** Copy of the rows sorted by `value`: numbers by size, text as in a dictionary, empty values always last. */
export function sortRows<T>(rows: T[], value: (row: T) => unknown, descending = false, locale?: string): T[] {
  const text = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  const empty = (v: unknown) => v === undefined || v === null || v === '';
  return [...rows].sort((x, y) => {
    const [a, b] = [value(x), value(y)];
    if (empty(a) || empty(b)) return Number(empty(a)) - Number(empty(b));
    const order = typeof a === 'number' && typeof b === 'number' ? a - b
      : a instanceof Date && b instanceof Date ? a.getTime() - b.getTime() : text.compare(String(a), String(b));
    return descending ? -order : order;
  });
}

/** Round axis marks from 0 to at least `max`. */
export function axisTicks(max: number): number[] {
  if (!(max > 0) || !Number.isFinite(max)) return [0, 1];
  const power = 10 ** Math.floor(Math.log10(max / 4));
  const step = [1, 2, 5, 10].map((k) => k * power).find((s) => max / s <= 5)!;
  return Array.from({ length: Math.ceil(max / step - 1e-9) + 1 }, (_, i) => Number((i * step).toPrecision(12)));
}

export type HeatDay = { day: Day; value: number; /** 0 (nothing) to 4 (the highest). */ level: number };

/** The last `weeks` weeks up to `end`, Monday first. Days after `end` are left out of the last week. */
export function heatWeeks(values: Record<Day, number>, end: Day, weeks = 53): HeatDay[][] {
  const { y, m, d } = parseDay(end);
  const weekday = (new Date(Date.UTC(y, m, d)).getUTCDay() + 6) % 7;
  const first = addDays(end, -weekday - 7 * (weeks - 1));
  const days = Array.from({ length: 7 * (weeks - 1) + weekday + 1 }, (_, i) => addDays(first, i));
  const top = Math.max(0, ...days.map((day) => values[day] ?? 0));
  const cells = days.map((day) => {
    const value = values[day] ?? 0;
    return { day, value, level: value > 0 ? Math.ceil((value / top) * 4) : 0 };
  });
  return Array.from({ length: weeks }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}
