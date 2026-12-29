// Lit tokens/tokens.json et produit les variables CSS (web) et le thème Slint (natif).
// Usage : node tokens/generate.mjs          écrit les fichiers
//         node tokens/generate.mjs --check  échoue si les fichiers ne correspondent plus
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
export const OUTPUTS = {
  css: 'packages/chanui-web/src/lib/tokens.css',
  slint: 'crates/chanui/ui/tokens.slint',
};
const HEADER = 'Généré par tokens/generate.mjs depuis tokens/tokens.json. Ne pas modifier à la main.';
const GENERIC_FONTS = new Set(['serif', 'sans-serif', 'monospace', 'system-ui', 'cursive', 'fantasy']);

export const loadTokens = () => JSON.parse(readFileSync(root + 'tokens/tokens.json', 'utf8'));

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** Aplatit un groupe en [{ path: ['color','textMuted'], type, value }]. */
export function flatten(node, path = []) {
  const out = [];
  for (const [key, val] of Object.entries(node)) {
    if (key.startsWith('$') || !val || typeof val !== 'object' || Array.isArray(val)) continue;
    if ('$value' in val) out.push({ path: [...path, key], type: val.$type, value: val.$value });
    else out.push(...flatten(val, [...path, key]));
  }
  return out;
}

const SHARED_GROUPS = ['font', 'typography', 'space', 'radius', 'size', 'motion', 'breakpoint'];
const shared = (t) => SHARED_GROUPS.flatMap((g) => flatten(t[g], [g]));

/**
 * Display density: the size of the controls and of the text is multiplied by these factors.
 * Compact keeps the text size (still readable) and brings the 44 px controls to 36 px: for mouse use only.
 */
export const DENSITIES = { compact: { size: 0.82, type: 1 }, tv: { size: 1.3, type: 1.3 } };
const followsDensity = (path) => /^size-(control-|touch-min|icon-|sidebar-item)/.test(path.map(kebab).join('-'));

// ---------- CSS ----------

const cssFamily = (list) => list.map((f) => (GENERIC_FONTS.has(f) ? f : `"${f}"`)).join(', ');

function cssVars({ path, type, value }) {
  const name = '--chanui-' + path.map(kebab).join('-');
  switch (type) {
    case 'cubicBezier':
      return [[name, `cubic-bezier(${value.join(', ')})`]];
    case 'fontFamily':
      return [[name, cssFamily(value)]];
    case 'typography':
      return [[name, `${value.fontWeight} calc(${value.fontSize} * var(--chanui-density-type))/${value.lineHeight} var(--chanui-font-family-${value.fontFamily})`]];
    default:
      if (Array.isArray(value)) return value.map((v, i) => [`${name}-${i}`, String(v)]);
      // Les règles textuelles ou booléennes de motion.rules sont vérifiées par les tests, pas exposées.
      if (typeof value === 'boolean' || (type === 'other' && typeof value === 'string')) return [];
      return [[name, followsDensity(path) ? `calc(${value} * var(--chanui-density-size))` : String(value)]];
  }
}

const block = (selector, vars, extra = []) =>
  `${selector} {\n${[...extra, ...vars.map(([n, v]) => `${n}: ${v};`)].map((l) => '  ' + l).join('\n')}\n}`;

export function buildCss(t) {
  const theme = (name) => flatten(t.themes[name]).flatMap(cssVars);
  const all = shared(t).flatMap(cssVars);
  const durations = all.filter(([n]) => n.startsWith('--chanui-motion-duration-'));
  const indent = (s) => s.replace(/^/gm, '  ');
  return [
    `/* ${HEADER} */`,
    block(':root', [...all, ...theme('light')], ['color-scheme: light;', '--chanui-density-size: 1;', '--chanui-density-type: 1;']),
    ...Object.entries(DENSITIES).map(([name, d]) => block(`:root[data-chanui-density="${name}"]`, [['--chanui-density-size', d.size], ['--chanui-density-type', d.type]])),
    `@media (prefers-color-scheme: dark) {\n${indent(block(':root:not([data-chanui-theme="light"])', theme('dark'), ['color-scheme: dark;']))}\n}`,
    block(':root[data-chanui-theme="dark"]', theme('dark'), ['color-scheme: dark;']),
    // Mouvement réduit : durées quasi nulles ; les boucles sont coupées par chaque composant.
    `@media (prefers-reduced-motion: reduce) {\n${indent(block(':root', durations.map(([n]) => [n, '0.01ms'])))}\n}`,
    '',
  ].join('\n\n');
}

// ---------- Slint ----------

function slintColor(v) {
  const m = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(v);
  if (!m) return v; // déjà en #RRGGBB
  const hex = (n) => Math.round(n).toString(16).padStart(2, '0');
  return '#' + [m[1], m[2], m[3]].map((n) => hex(+n)).join('') + hex(+m[4] * 255);
}

/** "0 1px 2px rgba(...)" → { x, y, blur, color } */
export function parseShadow(v) {
  const m = /^(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+([\d.]+)(?:px)?\s+(rgba?\(.+\)|#\w+)$/.exec(v);
  if (!m) throw new Error(`Ombre non reconnue : ${v}`);
  return { x: `${m[1]}px`, y: `${m[2]}px`, blur: `${m[3]}px`, color: slintColor(m[4]) };
}

const slintName = (path) => {
  const name = path.slice(1).map(kebab).join('-');
  return /^\d/.test(name) ? `${kebab(path[0])}-${name}` : name;
};

/** [nom, type Slint, valeur] pour un token partagé. */
function slintProps({ path, type, value }, t) {
  const name = slintName(path);
  switch (type) {
    case 'dimension':
      return [[name, 'length', followsDensity(path) ? `${value} * ChanTheme.size-scale` : value]];
    case 'duration':
      return [[name, 'duration', value]];
    case 'cubicBezier':
      return [[name, 'easing', `cubic-bezier(${value.join(', ')})`]];
    case 'number':
      return [[name, 'float', String(value)]];
    case 'fontWeight':
      return [[name, 'int', String(value)]];
    case 'fontFamily':
      return [[name, 'string', `"${value[0]}"`]];
    case 'typography':
      // shortcut: Slint n'a pas de hauteur de ligne sur Text ; lineHeight est ignoré côté natif.
      return [
        [`${name}-family`, 'string', `"${t.font.family[value.fontFamily].$value[0]}"`],
        [`${name}-size`, 'length', `${value.fontSize} * ChanTheme.type-scale`],
        [`${name}-weight`, 'int', String(value.fontWeight)],
      ];
    default:
      if (Array.isArray(value)) return value.map((v, i) => [`${name}-${i}`, 'float', String(v)]);
      return [];
  }
}

const GLOBAL_NAMES = { font: 'ChanFont', typography: 'ChanType', space: 'ChanSpace', radius: 'ChanRadius', size: 'ChanSize', motion: 'ChanMotion', breakpoint: 'ChanBreakpoint' };

export function buildSlint(t) {
  const out = [`// ${HEADER}`, 'import { Palette } from "std-widgets.slint";', ''];

  // Thème : couleurs et ombres, bascule en direct via `dark` (suit le système par défaut).
  const light = new Map(), dark = new Map();
  for (const [name, map] of [['light', light], ['dark', dark]]) {
    for (const { path, type, value } of flatten(t.themes[name])) {
      const base = (path[0] === 'color' ? path.slice(1) : path).map(kebab).join('-');
      if (type === 'shadow') {
        for (const [k, v] of Object.entries(parseShadow(value))) map.set(`${base}-${k}`, [k === 'color' ? 'color' : 'length', v]);
      } else map.set(base, ['color', slintColor(value)]);
    }
  }
  out.push(
    '/** Display density: normal, compact (mouse only), or tv (seen from the sofa). */',
    'export enum ChanDensity { normal, compact, tv }',
    '',
    'export global ChanTheme {',
    '    in-out property <ChanDensity> density: normal;',
    ...['size', 'type'].map((k) => `    out property <float> ${k}-scale: density == ChanDensity.compact ? ${DENSITIES.compact[k]} : density == ChanDensity.tv ? ${DENSITIES.tv[k]} : 1;`),
    '    in-out property <bool> dark: Palette.color-scheme == ColorScheme.dark;',
    '    // Les `animate` suivent déjà le réglage « réduire les animations » du système (Slint) ;',
    '    // cette propriété coupe en plus les boucles (indicateur de chargement, squelette).',
    '    in-out property <bool> reduced-motion: false;',
    "    // Couleur d'accent choisie par l'app ou l'utilisateur ; transparente : celle du thème.",
    '    // Survol, fond doux, texte d’accent et fond actif des éléments neutres en sont dérivés.',
    '    in property <color> custom-accent: transparent;',
  );
  const bg = (m) => m.get('background')[1];
  const custom = {
    accent: 'custom-accent',
    'accent-hover': 'dark ? custom-accent.brighter(15%) : custom-accent.darker(15%)',
    'accent-soft': `custom-accent.mix(dark ? ${bg(dark)} : ${bg(light)}, 0.2)`,
    'accent-text': 'dark ? custom-accent.brighter(20%) : custom-accent.darker(20%)',
    // Survol et état actif des éléments neutres : teintés eux aussi.
    active: `custom-accent.mix(dark ? ${bg(dark)} : ${bg(light)}, 0.26)`,
  };
  // Fonds et bordures neutres : une légère teinte, assez pour sentir la couleur sans gêner la lecture.
  for (const name of ['background', 'bar', 'surface', 'sunken', 'input', 'border', 'border-strong']) {
    custom[name] = `custom-accent.mix(dark ? ${dark.get(name)[1]} : ${light.get(name)[1]}, 0.1)`;
  }
  for (const [name, [type, v]] of light) {
    const d = dark.get(name);
    if (!d) throw new Error(`Token « ${name} » absent du thème sombre`);
    const theme = `dark ? ${d[1]} : ${v}`;
    out.push(`    out property <${type}> ${name}: ${custom[name] ? `custom-accent.alpha > 0 ? (${custom[name]}) : (${theme})` : theme};`);
    // La couleur d'origine reste lisible, pour proposer de revenir à elle.
    if (name === 'accent') out.push(`    out property <${type}> theme-accent: ${theme};`);
  }
  out.push('}', '');

  for (const group of SHARED_GROUPS) {
    out.push(`export global ${GLOBAL_NAMES[group]} {`);
    for (const [name, type, v] of flatten(t[group], [group]).flatMap((tok) => slintProps(tok, t))) {
      // Mouvement réduit : seules les durées d'animation tombent à 0, pas les délais comme la fermeture des toasts.
      const value = name.startsWith('duration-') && group === 'motion' ? `ChanTheme.reduced-motion ? 0ms : ${v}` : v;
      out.push(`    out property <${type}> ${name}: ${value};`);
    }
    out.push('}', '');
  }
  return out.join('\n');
}

export const build = (t = loadTokens()) => ({ css: buildCss(t), slint: buildSlint(t) });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = build();
  const check = process.argv.includes('--check');
  const stale = [];
  for (const [key, rel] of Object.entries(OUTPUTS)) {
    if (check) {
      let current = '';
      try { current = readFileSync(root + rel, 'utf8'); } catch {}
      if (current !== files[key]) stale.push(rel);
    } else writeFileSync(root + rel, files[key]);
  }
  if (stale.length) {
    console.error(`Fichiers générés périmés : ${stale.join(', ')}\nLance : node tokens/generate.mjs`);
    process.exit(1);
  }
  console.log(check ? 'Tokens à jour.' : `Généré : ${Object.values(OUTPUTS).join(', ')}`);
}
