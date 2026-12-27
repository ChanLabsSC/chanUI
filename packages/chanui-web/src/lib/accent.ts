// Accent colour taken from a cover, with its contrast guaranteed in both themes.

export type Rgb = [number, number, number];

/** Page backgrounds of the light and dark themes (tokens `color.background`; a test keeps them in step). */
export const backgrounds: { light: Rgb; dark: Rgb } = { light: [250, 247, 242], dark: [26, 22, 19] };

const mix = (a: Rgb, b: Rgb, k: number) => a.map((v, i) => Math.round(v * k + b[i] * (1 - k))) as Rgb;

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, from 1 to 21. */
export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Dominant vivid colour of RGBA pixels; `null` for a grey, black or white picture. */
export function dominantColor(pixels: ArrayLike<number>): Rgb | null {
  // 24 hue families, each weighted by how vivid its pixels are.
  const bins = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
  let total = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    total++;
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const max = Math.max(r, g, b);
    const chroma = max - Math.min(r, g, b);
    if (chroma < 32) continue;
    const hue = max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
    const bin = bins[Math.floor(hue * 4) % 24];
    const weight = chroma / 255;
    bin.weight += weight;
    bin.r += r * weight;
    bin.g += g * weight;
    bin.b += b * weight;
  }
  const best = bins.reduce((a, b) => (b.weight > a.weight ? b : a));
  if (!total || best.weight / total < 0.01) return null;
  return [best.r, best.g, best.b].map((v) => Math.round(v / best.weight)) as Rgb;
}

/** Darkens (light theme) or lightens (dark theme) a colour until it reads at 4.5:1, even on its own soft background. */
export function readableAccent(color: Rgb, theme: 'light' | 'dark'): Rgb {
  const background = backgrounds[theme];
  const target: Rgb = theme === 'light' ? [0, 0, 0] : [255, 255, 255];
  for (let k = 0; k <= 1; k += 0.02) {
    const candidate = mix(target, color, k);
    if (contrast(candidate, mix(candidate, background, 0.2)) >= 4.5) return candidate;
  }
  return target;
}

/**
 * Accent of a cover, as raw RGB. `null` when the picture has no clear colour or cannot be read
 * (a cover from another domain needs CORS headers).
 */
export async function accentFromImage(src: string): Promise<Rgb | null> {
  try {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = src;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 48;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, 48, 48);
    return dominantColor(context.getImageData(0, 0, 48, 48).data);
  } catch {
    return null;
  }
}

const names = ['accent', 'accent-hover', 'accent-soft', 'accent-text', 'on-accent'] as const;

/** Applies an accent to an element and everything inside it (the whole page by default); `null` restores the theme's. */
export function applyAccent(color: Rgb | null, element: HTMLElement = document.documentElement) {
  for (const name of names) element.style.removeProperty(`--chanui-color-${name}`);
  if (!color) return;
  const css = (rgb: Rgb) => `rgb(${rgb.join(' ')})`;
  const variants = (['light', 'dark'] as const).map((theme) => {
    const accent = readableAccent(color, theme);
    return {
      accent,
      'accent-hover': mix(theme === 'light' ? [0, 0, 0] : [255, 255, 255], accent, 0.14),
      'accent-soft': mix(accent, backgrounds[theme], 0.2),
      'accent-text': accent,
      'on-accent': theme === 'light' ? ([255, 255, 255] as Rgb) : backgrounds.dark,
    };
  });
  // light-dark() follows color-scheme, which the tokens set for each theme.
  for (const name of names) element.style.setProperty(`--chanui-color-${name}`, `light-dark(${css(variants[0][name])}, ${css(variants[1][name])})`);
}
