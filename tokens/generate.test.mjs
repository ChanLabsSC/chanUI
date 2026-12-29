import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, DENSITIES, flatten, loadTokens, parseShadow, OUTPUTS } from './generate.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const t = loadTokens();

test('les fichiers générés correspondent à tokens.json', () => {
  const files = build(t);
  for (const [key, rel] of Object.entries(OUTPUTS)) {
    assert.equal(readFileSync(root + rel, 'utf8'), files[key], `${rel} est périmé : lance node tokens/generate.mjs`);
  }
});

test('aucune courbe ne sort de 0..1 (pas de rebond ni de dépassement)', () => {
  for (const { path, value } of flatten(t.motion, ['motion']).filter((x) => x.type === 'cubicBezier')) {
    assert.ok(value.every((n) => n >= 0 && n <= 1), `${path.join('.')} : ${value}`);
  }
});

test('les deux thèmes ont exactement les mêmes tokens', () => {
  const keys = (n) => flatten(t.themes[n]).map((x) => x.path.join('.')).sort();
  assert.deepEqual(keys('dark'), keys('light'));
});

test('cibles tactiles d\'au moins 44 px', () => {
  assert.ok(parseFloat(t.size.touchMin.$value) >= 44);
  assert.ok(parseFloat(t.size.control.m.$value) >= 44);
});

test('le mouvement réduit ne touche pas la fermeture automatique des toasts', () => {
  const { slint, css } = build(t);
  assert.match(slint, /toast-stack-auto-dismiss: 7000ms;/);
  assert.doesNotMatch(css.split('prefers-reduced-motion')[1], /auto-dismiss/);
});

test('density scales the controls and the text', () => {
  const { css, slint } = build(t);
  assert.match(css, /--chanui-size-control-m: calc\(44px \* var\(--chanui-density-size\)\);/);
  assert.match(css, /--chanui-size-sidebar-item: calc/);
  assert.match(slint, /control-m: 44px \* ChanTheme\.size-scale;/);
  assert.match(slint, /body-size: 15px \* ChanTheme\.type-scale;/);
  assert.ok(DENSITIES.tv.size > 1 && DENSITIES.compact.type === 1);
});

test('analyse des ombres', () => {
  assert.deepEqual(parseShadow('0 12px 32px rgba(60,40,20,0.16)'), { x: '0px', y: '12px', blur: '32px', color: '#3c281429' });
});

// Contraste WCAG du texte : au moins 4,5:1 dans les deux thèmes.
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const PAIRS = [
  ['text', 'background'], ['text', 'surface'], ['text', 'sunken'], ['text', 'active'], ['text', 'input'], ['text', 'bar'],
  ['textMuted', 'background'], ['textMuted', 'surface'], ['textMuted', 'sunken'], ['textMuted', 'bar'],
  ['accentText', 'accentSoft'], ['onAccent', 'accent'], ['onAccent', 'accentHover'],
  ['onDanger', 'danger'], ['onDanger', 'dangerHover'], ['dangerText', 'background'], ['dangerText', 'surface'],
  ['success.text', 'success.background'], ['warning.text', 'warning.background'],
  ['error.text', 'error.background'], ['info.text', 'info.background'],
];

for (const theme of ['light', 'dark']) {
  test(`contraste du texte ≥ 4,5:1 (${theme})`, () => {
    const get = (p) => p.split('.').reduce((o, k) => o[k], t.themes[theme].color).$value;
    const fails = PAIRS.map(([fg, bg]) => [fg, bg, contrast(get(fg), get(bg))]).filter(([, , r]) => r < 4.5);
    assert.deepEqual(fails.map(([fg, bg, r]) => `${fg} sur ${bg} : ${r.toFixed(2)}`), []);
  });
}
