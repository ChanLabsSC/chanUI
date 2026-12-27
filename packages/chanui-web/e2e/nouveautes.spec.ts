import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/gallery/');
});

test('combobox: filter without accents, choose, Escape', async ({ page }) => {
  const input = page.getByRole('combobox', { name: 'Artist' });
  await input.click();
  await page.keyboard.type('eloi');
  await expect(page.getByRole('option')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('Éloïse Marchand');
  await expect(input).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.type('zzz');
  await expect(page.getByText('No results').last()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('Éloïse Marchand');
});

test('combobox: several choices', async ({ page }) => {
  const input = page.getByRole('combobox', { name: 'Platforms' });
  await input.focus();
  await page.keyboard.type('mega');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Remove Mega Drive' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await input.focus();
  await page.keyboard.press('Backspace');
  await expect(page.getByRole('button', { name: 'Remove Mega Drive' })).toHaveCount(0);
});

test('filter chips toggle', async ({ page }) => {
  const rock = page.getByRole('button', { name: /^Rock/ });
  await rock.click();
  await expect(rock).toHaveAttribute('aria-pressed', 'true');
  await rock.click();
  await expect(rock).toHaveAttribute('aria-pressed', 'false');
});

test('virtual list: few elements, right ones after a scroll', async ({ page }) => {
  const list = page.getByRole('list', { name: 'Tracks' });
  await list.scrollIntoViewIfNeeded();
  await expect(list.getByRole('link', { name: /^Track 1 / })).toBeVisible();
  expect(await list.getByRole('listitem').count()).toBeLessThan(80);
  await list.locator('..').evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(list.getByRole('link', { name: /^Track 5000 / })).toBeVisible();
  expect(await list.getByRole('listitem').count()).toBeLessThan(80);
});

test('app shell: sidebar when wide, bottom tabs and “More” when narrow', async ({ page }) => {
  const shell = page.locator('.chanui-shell');
  await expect(shell.locator('.chanui-sidebar')).toBeVisible();
  await expect(shell.locator('.chanui-bottom-tabs')).toBeHidden();
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(shell.locator('.chanui-sidebar')).toBeHidden();
  await shell.getByRole('link', { name: 'More' }).click();
  await page.getByRole('dialog', { name: 'More' }).getByRole('button', { name: 'Preferences' }).click();
  await expect(page.getByText('Section: prefs')).toBeVisible();
  await expect(shell.getByRole('link', { name: 'More' })).toHaveAttribute('aria-current', 'page');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('form: errors, focus, save, discard', async ({ page }) => {
  const form = page.locator('.chanui-form');
  const email = form.getByLabel('Contact email');
  await email.fill('sam@');
  await expect(form.getByText('Unsaved changes')).toBeVisible();
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(form.getByRole('group', { name: 'Check these fields' })).toBeFocused();
  await form.getByRole('button', { name: 'Enter a complete email address.' }).click();
  await expect(email).toBeFocused();
  await email.fill('sam@example.org');
  await expect(form.getByRole('group', { name: 'Check these fields' })).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page.getByText('Profile saved').first()).toBeVisible();
  await expect(form.getByText('Unsaved changes')).toHaveCount(0);
  await email.fill('x');
  await form.getByRole('button', { name: 'Discard' }).click();
  await expect(email).toHaveValue('sam@example.org');
});

test('confirmation: typed name required, focus returned', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Erase…' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Erase the library?' });
  await expect(dialog.getByRole('button', { name: 'Erase' })).toBeDisabled();
  await page.keyboard.type('library');
  await dialog.getByRole('button', { name: 'Erase' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Last answer: Confirmed')).toBeVisible();
  await expect(opener).toBeFocused();
  await opener.click();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Last answer: Cancelled')).toBeVisible();
});

test('player: seek, queue, repeat, lyrics', async ({ page }) => {
  const player = page.getByRole('region', { name: 'Now playing' });
  await page.getByRole('button', { name: 'Someone always whistles back' }).click();
  await expect(player.getByRole('slider', { name: 'Playback position' })).toHaveValue('33');
  await expect(page.getByRole('button', { name: 'Someone always whistles back' })).toHaveAttribute('aria-current', 'true');
  await player.getByRole('button', { name: 'Repeat: off' }).click();
  await expect(player.getByRole('button', { name: 'Repeat: all' })).toBeVisible();
  await player.getByRole('button', { name: 'Queue' }).click();
  await player.getByRole('button', { name: /Slow Garden/ }).click();
  await expect(player.locator('.bar .title')).toHaveText('Slow Garden');
  await page.keyboard.press('Escape');
  await expect(player.getByRole('dialog')).toHaveCount(0);
  await expect(player.getByRole('button', { name: 'Queue' })).toBeFocused();
});

for (const theme of ['light', 'dark'] as const)
  test(`accent from the cover changes and comes back (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    const play = page.getByRole('region', { name: 'Now playing' }).getByRole('button', { name: 'Play', exact: true });
    const background = () => play.evaluate((el) => getComputedStyle(el).backgroundColor);
    const before = await background();
    const toggle = page.getByRole('switch', { name: 'Accent from the cover' });
    await toggle.click();
    await expect.poll(background).not.toBe(before);
    const [r, , b] = (await background()).match(/\d+/g)!.map(Number);
    expect(b).toBeGreaterThan(r); // the first cover is blue
    await toggle.click();
    await expect.poll(background).toBe(before);
  });

test('lightbox: keys, zoom, close', async ({ page }) => {
  const opener = page.getByRole('button', { name: 'Open Sample picture 2' });
  await opener.click();
  const box = page.locator('.chanui-lightbox');
  await expect(box.getByText('2 of 3')).toBeVisible();
  await box.getByRole('button', { name: 'Next image' }).click();
  await expect(box.getByText('3 of 3')).toBeVisible();
  // The “next” button is now disabled: the arrows must still work.
  await page.keyboard.press('ArrowLeft');
  await expect(box.getByText('2 of 3')).toBeVisible();
  await page.keyboard.press('+');
  await expect(box.locator('img')).toHaveCSS('scale', '1.5');
  await page.keyboard.press('0');
  await box.locator('img').hover();
  await page.mouse.wheel(0, -400);
  await expect(box.locator('img')).not.toHaveCSS('scale', '1');
  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
  await expect(opener).toBeFocused();
});

test.describe('remote control', () => {
  test.beforeEach(async ({ page }) => {
    await page.getByRole('switch', { name: /Navigate this page/ }).click();
  });

  test('arrows cross a row of buttons and a grid', async ({ page }) => {
    await page.getByRole('button', { name: 'Primary' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: 'Secondary' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('region', { name: 'Buttons' }).locator(':focus')).toHaveCount(1);
    const list = page.getByRole('list', { name: 'Tracks' });
    await list.getByRole('link', { name: /^Track 1 / }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(list.getByRole('link', { name: /^Track 2 / })).toBeFocused();
    for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowDown');
    const name = await page.evaluate(() => document.activeElement?.textContent);
    expect(Number(name?.match(/Track (\d+)/)?.[1])).toBeGreaterThan(40);
  });

  test('leaves a slider, a text field and a closed list upwards and downwards', async ({ page }) => {
    for (const el of [page.getByRole('slider', { name: 'Volume' }).first(), page.getByLabel('Service name'), page.getByRole('combobox', { name: 'Environment' })]) {
      await el.focus();
      await page.keyboard.press('ArrowDown');
      await expect(el).not.toBeFocused();
    }
  });

  test('gamepad: direction, A and B', async ({ page }) => {
    await page.evaluate(() => {
      const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
      (window as any).pad = pad;
      navigator.getGamepads = () => [pad] as any;
      window.dispatchEvent(new Event('gamepadconnected'));
    });
    const tap = async (button: number) => {
      await page.evaluate((b) => ((window as any).pad.buttons[b].pressed = true), button);
      await page.waitForTimeout(80);
      await page.evaluate((b) => ((window as any).pad.buttons[b].pressed = false), button);
      await page.waitForTimeout(80);
    };
    await page.getByRole('button', { name: 'Primary' }).focus();
    await tap(15);
    await expect(page.getByRole('button', { name: 'Secondary' })).toBeFocused();
    const opener = page.getByRole('button', { name: 'Delete…' });
    await opener.focus();
    await tap(0);
    const dialog = page.getByRole('dialog', { name: 'Delete this deployment?' });
    await expect(dialog).toBeVisible();
    await tap(1);
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
});
