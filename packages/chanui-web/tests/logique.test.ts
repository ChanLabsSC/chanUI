import { describe, expect, it } from 'vitest';
import { bezier } from '../src/lib/motion';
import { visiblePages } from '../src/lib/components/Pagination.svelte';

describe('bezier', () => {
  it('suit la courbe « entrée » sans dépasser 0..1', () => {
    const ease = bezier(0.22, 0.61, 0.36, 1);
    for (let x = 0; x <= 1; x += 0.05) {
      const y = ease(x);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
    expect(ease(0.5)).toBeCloseTo(0.87, 2);
  });
});

describe('visiblePages', () => {
  it('garde première, dernière et voisines', () => {
    expect(visiblePages(1, 12)).toEqual([1, 2, null, 12]);
    expect(visiblePages(6, 12)).toEqual([1, null, 5, 6, 7, null, 12]);
    expect(visiblePages(2, 3)).toEqual([1, 2, 3]);
  });
});

import { diffLines, gaugeLevel, sparkPath } from '../src/lib/data';

describe('gaugeLevel', () => {
  it('applique les seuils 70 et 90', () => {
    expect([0, 69, 70, 90, 91, 100].map(gaugeLevel)).toEqual(['normal', 'normal', 'warning', 'warning', 'critical', 'critical']);
  });
});

describe('sparkPath', () => {
  it('va de gauche à droite, le plus haut en haut', () => {
    expect(sparkPath([0, 10], 100, 32)).toBe('M0.0 30.0 L100.0 2.0');
    expect(sparkPath([5])).toBe('');
  });
});

describe('diffLines', () => {
  it('repère lignes retirées, ajoutées et communes', () => {
    const d = diffLines('a\nb\nc', 'a\nB\nc\nd');
    expect(d.map((l) => l.kind + ':' + l.text)).toEqual(['same:a', 'del:b', 'add:B', 'same:c', 'add:d']);
    expect(d[2]).toMatchObject({ new: 2 });
    expect(d[3]).toMatchObject({ old: 3, new: 3 });
  });
});

import { addDays, addMonths, monthGrid, move, snap } from '../src/lib/inputs';

describe('calendrier', () => {
  it('commence le lundi et remplit les semaines', () => {
    const nov = monthGrid(2026, 10); // novembre 2026 : le 1er est un dimanche
    expect(nov[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(nov.at(-1)!.filter(Boolean).at(-1)).toBe('2026-11-30');
    expect(nov.every((w) => w.length === 7)).toBe(true);
  });
  it('décale les jours et les mois', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-03-15', -3)).toBe('2025-12-15');
  });
});

describe('snap et move', () => {
  it('ramène sur un palier dans les bornes', () => {
    expect(snap(23, 0, 100, 10)).toBe(20);
    expect(snap(-5, 0, 100, 10)).toBe(0);
    expect(snap(0.35, 0, 1, 0.1)).toBe(0.4);
  });
  it('déplace un élément', () => {
    expect(move(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(move(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });
});

import { cssTime } from '../src/lib/motion';

describe('cssTime', () => {
  it('lit les durées en ms ou en s (CSS minifié)', () => {
    document.documentElement.style.setProperty('--essai-a', '7000ms');
    document.documentElement.style.setProperty('--essai-b', '7s');
    document.documentElement.style.setProperty('--essai-c', '.24s');
    expect(cssTime('--essai-a')).toBe(7000);
    expect(cssTime('--essai-b')).toBe(7000);
    expect(cssTime('--essai-c')).toBe(240);
    expect(cssTime('--absente')).toBe(0);
  });
});
