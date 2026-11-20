// Logique des saisies, sans interface : calendrier, valeurs de curseur, réordonnancement.

/** Date sans heure, au format ISO « AAAA-MM-JJ » (pas de fuseau horaire en jeu). */
export type Day = string;

export function toDay(y: number, m: number, d: number): Day {
  const date = new Date(Date.UTC(y, m, d));
  return date.toISOString().slice(0, 10);
}

export function parseDay(day: Day): { y: number; m: number; d: number } {
  const [y, m, d] = day.split('-').map(Number);
  return { y, m: m - 1, d };
}

/** Décale une date de `n` jours (négatif pour reculer). */
export function addDays(day: Day, n: number): Day {
  const { y, m, d } = parseDay(day);
  return toDay(y, m, d + n);
}

/** Même jour, `n` mois plus tard ; ramené au dernier jour du mois s'il n'existe pas (31 → 30). */
export function addMonths(day: Day, n: number): Day {
  const { y, m, d } = parseDay(day);
  const last = new Date(Date.UTC(y, m + n + 1, 0)).getUTCDate();
  return toDay(y, m + n, Math.min(d, last));
}

/** Grille d'un mois en semaines commençant le lundi ; les jours hors du mois valent `null`. */
export function monthGrid(year: number, month: number): (Day | null)[][] {
  const first = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7; // lundi = 0
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (Day | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => toDay(year, month, i + 1))];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/** Ramène une valeur dans [min, max] et sur le palier `step` le plus proche. */
export function snap(value: number, min: number, max: number, step = 1): number {
  // Petit décalage : 0,35 / 0,1 vaut 3,4999… en virgule flottante.
  const v = Math.round((Math.min(max, Math.max(min, value)) - min) / step + 1e-9) * step + min;
  return Number(Math.min(max, v).toFixed(10));
}

/** Déplace l'élément d'index `from` vers `to` (copie, l'original n'est pas modifié). */
export function move<T>(list: T[], from: number, to: number): T[] {
  const out = list.slice();
  const [item] = out.splice(from, 1);
  out.splice(Math.max(0, Math.min(out.length, to)), 0, item);
  return out;
}
