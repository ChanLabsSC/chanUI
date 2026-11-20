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
