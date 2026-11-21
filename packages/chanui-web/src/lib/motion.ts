// Transitions Svelte alimentées par les tokens de mouvement (durées et courbes lues dans les variables CSS).
// Le mouvement réduit est géré par tokens.css, qui ramène les durées à ~0.

type Duration = 'press' | 'base' | 'slow' | 'slower';
type Easing = 'soft' | 'enter' | 'exit' | 'breathe';

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Durée d'une variable CSS en ms. Les minifieurs réécrivent « 7000ms » en « 7s » : l'unité compte. */
export function cssTime(name: string): number {
  const v = cssVar(name);
  return (v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000) || 0;
}

export function duration(name: Duration): number {
  return cssTime(`--chanui-motion-duration-${name}`);
}

/** Résout une courbe cubic-bezier (x1, y1, x2, y2) : progression du temps → progression de l'animation. */
export function bezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x) => {
    if (x <= 0 || x >= 1) return x;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) {
      t = (lo + hi) / 2;
      if (at(x1, x2, t) < x) lo = t;
      else hi = t;
    }
    return at(y1, y2, t);
  };
}

/** Courbe au format CSS, pour l'API Web Animations. */
export function cssEasing(name: Easing): string {
  return cssVar(`--chanui-motion-easing-${name}`) || 'ease';
}

export function easing(name: Easing): (t: number) => number {
  const nums = cssVar(`--chanui-motion-easing-${name}`).match(/[\d.]+/g)?.map(Number);
  return nums?.length === 4 ? bezier(nums[0], nums[1], nums[2], nums[3]) : (t) => t;
}

type SlideParams = { x?: number; y?: number; scale?: number; delay?: number };
type MotionParams = SlideParams & { speed?: Duration; /** Aucune animation (ouverture au clavier très fréquente). */ instant?: boolean };

/** Entrée : fondu + glissement, courbe « entrée ». */
export function enter(_node: Element, { x = 0, y = 0, scale = 1, delay = 0, speed = 'base', instant = false }: MotionParams = {}) {
  return slide({ x, y, scale, delay }, instant ? 0 : duration(speed), easing('enter'));
}

/** Sortie : un cran plus courte que l'entrée, courbe « sortie ». */
export function exit(_node: Element, { x = 0, y = 0, scale = 1, delay = 0, speed = 'press', instant = false }: MotionParams = {}) {
  return slide({ x, y, scale, delay }, instant ? 0 : duration(speed), easing('exit'));
}

function slide({ x = 0, y = 0, scale = 1, delay = 0 }: SlideParams, ms: number, ease: (t: number) => number) {
  return {
    delay,
    duration: ms,
    easing: ease,
    css: (t: number, u: number) =>
      `opacity: ${t}; transform: translate(${u * x}px, ${u * y}px) scale(${1 - u * (1 - scale)});`,
  };
}

/**
 * Sortie d'un élément de pile (toasts) : il s'efface en glissant (press, courbe « sortie »),
 * pendant que sa place se referme sans saut (lignes de grille de 1fr à 0fr, base, courbe « douce »).
 * L'élément doit être en `display: grid` avec un seul enfant en `min-height: 0`.
 */
export function collapseOut(_node: Element, { y = 14 } = {}) {
  const total = duration('base');
  const fade = Math.min(1, duration('press') / (total || 1));
  const out = easing('exit');
  const soft = easing('soft');
  return {
    duration: total,
    css: (t: number) => {
      const p = 1 - t; // progression de la sortie, de 0 à 1
      const f = out(Math.min(1, p / fade));
      return `opacity: ${1 - f}; translate: 0 ${f * y}px; scale: ${1 - 0.03 * f}; grid-template-rows: ${1 - soft(p)}fr;`;
    },
  };
}
