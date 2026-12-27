import { expect, test, type Page } from '@playwright/test';
import { createRequire } from 'node:module';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

async function open(page: Page, theme: 'light' | 'dark') {
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
  await page.goto('/gallery/');
  await page.evaluate(() => document.fonts.ready);
  // Lazy covers further down the page: load them all before looking.
  await page.evaluate(() => Promise.all([...document.images].map((i) => ((i.loading = 'eager'), i.decode()))));
}

for (const theme of ['light', 'dark'] as const) {
  test(`capture de la galerie (${theme})`, async ({ page }) => {
    await open(page, theme);
    await expect(page).toHaveScreenshot(`galerie-${theme}.png`, { fullPage: true });
  });

  test(`aucune violation d'accessibilité (${theme})`, async ({ page }) => {
    await open(page, theme);
    await page.addScriptTag({ path: axePath });
    const violations = await page.evaluate(async () => {
      const result = await (window as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] });
      return result.violations.map((v: any) => `${v.id} : ${v.nodes.map((n: any) => n.target.join(' ')).join(' | ')}`);
    });
    expect(violations).toEqual([]);
  });
}
