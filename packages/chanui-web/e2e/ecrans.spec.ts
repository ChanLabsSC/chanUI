import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/gallery/');
});

test('table: sort, check, delete, undo', async ({ page }) => {
  const table = page.getByRole('table', { name: 'Running services' });
  const first = table.locator('tbody th').first();
  const memory = table.getByRole('columnheader', { name: 'Memory (MB)' });
  await memory.getByRole('button').click();
  await expect(first).toHaveText('MCP server');
  await expect(memory).toHaveAttribute('aria-sort', 'ascending');
  await memory.getByRole('button').click();
  await expect(first).toHaveText('Life journal');
  await table.getByRole('button', { name: 'Last seen' }).click();
  await expect(first).toHaveText('MCP server');
  await table.getByRole('checkbox', { name: 'Select Photos' }).check();
  const all = table.getByRole('checkbox', { name: 'Select all' });
  expect(await all.evaluate((el: HTMLInputElement) => el.indeterminate)).toBe(true);
  await page.getByRole('button', { name: 'Delete selected' }).click();
  await expect(table.getByText('Photos')).toHaveCount(0);
  await expect(page.getByText('1 selected')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(table.getByText('Photos')).toBeVisible();
  await all.check();
  await expect(page.getByText('4 selected')).toBeVisible();
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await expect(all).not.toBeChecked();
});

test('popover: focus goes in and comes back, a click outside closes', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Quick filters' });
  const panel = page.getByRole('dialog', { name: 'Quick filters' });
  await opener.click();
  await expect(panel).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(panel.getByRole('checkbox', { name: 'Failed only' })).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(opener).toBeFocused();
  await opener.click();
  await page.getByRole('heading', { name: 'Tables and panels' }).click();
  await expect(panel).toHaveCount(0);
});

test('drawer: opens twice, closes with Escape and with its button', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Open the drawer' });
  const drawer = page.getByRole('dialog', { name: 'Service detail' });
  await opener.click();
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await expect(opener).toBeFocused();
  await opener.click();
  await expect(drawer.getByText('Version 1.4.2 online')).toBeVisible();
  await drawer.getByRole('button', { name: 'Close' }).click();
  await expect(drawer).toHaveCount(0);
});

test('small fields: password, number, rating, copy', async ({ page, context }) => {
  const password = page.getByLabel('Account password');
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password' }).first().click();
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toHaveValue('not a real one');

  const number = page.getByRole('spinbutton', { name: 'Replicas' });
  await page.getByRole('button', { name: 'Increase: Replicas' }).click();
  await expect(number).toHaveValue('3');
  await number.fill('99');
  await number.press('Tab');
  await expect(number).toHaveValue('8');
  await expect(page.getByRole('button', { name: 'Increase: Replicas' })).toBeDisabled();
  await number.fill('');
  await page.getByRole('button', { name: 'Decrease: Replicas' }).click();
  await expect(number).toHaveValue('0');

  const rating = page.getByRole('group', { name: 'Your rating' });
  await rating.getByRole('radio', { name: '2 out of 5' }).click();
  await expect(rating.getByRole('radio', { name: '2 out of 5' })).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(rating.getByRole('radio', { name: '3 out of 5' })).toBeChecked();
  await rating.getByRole('radio', { name: '3 out of 5' }).click();
  await expect(rating.locator(':checked')).toHaveCount(0);

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const field = page.locator('.chanui-field', { has: page.getByLabel('Invitation link') });
  await field.getByRole('button', { name: 'Copy' }).click();
  await expect(field.getByRole('status')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('https://chan.example/invite/7f3a21c');
  // Plain HTTP address: no `navigator.clipboard`.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.locator('.chanui-code').getByRole('button', { name: 'Copy' }).click();
  await expect(page.locator('.chanui-code').getByRole('status')).toHaveText('Copied');
});

test('chart: value on hover and from the keyboard', async ({ page }) => {
  const chart = page.locator('.chanui-chart');
  await chart.locator('.column').nth(2).hover();
  await expect(chart.locator('.tip')).toHaveText('51Mar');
  await chart.getByRole('group').focus();
  await page.keyboard.press('End');
  await expect(chart.locator('.tip')).toHaveText('94Dec');
  await page.getByRole('radio', { name: 'Line', exact: true }).click();
  await expect(chart.locator('path.line')).toBeVisible();
});

test('job queue: pause, retry, remove', async ({ page }) => {
  const queue = page.getByRole('list', { name: 'Downloads' });
  await queue.getByRole('button', { name: 'Pause: Harbour Lights (FLAC)' }).click();
  await expect(queue.getByRole('button', { name: 'Resume: Harbour Lights (FLAC)' })).toBeVisible();
  await queue.getByRole('button', { name: 'Retry: Copper Sky' }).click();
  await expect(queue.getByText('The server closed the connection.')).toHaveCount(0);
  await queue.getByRole('button', { name: 'Remove: Night Ferry' }).click();
  await expect(queue.getByText('Night Ferry')).toHaveCount(0);
});

test('carousel: buttons scroll and stop at the ends', async ({ page }) => {
  const row = page.getByRole('region', { name: 'Recently added' });
  const previous = row.getByRole('button', { name: /^Previous/ });
  await expect(previous).toBeDisabled();
  await row.getByRole('button', { name: /^Next/ }).click();
  await expect(previous).toBeEnabled();
  await row.getByRole('button', { name: /^Next/ }).click();
  await expect(row.getByRole('button', { name: /^Next/ })).toBeDisabled();
});

test('video: play, chapters, subtitles, audio, keyboard', async ({ page }) => {
  const player = page.getByRole('region', { name: 'Night Ferry' });
  const video = player.locator('video');
  const now = () => video.evaluate((v: HTMLVideoElement) => v.currentTime);
  await expect(player.getByText('0:00 / 0:12')).toBeVisible();
  await player.getByRole('button', { name: 'Chapters' }).click();
  await player.getByRole('button', { name: /Open sea/ }).click();
  await expect.poll(now).toBeCloseTo(5, 0);
  await expect(player.locator('.chapter')).toHaveText('Open sea');
  await player.getByRole('button', { name: 'Subtitles and audio' }).click();
  await player.getByRole('radio', { name: 'Français' }).check();
  expect(await video.evaluate((v: HTMLVideoElement) => [...v.textTracks].map((x) => x.mode))).toEqual(['disabled', 'showing']);
  await player.getByRole('radio', { name: 'Commentary' }).check();
  await expect(player.getByRole('radio', { name: 'Commentary' })).toBeChecked();
  await page.keyboard.press('Escape');
  await player.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(now).toBeCloseTo(10, 0);
  await page.keyboard.press('m');
  await expect(player.getByRole('button', { name: 'Unmute' })).toBeVisible();
  await page.keyboard.press('k');
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
});

test('profiles and sign in', async ({ page }) => {
  await page.getByRole('button', { name: 'Owen , locked' }).or(page.getByRole('button', { name: 'Owen, locked' })).click();
  await expect(page.getByText('Chosen profile: owen')).toBeVisible();
});

test('settings page: sections and search', async ({ page }) => {
  await page.getByRole('radio', { name: 'Settings', exact: true }).click();
  const settings = page.locator('.chanui-settings-page');
  await expect(settings.getByText('Animated covers').first()).toBeVisible();
  await settings.getByRole('button', { name: 'Alerts' }).click();
  const weekly = settings.getByRole('switch', { name: 'Weekly summary' });
  await weekly.check({ force: true });
  await settings.getByLabel('Search settings').fill('meme');
  await expect(settings.locator('.chanui-setting:visible')).toHaveCount(1);
  await expect(settings.getByRole('heading', { name: 'Sound' })).toBeVisible();
  await expect(settings.getByRole('heading', { name: 'Email' })).toBeHidden();
  await settings.getByLabel('Search settings').fill('zzz');
  await expect(settings.getByText('No results')).toBeVisible();
  await settings.getByRole('button', { name: 'Alerts' }).click();
  await expect(weekly).toBeChecked();
});

test('library: search, filter, sort, list view', async ({ page }) => {
  await page.getByRole('radio', { name: 'Library', exact: true }).click();
  const view = page.locator('.chanui-library');
  await expect(view.getByRole('status')).toHaveText('Items: 5,000');
  await view.getByRole('button', { name: 'Mira Sol' }).click();
  await expect(view.getByRole('status')).toHaveText('Items: 1,250');
  await view.getByLabel('Search').fill('mira 4998');
  await expect(view.getByRole('status')).toHaveText('Items: 1');
  await view.getByLabel('Search').fill('');
  await view.getByRole('button', { name: 'List', exact: true }).click();
  await view.getByRole('combobox', { name: 'Sort by' }).click();
  await page.getByRole('option', { name: 'Most recent' }).click();
  await expect(view.getByRole('listitem').first()).toContainText('Track 4998');
});

test('password gate: empty, wrong, then right password', async ({ page }) => {
  await page.getByRole('radio', { name: 'Password', exact: true }).click();
  const gate = page.getByRole('region', { name: 'Password required' });
  const field = gate.getByLabel('Password', { exact: true });
  await gate.getByRole('button', { name: 'Unlock' }).click();
  await expect(field).toHaveAccessibleDescription('Enter the password.');
  await expect(field).toBeFocused();
  await page.keyboard.type('nope');
  await expect(field).not.toHaveAttribute('aria-invalid');
  await page.keyboard.press('Enter');
  await expect(field).toBeDisabled();
  await expect(field).toHaveAccessibleDescription('Wrong password. Try again.');
  await expect(field).toBeFocused();
  // The refused password is selected: typing replaces it.
  await page.keyboard.type('demo');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Photos is open.')).toBeVisible();
});

test('connection banner: retry, then back online', async ({ page }) => {
  await page.getByRole('radio', { name: 'Offline', exact: true }).click();
  const banner = page.locator('.chanui-connection');
  await expect(banner.getByText('You are offline')).toBeVisible();
  await banner.getByRole('button', { name: 'Retry' }).click();
  await expect(banner.getByText('Reconnecting…')).toBeVisible();
  await page.getByRole('radio', { name: 'Online', exact: true }).click();
  await expect(banner.getByText('Back online')).toBeVisible();
  await expect(banner.getByText('Back online')).toHaveCount(0, { timeout: 5000 });
});

test('undo, notifications, shortcuts', async ({ page }) => {
  await page.getByRole('button', { name: 'Delete with undo' }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByText('Playlist restored')).toBeVisible();
  await page.getByRole('button', { name: 'Notifications, 2 unread' }).click();
  const panel = page.getByRole('dialog', { name: 'Notifications' });
  await expect(panel.getByRole('listitem')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /^Notifications, / })).toHaveCount(0);
  await page.keyboard.press('Shift+?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toHaveCount(0);
  await page.getByLabel('Service name').first().focus();
  await page.keyboard.type('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toHaveCount(0);
});

test('density changes the size of the controls, nothing overflows', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Open the drawer' });
  const height = async () => Math.round((await button.boundingBox())!.height);
  expect(await height()).toBe(44);
  await page.getByRole('radio', { name: 'Compact' }).click();
  expect(await height()).toBe(36);
  await page.getByRole('radio', { name: 'TV', exact: true }).click();
  expect(await height()).toBe(57);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

for (const screen of ['Profiles', 'Sign in', 'Password', 'Settings', 'Library', 'Detail']) {
  test(`screen “${screen}”: accessible, fits a phone`, async ({ page }) => {
    await page.getByRole('radio', { name: screen, exact: true }).click();
    const { createRequire } = await import('node:module');
    await page.addScriptTag({ path: createRequire(import.meta.url).resolve('axe-core/axe.min.js') });
    const violations = await page.evaluate(async () => (await (window as any).axe.run('.screen', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v: any) => `${v.id}: ${v.nodes.map((n: any) => n.target.join(' ')).join(' | ')}`));
    expect(violations).toEqual([]);
    await page.setViewportSize({ width: 390, height: 800 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}

test('on-screen keyboard: clicks, arrows, digits', async ({ page }) => {
  const keyboard = page.getByRole('group', { name: 'On-screen keyboard' });
  const field = page.getByLabel('Film to find');
  const key = (name: string) => keyboard.getByRole('button', { name, exact: true });
  await field.focus();
  for (const name of ['Shift', 'a', 'b', 'Space', 'Symbols and accents', 'é', 'Letters', 'c', 'Backspace']) await key(name === 'a' ? 'A' : name).click();
  await expect(field).toHaveValue('Ab é');
  await expect(field).toBeFocused();

  await key('1').focus();
  await page.keyboard.press('ArrowDown');
  await expect(key('q')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await expect(key('w')).toBeFocused();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  await expect(key('Symbols and accents')).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(key('Search')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Search: Ab éq')).toBeVisible();

  const pad = page.getByRole('group', { name: 'PIN keypad' });
  for (const digit of '12345') await pad.getByRole('button', { name: digit }).click();
  await expect(page.getByLabel('Profile PIN')).toHaveValue('1234');
  await pad.getByRole('button', { name: 'Backspace' }).click();
  await expect(page.getByLabel('Profile PIN')).toHaveValue('123');
});
