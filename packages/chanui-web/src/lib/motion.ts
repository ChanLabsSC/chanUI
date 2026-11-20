// Transitions Svelte alimentées par les tokens de mouvement (durées et courbes lues dans les variables CSS).
// Le mouvement réduit est géré par tokens.css, qui ramène les durées à ~0.

type Duration = 'press' | 'base' | 'slow' | 'slower';
type Easing = 'soft' | 'enter' | 'exit' | 'breathe';

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function duration(name: Duration): number {
  const v = cssVar(`--chanui-motion-duration-${name}`);
  return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000 || 0;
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

export function easing(name: Easing): (t: number) => number {
  const nums = cssVar(`--chanui-motion-easing-${name}`).match(/[\d.]+/g)?.map(Number);
  return nums?.length === 4 ? bezier(nums[0], nums[1], nums[2], nums[3]) : (t) => t;
}

type SlideParams = { x?: number; y?: number; scale?: number; delay?: number };

/** Entrée : fondu + glissement, courbe « entrée ». */
export function enter(_node: Element, { x = 0, y = 0, scale = 1, delay = 0, speed = 'base' as Duration } = {}) {
  return slide({ x, y, scale, delay }, duration(speed), easing('enter'));
}

/** Sortie : un cran plus courte que l'entrée, courbe « sortie ». */
export function exit(_node: Element, { x = 0, y = 0, scale = 1, delay = 0, speed = 'press' as Duration } = {}) {
  return slide({ x, y, scale, delay }, duration(speed), easing('exit'));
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
