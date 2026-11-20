import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('segments : la pastille se place sous l’option choisie', async ({ page }) => {
  await page.getByRole('radio', { name: 'Mois' }).click();
  const box = await page.getByRole('radio', { name: 'Mois' }).boundingBox();
  await expect(async () => {
    const pill = await page.locator('.chanui-segmented .pill').first().boundingBox();
    expect(Math.abs(pill!.x - box!.x)).toBeLessThan(1);
    expect(Math.abs(pill!.width - box!.width)).toBeLessThan(1);
  }).toPass();
});

test('infobulle : délai au survol, immédiate sur la voisine', async ({ page }) => {
  const first = page.getByRole('button', { name: 'Copier le lien' });
  const second = page.getByRole('button', { name: 'Envoyer par e-mail' });
  await first.hover();
  await expect(page.locator('.bubble')).toHaveCount(0);
  await expect(page.locator('.bubble', { hasText: 'Copier le lien' })).toBeVisible();
  await second.hover();
  await expect(page.locator('.bubble', { hasText: 'Envoyer par e-mail' })).toBeVisible({ timeout: 100 });
});

test('barre latérale : le contenu voisin finit à sa place', async ({ page }) => {
  await page.getByRole('button', { name: 'Réduire le menu' }).click();
  const main = page.locator('.chanui-sidebar + *');
  await expect(main).toHaveCSS('transform', 'none');
  const aside = await page.locator('.chanui-sidebar').boundingBox();
  const next = await main.boundingBox();
  expect(Math.round(next!.x)).toBe(Math.round(aside!.x + aside!.width));
  // Repliée et immobile : les infobulles peuvent dépasser du panneau.
  await expect(page.locator('.chanui-sidebar')).toHaveClass(/rest/);
});

test('palette : ouverte sans animation', async ({ page }) => {
  await page.keyboard.press('Control+k');
  const panel = page.locator('.chanui-dialog .panel');
  await expect(panel).toHaveCSS('opacity', '1');
});

test('toast : en partant, sa place se referme sans saut', async ({ page }) => {
  await page.getByRole('button', { name: 'Succès' }).click();
  await page.getByRole('button', { name: 'Info', exact: true }).click();
  const toasts = page.locator('.chanui-toast');
  await expect(toasts).toHaveCount(2);
  // Pile déployée au survol : le plus récent est en bas ; on le ferme et on suit l'autre, au-dessus.
  await page.hover('.chanui-toaster');
  await page.waitForTimeout(400);
  const steps: number[] = await page.evaluate(async () => {
    const [newest, older] = [...document.querySelectorAll<HTMLElement>('.chanui-toast')];
    const ys: number[] = [];
    (newest.querySelector('button[aria-label="Fermer"]') as HTMLButtonElement).click();
    const start = performance.now();
    while (performance.now() - start < 500) {
      ys.push(older.getBoundingClientRect().top);
      await new Promise(requestAnimationFrame);
    }
    return ys.slice(1).map((y, i) => Math.abs(y - ys[i]));
  });
  const moved = steps.reduce((a, b) => a + b, 0);
  expect(moved).toBeGreaterThan(40);
  // Aucun bond : jamais plus d'un tiers du trajet en une seule image.
  expect(Math.max(...steps)).toBeLessThan(moved / 3);
});

test('pile de toasts : repliée puis déployée au survol, en pause pendant ce temps', async ({ page }) => {
  for (const n of ['Succès', 'Info', 'Erreur avec action']) await page.getByRole('button', { name: n, exact: true }).click();
  await page.mouse.move(5, 5);
  await page.waitForTimeout(400);
  const tops = () => page.locator('.chanui-toaster .item').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  const [front, second, third] = await tops();
  expect(front - second).toBe(10);
  expect(second - third).toBe(10);
  await page.hover('.chanui-toaster');
  await page.waitForTimeout(400);
  const open = await tops();
  expect(open[0] - open[1]).toBeGreaterThan(60);
  await page.waitForTimeout(7200);
  await expect(page.locator('.chanui-toast')).toHaveCount(3);
});

test('accordéon : la hauteur s’ouvre sans saut', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Peut-on revenir en arrière ?' });
  await button.scrollIntoViewIfNeeded();
  const steps: number[] = await button.evaluate(async (el) => {
    const panel = document.getElementById(el.getAttribute('aria-controls')!)!;
    const hs: number[] = [];
    (el as HTMLButtonElement).click();
    const start = performance.now();
    while (performance.now() - start < 400) {
      hs.push(panel.getBoundingClientRect().height);
      await new Promise(requestAnimationFrame);
    }
    return hs;
  });
  const total = steps.at(-1)! - steps[0];
  expect(total).toBeGreaterThan(30);
  const jumps = steps.slice(1).map((h, i) => h - steps[i]);
  expect(Math.max(...jumps)).toBeLessThan(total / 2);
});
