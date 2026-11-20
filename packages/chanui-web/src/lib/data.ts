// Logique des composants de données, sans interface (testée à part, et reprise à l'identique côté natif).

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
