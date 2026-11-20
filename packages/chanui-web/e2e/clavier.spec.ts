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

test('liste déroulante : flèches, Entrée, Échap, saisie d’une lettre', async ({ page }) => {
  const select = page.getByRole('combobox', { name: /Environnement/ });
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(select).toHaveText('Test');
  await expect(select).toBeFocused();
  await page.keyboard.press('l');
  await expect(select).toHaveText('Local');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(select).toHaveText('Local');
});

test('liste déroulante : clic sur une option, couleurs du thème', async ({ page }) => {
  await page.getByRole('combobox', { name: /Thème/ }).click();
  await page.getByRole('option', { name: 'Sombre' }).click();
  await page.getByRole('combobox', { name: /Environnement/ }).click();
  const bg = await page.getByRole('listbox').evaluate((el) => getComputedStyle(el).backgroundColor);
  const surface = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.background = 'var(--chanui-color-surface)';
    document.body.append(probe);
    return getComputedStyle(probe).backgroundColor;
  });
  expect(bg).toBe(surface);
});

test('accordéon : Entrée ouvre, le contenu fermé est hors du parcours clavier', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Qui reçoit les notifications ?' });
  await button.focus();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('region', { name: 'Qui reçoit les notifications ?' })).toContainText('Les membres du projet');
  // Une seule section ouverte à la fois : la première s'est refermée.
  await expect(page.getByRole('button', { name: 'Qu’est-ce qu’un déploiement ?' })).toHaveAttribute('aria-expanded', 'false');
});

test('zone de dépôt : choisir un fichier lance l’envoi simulé', async ({ page }) => {
  await page.getByLabel(/Ajouter des photos/).setInputFiles({ name: 'plage.png', mimeType: 'image/png', buffer: Buffer.alloc(2048) });
  const item = page.locator('.chanui-dropzone li', { hasText: 'plage.png' });
  await expect(item).toBeVisible();
  await expect(item).toContainText('Envoyé', { timeout: 8000 });
  await page.getByRole('button', { name: 'Retirer plage.png' }).click();
  await expect(item).toHaveCount(0);
});

test('lecteur audio : lecture, pause, son coupé', async ({ page }) => {
  const play = page.getByRole('button', { name: 'Lire' });
  await play.click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.waitForTimeout(600);
  const t = await page.locator('.chanui-audio audio').evaluate((a: HTMLAudioElement) => a.currentTime);
  expect(t).toBeGreaterThan(0.2);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Couper le son' }).click();
  await expect(page.getByRole('button', { name: 'Remettre le son' })).toHaveAttribute('aria-pressed', 'true');
  const seek = page.getByRole('slider', { name: 'Position de lecture' });
  await seek.focus();
  await page.keyboard.press('ArrowRight');
  await expect(seek).toHaveAttribute('aria-valuetext', /\d:\d\d \/ 0:06/);
});

test('journaux : filtrer par niveau', async ({ page }) => {
  const log = page.getByRole('log', { name: 'Journaux du déploiement' });
  await expect(log.locator('.line')).toHaveCount(6);
  const info = page.getByRole('button', { name: 'Info 3' });
  await info.click();
  await expect(info).toHaveAttribute('aria-pressed', 'false');
  await expect(log.locator('.line')).toHaveCount(3);
  await page.getByRole('button', { name: 'Détail 1' }).click();
  await page.getByRole('button', { name: 'Alerte 1' }).click();
  await page.getByRole('button', { name: 'Erreur 1' }).click();
  await expect(log).toContainText('Aucune ligne pour ces niveaux');
});

test('arborescence : flèches, ouverture, choix au clavier', async ({ page }) => {
  const src = page.getByRole('treeitem', { name: 'src', exact: true });
  await src.focus();
  await expect(src).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowDown');
  const lib = page.getByRole('treeitem', { name: 'lib' });
  await expect(lib).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(lib).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('treeitem', { name: 'index.ts' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('treeitem', { name: 'index.ts' })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(lib).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(lib).toHaveAttribute('aria-expanded', 'false');
});

test('jauge : seuils écrits en toutes lettres', async ({ page }) => {
  await expect(page.getByRole('meter', { name: 'Processeur' })).toHaveAttribute('aria-valuetext', '42 %, Normal');
  await expect(page.getByRole('meter', { name: 'Disque' })).toHaveAttribute('aria-valuetext', '94 %, Critique');
  await page.getByRole('slider').last().fill('80');
  await expect(page.getByRole('meter', { name: 'Mémoire' })).toHaveAttribute('aria-valuetext', '80 %, Attention');
});
