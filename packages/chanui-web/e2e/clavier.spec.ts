import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/gallery/');
});

test('menu : flèches, Entrée, Échap rend le focus', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Actions', exact: true });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: /Edit/ })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: /Delete/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('onglets : flèches et Fin', async ({ page }) => {
  await page.getByRole('tab', { name: 'Overview' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Logs' })).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Logs' })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'History' })).toHaveAttribute('aria-selected', 'true');
});

test('fenêtre : Échap ferme et rend le focus', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Delete…' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Delete this deployment?' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('palette : Ctrl K, filtre, Entrée', async ({ page }) => {
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox', { name: 'Search' });
  await expect(input).toBeFocused();
  await input.fill('sett');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Last command: Settings')).toBeVisible();
});

test('barre latérale : repli au clavier', async ({ page }) => {
  const toggle = page.getByRole('button', { name: 'Collapse menu' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Expand menu' })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.chanui-sidebar')).toHaveCSS('width', '76px');
});

test('interrupteur et segments', async ({ page }) => {
  const sw = page.getByRole('switch', { name: 'Notifications' });
  await sw.focus();
  await page.keyboard.press('Space');
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('radio', { name: 'Day' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Week' })).toBeChecked();
});

test('liste déroulante : flèches, Entrée, Échap, saisie d’une lettre', async ({ page }) => {
  const select = page.getByRole('combobox', { name: /Environment/ });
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
  await page.getByRole('combobox', { name: /Theme/ }).click();
  await page.getByRole('option', { name: 'Dark' }).click();
  await page.getByRole('combobox', { name: /Environment/ }).click();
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
  const button = page.getByRole('button', { name: 'Who gets notifications?' });
  await button.focus();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('region', { name: 'Who gets notifications?' })).toContainText('Project members');
  // Une seule section ouverte à la fois : la première s'est refermée.
  await expect(page.getByRole('button', { name: 'What is a deployment?' })).toHaveAttribute('aria-expanded', 'false');
});

test('zone de dépôt : choisir un fichier lance l’envoi simulé', async ({ page }) => {
  await page.getByLabel(/Add photos/).setInputFiles({ name: 'beach.png', mimeType: 'image/png', buffer: Buffer.alloc(2048) });
  const item = page.locator('.chanui-dropzone li', { hasText: 'beach.png' });
  await expect(item).toBeVisible();
  await expect(item).toContainText('Uploaded', { timeout: 8000 });
  await page.getByRole('button', { name: 'Remove beach.png' }).click();
  await expect(item).toHaveCount(0);
});

test('lecteur audio : lecture, pause, son coupé', async ({ page }) => {
  const audio = page.locator('.chanui-audio');
  const play = audio.getByRole('button', { name: 'Play' });
  await play.click();
  await expect(audio.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.waitForTimeout(600);
  const t = await page.locator('.chanui-audio audio').evaluate((a: HTMLAudioElement) => a.currentTime);
  expect(t).toBeGreaterThan(0.1);
  await audio.getByRole('button', { name: 'Pause' }).click();
  await audio.getByRole('button', { name: 'Mute' }).click();
  await expect(audio.getByRole('button', { name: 'Unmute' })).toHaveAttribute('aria-pressed', 'true');
  const seek = audio.getByRole('slider', { name: 'Playback position' });
  await seek.focus();
  await page.keyboard.press('ArrowRight');
  await expect(seek).toHaveAttribute('aria-valuetext', /\d:\d\d \/ 0:06/);
});

test('journaux : filtrer par niveau', async ({ page }) => {
  const log = page.getByRole('log', { name: 'Deployment logs' });
  await expect(log.locator('.line')).toHaveCount(6);
  const info = page.getByRole('button', { name: 'Info 3' });
  await info.click();
  await expect(info).toHaveAttribute('aria-pressed', 'false');
  await expect(log.locator('.line')).toHaveCount(3);
  await page.getByRole('button', { name: 'Debug 1' }).click();
  await page.getByRole('button', { name: 'Warning 1' }).click();
  await page.getByRole('button', { name: 'Error 1' }).click();
  await expect(log).toContainText('No lines for these levels');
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
  await expect(page.getByRole('meter', { name: 'CPU' })).toHaveAttribute('aria-valuetext', '42%, Normal');
  await expect(page.getByRole('meter', { name: 'Disk' })).toHaveAttribute('aria-valuetext', '94%, Critical');
  await page.getByRole('slider', { name: /^Memory/ }).fill('80');
  await expect(page.getByRole('meter', { name: 'Memory' })).toHaveAttribute('aria-valuetext', '80%, Warning');
});

test('date : flèches, mois suivant, Entrée', async ({ page }) => {
  const field = page.getByRole('button', { name: /Release date/ });
  await field.click();
  const today = page.getByRole('button', { name: /^Friday,? 20 November 2026$/ });
  await expect(today).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('button', { name: /^Saturday,? 28 November 2026$/ })).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect(page.getByRole('dialog').getByRole('grid', { name: 'December 2026' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(field).toBeFocused();
  await expect(field).toContainText('28 Dec 2026');
});

test('période : deux jours au clavier', async ({ page }) => {
  const field = page.getByRole('button', { name: /Log period/ });
  await field.click();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(field).toContainText('20 Nov 2026 → 22 Nov 2026');
});

test('heure : flèches et chiffres', async ({ page }) => {
  const hours = page.getByRole('spinbutton', { name: 'Hours' });
  await hours.focus();
  await page.keyboard.press('ArrowUp');
  await expect(hours).toHaveAttribute('aria-valuenow', '15');
  await page.keyboard.type('08');
  const minutes = page.getByRole('spinbutton', { name: 'Minutes' });
  await expect(minutes).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(minutes).toHaveAttribute('aria-valuenow', '25');
  await expect(hours).toHaveAttribute('aria-valuenow', '8');
});

test('curseurs : flèches, paliers, deux poignées qui ne se croisent pas', async ({ page }) => {
  const volume = page.locator('.chanui-slider').getByRole('slider', { name: 'Volume' });
  await volume.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('PageUp');
  await expect(volume).toHaveAttribute('aria-valuenow', '51');
  const low = page.getByRole('slider', { name: 'Monthly budget (min)' });
  await low.focus();
  await page.keyboard.press('End');
  await expect(low).toHaveAttribute('aria-valuenow', '70');
  const quality = page.getByRole('slider', { name: 'Quality' });
  await quality.focus();
  await page.keyboard.press('ArrowRight');
  await expect(quality).toHaveAttribute('aria-valuetext', 'High');
});

test('curseur : clic sur la piste', async ({ page }) => {
  const volume = page.locator('.chanui-slider').getByRole('slider', { name: 'Volume' });
  const track = volume.locator('..');
  await track.scrollIntoViewIfNeeded();
  const box = (await track.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2);
  await expect(volume).toHaveAttribute('aria-valuenow', '90');
});

test('étiquettes : Entrée ajoute, Retour arrière retire', async ({ page }) => {
  const input = page.getByRole('textbox', { name: 'Service tags' });
  await input.fill('test');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Remove test' })).toBeVisible();
  await page.keyboard.press('Backspace');
  await expect(page.getByRole('button', { name: 'Remove test' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Remove panel' }).click();
  await expect(page.getByRole('list', { name: 'Service tags' }).getByRole('listitem')).toHaveCount(1);
});

test('liste réordonnable : au clavier puis à la souris', async ({ page }) => {
  const names = async () =>
    (await page.getByRole('list', { name: 'Startup order' }).getByRole('listitem').allInnerTexts()).map((n) => n.replace(/\s+/g, ' ').replace(/^\d+ /, '').trim());
  await page.getByRole('button', { name: 'Move Accounts panel' }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  expect(await names()).toEqual(['MCP server', 'Life journal', 'Accounts panel', 'Photos']);
  await expect(page.getByRole('button', { name: 'Move Accounts panel' })).toBeFocused();
  // Échap annule.
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Escape');
  expect((await names())[2]).toContain('Accounts panel');
  // Souris : « Photos » glissée tout en haut.
  const handle = page.getByRole('button', { name: 'Move Photos' });
  await handle.scrollIntoViewIfNeeded();
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  for (let k = 1; k <= 10; k++) await page.mouse.move(box.x + 20, box.y + 20 - k * 20);
  await page.mouse.up();
  await page.waitForTimeout(400);
  expect((await names())[0]).toContain('Photos');
});

test('pages d’état : bascule entre les cas', async ({ page }) => {
  await page.getByRole('radio', { name: 'VPN' }).click();
  await expect(page.getByRole('heading', { name: 'No VPN connection' })).toBeVisible();
  await expect(page.getByText('Open your VPN app.')).toBeVisible();
  await page.getByRole('radio', { name: 'Session' }).click();
  await expect(page.getByRole('button', { name: 'Sign in again' })).toBeVisible();
});

test('menu contextuel : clic droit, flèches, Échap ; touche clavier', async ({ page }) => {
  const zone = page.getByRole('button', { name: /Right-click here/ });
  await zone.click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: 'Open' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: /Copy link/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu', { name: 'Context menu' })).toHaveCount(0);
  await zone.focus();
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(zone).toContainText('last choice: Delete');
});

test('onglets du bas : page courante', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Mobile navigation' });
  await nav.getByRole('link', { name: /Alerts/ }).click();
  await expect(nav.getByRole('link', { name: /Alerts/ })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('Tab: alerts')).toBeVisible();
});

test('feuille du bas : Échap, puis glisser vers le bas', async ({ page }) => {
  const open = page.getByRole('button', { name: 'Open the bottom sheet' });
  await open.click();
  const sheet = page.getByRole('dialog', { name: 'Share the service' });
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await expect(sheet).toBeVisible();
  const handle = sheet.locator('.grab');
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 60, { steps: 2 });
  await page.mouse.up();
  await expect(sheet).toBeHidden();
});

test('visite guidée : suivant, précédent, terminer', async ({ page }) => {
  const start = page.getByRole('button', { name: 'Start the tour' });
  await start.click();
  const card = page.getByRole('dialog', { name: 'The theme' });
  await expect(card).toBeVisible();
  await expect(card.getByRole('button', { name: 'Next' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeVisible();
  await page.getByRole('dialog', { name: 'Navigation' }).getByRole('button', { name: 'Next' }).click();
  await page.getByRole('dialog', { name: 'On phones' }).getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog', { name: 'On phones' })).toHaveCount(0);
  await expect(start).toBeFocused();
});

test('appairage : code QR et code à taper', async ({ page }) => {
  await expect(page.getByRole('img', { name: 'QR code to scan' })).toBeVisible();
  await expect(page.locator('.chanui-qr .code')).toHaveText(/^\d{3} \d{3}$/);
  await expect(page.getByRole('timer')).toContainText('Expires in');
});
