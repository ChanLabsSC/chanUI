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
