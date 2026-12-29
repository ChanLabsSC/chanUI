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

import { axisTicks, diffLines, gaugeLevel, heatWeeks, sortRows, sparkPath } from '../src/lib/data';
import { highlight } from '../src/lib/code';
import { letterOf, withoutLast } from '../src/lib/text';
import { dismiss, notifications, toastUndo, toasts } from '../src/lib/toasts.svelte';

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

import tokens from '../../../tokens/tokens.json';
import { backgrounds, contrast, dominantColor, readableAccent, type Rgb } from '../src/lib/accent';
import { clock, currentLine, parseLrc, peaksFrom, visibleRows } from '../src/lib/media';
import { nearest } from '../src/lib/spatial';

describe('lyrics', () => {
  it('reads LRC tags, repeated lines and the offset', () => {
    const lines = parseLrc('[ar:Someone]\n[offset:500]\n[00:02.50][01:00]Chorus\n[00:10]Verse');
    expect(lines).toEqual([{ time: 2, text: 'Chorus' }, { time: 9.5, text: 'Verse' }, { time: 59.5, text: 'Chorus' }]);
    expect([0, 2, 9.4, 100].map((p) => currentLine(lines, p))).toEqual([-1, 0, 0, 2]);
    expect(parseLrc('Just\ntext')).toEqual([{ text: 'Just' }, { text: 'text' }]);
  });
  it('writes the clock', () => {
    expect([0, 65, 3725, NaN].map(clock)).toEqual(['0:00', '1:05', '1:02:05', '0:00']);
  });
});

describe('visibleRows', () => {
  it('stays inside the list', () => {
    expect(visibleRows(0, 100, 50, 1000, 1)).toEqual([0, 3]);
    expect(visibleRows(5000, 100, 50, 1000, 1)).toEqual([99, 103]);
    // Scrolled past a list that just got shorter.
    expect(visibleRows(5000, 100, 50, 4, 1)).toEqual([2, 4]);
    expect(visibleRows(0, 100, 50, 0)).toEqual([0, 0]);
  });
});

describe('accent', () => {
  it('uses the backgrounds of the tokens', () => {
    const hex = (c: Rgb) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
    const text = JSON.stringify(tokens).toUpperCase();
    expect(text).toContain(hex(backgrounds.light));
    expect(text).toContain(hex(backgrounds.dark));
  });
  it('finds the vivid colour and ignores greys', () => {
    const px = (c: number[], n: number) => Array.from({ length: n }, () => [...c, 255]).flat();
    const [r, g, b] = dominantColor([...px([128, 128, 128], 90), ...px([200, 30, 40], 10)])!;
    expect([r, g, b]).toEqual([200, 30, 40]);
    expect(dominantColor(px([90, 90, 90], 50))).toBeNull();
    expect(dominantColor([])).toBeNull();
  });
  it('is readable in both themes for any hue', () => {
    const colors: Rgb[] = [[255, 255, 0], [0, 0, 80], [255, 0, 0], [0, 255, 180], [250, 250, 250], [5, 5, 5]];
    for (const c of colors) {
      expect(contrast(readableAccent(c, 'light'), [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(readableAccent(c, 'light'), backgrounds.light)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(readableAccent(c, 'dark'), backgrounds.dark)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('nearest', () => {
  const box = (x: number, y: number) => ({ left: x, top: y, right: x + 10, bottom: y + 10 });
  it('prefers the aligned neighbour and never goes backwards', () => {
    const all = [box(20, 0), box(0, 20), box(20, 20), box(60, 0)];
    expect(nearest(box(0, 0), all, 'right')).toBe(0);
    expect(nearest(box(0, 0), all, 'down')).toBe(1);
    expect(nearest(box(0, 0), all, 'left')).toBe(-1);
    expect(nearest(box(60, 0), all, 'left')).toBe(0);
  });
});

describe('sortRows', () => {
  const sorted = (values: unknown[], descending = false) => sortRows(values, (v) => v, descending, 'en');
  it('sorts numbers by size and text as in a dictionary', () => {
    expect(sorted([10, 9, 100])).toEqual([9, 10, 100]);
    expect(sorted(['v10', 'v9', 'Éloïse', 'zebra'])).toEqual(['Éloïse', 'v9', 'v10', 'zebra']);
  });
  it('keeps empty values last in both directions', () => {
    expect(sorted([null, 2, '', 1])).toEqual([1, 2, null, '']);
    expect(sorted([null, 2, 1], true)).toEqual([2, 1, null]);
  });
});

describe('axisTicks', () => {
  it('gives round marks that cover the highest value', () => {
    expect(axisTicks(94)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(axisTicks(0.3)).toEqual([0, 0.1, 0.2, 0.3]);
    expect(axisTicks(0)).toEqual([0, 1]);
    for (let max = 0.01; max < 1e6; max *= 1.7) {
      const ticks = axisTicks(max);
      expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(max);
      expect(ticks.length).toBeLessThanOrEqual(7);
    }
  });
});

describe('highlight', () => {
  const kinds = (source: string, hash = false) => highlight(source, hash).map((l) => l.filter((s) => s.kind !== 'plain').map((s) => `${s.kind}:${s.text}`));
  it('finds comments, strings, numbers and keywords', () => {
    expect(kinds("const a = 'x // y'; // end\nreturn v2 + 42")).toEqual([['keyword:const', "string:'x // y'", 'comment:// end'], ['keyword:return', 'number:42']]);
    expect(kinds('port: 80 # web\nurl: a#b', true)).toEqual([['number:80', 'comment:# web'], []]);
    expect(kinds('/* a\nb */ 1')).toEqual([['comment:/* a'], ['comment:b */', 'number:1']]);
  });
  it('loses no character', () => {
    const source = 'let s = "unclosed\n\n\tif (x) { `a\n${b}` }\n';
    expect(highlight(source).map((l) => l.map((s) => s.text).join('')).join('\n')).toBe(source);
  });
});

describe('withoutLast', () => {
  it('removes one character, emoji included', () => {
    expect(['né', 'a🎬', ''].map(withoutLast)).toEqual(['n', 'a', '']);
  });
});

describe('toastUndo', () => {
  it('commits when the toast leaves, unless it was undone', () => {
    const calls: string[] = [];
    const input = { undo: () => calls.push('undo'), commit: () => calls.push('commit') };
    dismiss(toastUndo('Deleted', input));
    expect(calls).toEqual(['commit']);
    const id = toastUndo('Deleted', input);
    toasts.find((x) => x.id === id)!.action!.onclick();
    dismiss(id);
    expect(calls).toEqual(['commit', 'undo']);
    expect(notifications.length).toBe(2);
  });
});

describe('heatWeeks', () => {
  it('starts on Mondays, stops on the last day, spreads the levels', () => {
    // 2026-12-30 is a Wednesday.
    const weeks = heatWeeks({ '2026-12-30': 8, '2026-12-29': 1, '2026-12-21': 4 }, '2026-12-30', 2);
    expect(weeks.map((w) => w.length)).toEqual([7, 3]);
    expect(weeks[0][0]).toEqual({ day: '2026-12-21', value: 4, level: 2 });
    expect(weeks[1].map((c) => c.level)).toEqual([0, 1, 4]);
    expect(heatWeeks({}, '2026-12-27', 1)[0]).toHaveLength(7);
  });
});

describe('peaksFrom', () => {
  it('keeps the loudest point of each slice, on a scale of 0 to 1', () => {
    expect(peaksFrom([0, -0.5, 0.1, 0.25], 2)).toEqual([1, 0.5]);
    expect(peaksFrom([0, 0], 2)).toEqual([0, 0]);
  });
});

describe('letterOf', () => {
  it('ignores accents and groups the rest under #', () => {
    expect([' Éloïse', 'the', '7 Rivers', '', '東京'].map(letterOf)).toEqual(['E', 'T', '#', '#', '#']);
  });
});
