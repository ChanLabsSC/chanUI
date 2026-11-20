import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
});

test('menu : flèches, Entrée, Échap rend le focus', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Actions', exact: true });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: /Modifier/ })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: /Supprimer/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('onglets : flèches et Fin', async ({ page }) => {
  await page.getByRole('tab', { name: 'Aperçu' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Journaux' })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Journaux' })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Historique' })).toHaveAttribute('aria-selected', 'true');
});

test('fenêtre : Échap ferme et rend le focus', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Supprimer…' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Supprimer ce déploiement ?' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('palette : Ctrl K, filtre, Entrée', async ({ page }) => {
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox', { name: 'Rechercher' });
  await expect(input).toBeFocused();
  await input.fill('regl');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Dernière commande : Réglages')).toBeVisible();
});

test('barre latérale : repli au clavier', async ({ page }) => {
  const toggle = page.getByRole('button', { name: 'Réduire le menu' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Agrandir le menu' })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.chanui-sidebar')).toHaveCSS('width', '76px');
});

test('interrupteur et segments', async ({ page }) => {
  const sw = page.getByRole('switch', { name: 'Notifications' });
  await sw.focus();
  await page.keyboard.press('Space');
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('radio', { name: 'Jour' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Semaine' })).toBeChecked();
});
