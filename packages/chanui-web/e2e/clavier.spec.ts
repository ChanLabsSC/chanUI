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
  expect(t).toBeGreaterThan(0.1);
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
  await page.getByRole('slider', { name: /^Mémoire/ }).fill('80');
  await expect(page.getByRole('meter', { name: 'Mémoire' })).toHaveAttribute('aria-valuetext', '80 %, Attention');
});

test('date : flèches, mois suivant, Entrée', async ({ page }) => {
  const field = page.getByRole('button', { name: /Date de mise en ligne/ });
  await field.click();
  const today = page.getByRole('button', { name: 'vendredi 20 novembre 2026' });
  await expect(today).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('button', { name: 'samedi 28 novembre 2026' })).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect(page.getByRole('grid', { name: 'décembre 2026' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(field).toBeFocused();
  await expect(field).toContainText('28 déc. 2026');
});

test('période : deux jours au clavier', async ({ page }) => {
  const field = page.getByRole('button', { name: /Période des journaux/ });
  await field.click();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(field).toContainText('20 nov. 2026 → 22 nov. 2026');
});

test('heure : flèches et chiffres', async ({ page }) => {
  const hours = page.getByRole('spinbutton', { name: 'Heures' });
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
  const volume = page.getByRole('slider', { name: 'Volume' });
  await volume.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('PageUp');
  await expect(volume).toHaveAttribute('aria-valuenow', '51');
  const low = page.getByRole('slider', { name: 'Budget mensuel (min)' });
  await low.focus();
  await page.keyboard.press('End');
  await expect(low).toHaveAttribute('aria-valuenow', '70');
  const quality = page.getByRole('slider', { name: 'Qualité' });
  await quality.focus();
  await page.keyboard.press('ArrowRight');
  await expect(quality).toHaveAttribute('aria-valuetext', 'Haute');
});

test('curseur : clic sur la piste', async ({ page }) => {
  const volume = page.getByRole('slider', { name: 'Volume' });
  const track = volume.locator('..');
  await track.scrollIntoViewIfNeeded();
  const box = (await track.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2);
  await expect(volume).toHaveAttribute('aria-valuenow', '90');
});

test('étiquettes : Entrée ajoute, Retour arrière retire', async ({ page }) => {
  const input = page.getByRole('textbox', { name: 'Étiquettes du service' });
  await input.fill('test');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Retirer test' })).toBeVisible();
  await page.keyboard.press('Backspace');
  await expect(page.getByRole('button', { name: 'Retirer test' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Retirer panel' }).click();
  await expect(page.getByRole('list', { name: 'Étiquettes du service' }).getByRole('listitem')).toHaveCount(1);
});

test('liste réordonnable : au clavier puis à la souris', async ({ page }) => {
  const names = async () =>
    (await page.getByRole('list', { name: 'Ordre de démarrage' }).getByRole('listitem').allInnerTexts()).map((n) => n.replace(/\s+/g, ' ').replace(/^\d+ /, '').trim());
  await page.getByRole('button', { name: 'Déplacer Panel de comptes' }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  expect(await names()).toEqual(['Serveur MCP', 'Journal de vie', 'Panel de comptes', 'Photos']);
  await expect(page.getByRole('button', { name: 'Déplacer Panel de comptes' })).toBeFocused();
  // Échap annule.
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Escape');
  expect((await names())[2]).toContain('Panel de comptes');
  // Souris : « Photos » glissée tout en haut.
  const handle = page.getByRole('button', { name: 'Déplacer Photos' });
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
  await expect(page.getByRole('heading', { name: 'Pas de connexion au VPN' })).toBeVisible();
  await expect(page.getByText('Ouvre l’app NetBird.')).toBeVisible();
  await page.getByRole('radio', { name: 'Session' }).click();
  await expect(page.getByRole('button', { name: 'Se reconnecter' })).toBeVisible();
});

test('menu contextuel : clic droit, flèches, Échap ; touche clavier', async ({ page }) => {
  const zone = page.getByRole('button', { name: /Clic droit ici/ });
  await zone.click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: 'Ouvrir' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: /Copier le lien/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu', { name: 'Menu contextuel' })).toHaveCount(0);
  await zone.focus();
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem', { name: 'Supprimer' }).click();
  await expect(zone).toContainText('dernier choix : Supprimer');
});

test('onglets du bas : page courante', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Navigation mobile' });
  await nav.getByRole('link', { name: /Alertes/ }).click();
  await expect(nav.getByRole('link', { name: /Alertes/ })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('Onglet : alertes')).toBeVisible();
});

test('feuille du bas : Échap, puis glisser vers le bas', async ({ page }) => {
  const open = page.getByRole('button', { name: 'Ouvrir la feuille du bas' });
  await open.click();
  const sheet = page.getByRole('dialog', { name: 'Partager le service' });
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
  const start = page.getByRole('button', { name: 'Lancer la visite' });
  await start.click();
  const card = page.getByRole('dialog', { name: 'Le thème' });
  await expect(card).toBeVisible();
  await expect(card.getByRole('button', { name: 'Suivant' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'La navigation' })).toBeVisible();
  await page.getByRole('dialog', { name: 'La navigation' }).getByRole('button', { name: 'Suivant' }).click();
  await page.getByRole('dialog', { name: 'Sur téléphone' }).getByRole('button', { name: 'Terminer' }).click();
  await expect(page.getByRole('dialog', { name: 'Sur téléphone' })).toHaveCount(0);
  await expect(start).toBeFocused();
});

test('appairage : code QR et code à taper', async ({ page }) => {
  await expect(page.getByRole('img', { name: 'Code QR à scanner' })).toBeVisible();
  await expect(page.locator('.chanui-qr .code')).toHaveText(/^\d{3} \d{3}$/);
  await expect(page.getByRole('timer')).toContainText('Expire dans');
});
