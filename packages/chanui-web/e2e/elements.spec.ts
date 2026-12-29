import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/gallery/');
});

test('hero banner: buttons, loops, no autoplay with reduced motion', async ({ page }) => {
  const hero = page.getByRole('region', { name: 'Featured' });
  await expect(hero.getByRole('button', { name: 'Play the slides' })).toBeVisible();
  await hero.getByRole('button', { name: /^Next/ }).click();
  await expect(hero.getByRole('heading')).toHaveText('Night Ferry');
  await hero.getByRole('button', { name: /^Previous/ }).click();
  await hero.getByRole('button', { name: /^Previous/ }).click();
  await expect(hero.getByRole('heading')).toHaveText('Slow Garden');
});

test('hero banner: moves on its own, waits under the pointer, stops for good', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/gallery/');
  const hero = page.getByRole('region', { name: 'Featured' });
  const title = hero.getByRole('heading').last();
  await expect(title).toHaveText('The Long Way Up');
  await page.clock.runFor(8100);
  await expect(title).toHaveText('Night Ferry');
  await hero.hover();
  await page.clock.runFor(9000);
  await expect(title).toHaveText('Night Ferry');
  await hero.getByRole('button', { name: 'Pause the slides' }).click();
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.clock.runFor(9000);
  await expect(title).toHaveText('Night Ferry');
});

test('track list: play, pause, favourite, missing file', async ({ page }) => {
  const list = page.getByRole('list', { name: 'Songs of the album' });
  await list.getByRole('button', { name: /^Pause: Paper Planes/ }).click();
  await expect(list.getByRole('button', { name: /^Play: Paper Planes/ })).toBeVisible();
  await list.getByRole('button', { name: /^Play: Copper Sky/ }).click();
  await expect(list.locator('[aria-current]')).toContainText('Copper Sky');
  const heart = list.getByRole('button', { name: 'Favourite: Copper Sky' });
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
  await expect(list.getByRole('button', { name: /^Play: Untitled demo/ })).toBeDisabled();
});

test('waveform: a click seeks where it lands, arrows too', async ({ page }) => {
  const wave = page.getByRole('slider', { name: 'Voice message position' });
  await wave.scrollIntoViewIfNeeded();
  const box = (await wave.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect.poll(() => wave.inputValue().then(Number)).toBeCloseTo(21, 0);
  await wave.press('End');
  await expect(wave).toHaveAttribute('aria-valuetext', '0:42 / 0:42');
});

test('request status: a refusal ends the path', async ({ page }) => {
  const steps = page.getByRole('list', { name: 'Request for Night Ferry' });
  await expect(steps.getByRole('listitem')).toHaveCount(4);
  await expect(steps.locator('[aria-current]')).toHaveText('Downloading');
  await page.getByRole('radiogroup', { name: 'Request state' }).getByText('Declined').click();
  await expect(steps.getByRole('listitem')).toHaveCount(2);
  await expect(steps.locator('[aria-current]')).toHaveText('Declined');
});

test('message composer: Enter sends, Shift+Enter breaks the line, files', async ({ page }) => {
  const field = page.getByRole('textbox', { name: 'Message to Mira' });
  const send = page.locator('.chanui-composer').getByRole('button', { name: 'Send' });
  await expect(send).toBeDisabled();
  await field.fill('   ');
  await expect(send).toBeDisabled();
  const height = () => field.evaluate((el) => el.clientHeight);
  await field.fill('');
  const one = await height();
  await field.pressSequentially('Almost');
  await field.press('Shift+Enter');
  await field.pressSequentially('one left');
  expect(await height()).toBeGreaterThan(one);
  await field.press('Enter');
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();
  await expect(page.locator('.chanui-bubble.mine').filter({ hasText: 'one left' })).toBeVisible();
  expect(await height()).toBe(one);
  const file = { name: 'cover.png', mimeType: 'image/png', buffer: Buffer.from('x') };
  await page.locator('.chanui-composer input[type=file]').setInputFiles([file, { ...file, name: 'back.png' }]);
  await page.getByRole('button', { name: 'Remove back.png' }).click();
  await send.click();
  await expect(page.locator('.chanui-bubble.mine').filter({ hasText: 'cover.png' })).toBeVisible();
  await expect(page.locator('.chanui-composer li')).toHaveCount(0);
});

test('split pane: arrows, drag, limits, double click', async ({ page }) => {
  const divider = page.getByRole('separator', { name: 'Width of the list' });
  await divider.scrollIntoViewIfNeeded();
  await divider.press('ArrowRight');
  await expect(divider).toHaveAttribute('aria-valuenow', '40');
  await divider.press('End');
  await expect(divider).toHaveAttribute('aria-valuenow', '70');
  const box = (await divider.boundingBox())!;
  await page.mouse.move(box.x, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x - 200, box.y + 30, { steps: 4 });
  await expect(divider).not.toHaveAttribute('aria-valuenow', '70');
  await page.mouse.move(0, box.y + 30);
  await page.mouse.up();
  await expect(divider).toHaveAttribute('aria-valuenow', '20');
  await page.mouse.move(600, box.y + 30);
  await expect(divider).toHaveAttribute('aria-valuenow', '20');
  await divider.dblclick({ position: { x: 0, y: 30 }, force: true });
  await expect(divider).toHaveAttribute('aria-valuenow', '35');
});

test('alphabet rail: click, slide, arrows skip the empty letters', async ({ page }) => {
  const rail = page.getByRole('group', { name: 'Jump to a letter' });
  const row = (name: string) => page.getByRole('list', { name: 'Artists' }).getByText(name);
  await expect(rail.getByRole('button', { name: 'X' })).toBeDisabled();
  await rail.getByRole('button', { name: 'O' }).click();
  await expect(row('Owen Hart Trio')).toBeInViewport();
  const box = (await rail.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 5);
  await page.mouse.down();
  await expect(row('7 Rivers')).toBeInViewport();
  await page.mouse.move(box.x + 20, box.y + (box.height / 27) * 5.5, { steps: 5 });
  await page.mouse.up();
  await expect(rail.locator('[aria-current]')).toHaveText('E');
  await rail.getByRole('button', { name: 'W' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(rail.getByRole('button', { name: 'Y' })).toBeFocused();
  await expect(rail.locator('[aria-current]')).toHaveText('Y');
});

test('selection bar: appears, selects all, clears', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'Copper Sky' }).check({ force: true });
  const bar = page.getByRole('group', { name: '1 selected' });
  await expect(bar).toBeInViewport();
  await bar.getByRole('button', { name: 'Select all (4)' }).click();
  await expect(page.getByRole('checkbox', { name: 'Night Ferry' })).toBeChecked();
  await page.getByRole('group', { name: '4 selected' }).getByRole('button', { name: 'Clear selection' }).click();
  await expect(page.locator('.chanui-selection .bar')).toHaveCount(0);
});

test('heatmap: pointer and arrows', async ({ page }) => {
  const map = page.getByRole('group', { name: 'Hours listened, by day' });
  await expect(map.locator('.week .cell')).toHaveCount(371);
  await map.press('End');
  const now = page.locator('.chanui-heatmap .now');
  await expect(now).toContainText('27 December 2026');
  await map.press('ArrowLeft');
  await expect(now).toContainText('20 December 2026');
  await map.press('Home');
  await expect(now).toContainText('22 December 2025');
  await map.locator('.week .cell').nth(370).hover();
  await expect(now).toContainText('27 December 2026');
});

test('split button: main action, then the menu from the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Download FLAC' }).click();
  await expect(page.getByText('Downloading FLAC')).toBeVisible();
  const arrow = page.getByRole('button', { name: 'Other formats' });
  await arrow.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'MP3 320' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(arrow).toBeFocused();
  await arrow.click();
  await page.getByRole('menuitem', { name: 'Opus' }).click();
  await expect(page.getByText('Downloading Opus')).toBeVisible();
});

test('code in cells: typing, pasting, wrong code', async ({ page }) => {
  const code = page.getByRole('textbox', { name: 'Pairing code' });
  await code.fill('ab-12 c');
  await expect(code).toHaveValue('AB12C');
  await code.press('Home');
  await code.pressSequentially('9z');
  await expect(code).toHaveValue('AB12C9');
  await expect(page.getByText('Code AB12C9', { exact: true })).toBeVisible();
  await code.press('Control+a');
  await code.press('Backspace');
  await expect(code).toHaveValue('');
  const pin = page.getByLabel('Profile code');
  await pin.pressSequentially('12x99');
  await expect(pin).toHaveValue('1299');
  await expect(pin).toHaveAttribute('aria-invalid', 'true');
});

test('inline edit: Enter saves, Escape cancels, empty is refused', async ({ page }) => {
  const button = page.getByRole('button', { name: /^Edit playlist name/ });
  const field = page.getByRole('textbox', { name: 'playlist name' });
  await button.click();
  await field.fill('Rainy day');
  await field.press('Enter');
  await expect(button).toHaveText('Rainy day');
  await expect(button).toBeFocused();
  await button.click();
  await field.fill('Nope');
  await field.press('Escape');
  await expect(button).toHaveText('Rainy day');
  await button.click();
  await field.fill('  ');
  await field.press('Tab');
  await expect(button).toHaveText('Rainy day');
});

test('marquee: moves only when active and too long', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const text = page.locator('.chanui-marquee');
  await expect(text).toHaveClass(/moving/);
  await page.getByRole('switch', { name: 'Scroll the title' }).uncheck({ force: true });
  await expect(text).not.toHaveClass(/moving/);
});

test('month calendar: events, arrows, months', async ({ page }) => {
  const calendar = page.getByRole('region', { name: 'Releases' });
  const agenda = calendar.locator('.agenda');
  await expect(agenda.getByRole('listitem')).toHaveCount(4);
  await expect(calendar.locator('.chosen .rest')).toHaveText('+2');
  const chosen = calendar.locator('.day[tabindex="0"]');
  await expect(chosen).toHaveAccessibleName('Friday, 18 December 2026, Events: 4');
  await chosen.press('ArrowDown');
  await expect(chosen).toBeFocused();
  await expect(agenda).toContainText('Harbour Lights');
  await chosen.press('ArrowDown');
  await expect(calendar.locator('.month')).toHaveText('January 2027');
  await expect(agenda).toContainText('Nothing on this day');
  await calendar.getByRole('button', { name: 'Today' }).click();
  await expect(calendar.locator('.month')).toHaveText('December 2026');
  await calendar.locator('.event', { hasText: 'Night Ferry' }).first().click();
  await expect(page.getByText('Opening Night Ferry')).toBeVisible();
  await calendar.getByRole('gridcell').getByRole('button', { name: /^Friday, 4 / }).click({ position: { x: 5, y: 5 } });
  await agenda.getByRole('button', { name: /Night Ferry/ }).press('Enter');
  await expect(page.getByText('Opening Night Ferry')).toHaveCount(2);
});

test('rule builder: condition, inserted fields, other action', async ({ page }) => {
  const builder = page.getByRole('group', { name: 'New automation' });
  const save = page.getByRole('button', { name: 'Save the automation' });
  const pick = async (label: string, option: string) => {
    await builder.getByRole('combobox', { name: label }).click();
    await page.getByRole('option', { name: option }).click();
  };
  await builder.getByRole('button', { name: 'Add a condition' }).click();
  await pick('Field', 'Genre');
  await builder.getByLabel('Is equal to').fill('Drama');
  await save.click();
  // The browser refuses the empty “Room”.
  await expect(page.getByText('Automation saved')).toHaveCount(0);
  await builder.getByRole('textbox', { name: 'Room' }).fill('films');
  const message = builder.getByRole('textbox', { name: 'Message' });
  await message.fill('New: !');
  await message.press('ArrowLeft');
  await builder.getByRole('button', { name: 'Title' }).click();
  await expect(message).toHaveValue('New: {Title}!');
  await expect(message).toBeFocused();
  await page.keyboard.type(' ({Year})');
  await expect(message).toHaveValue('New: {Title} ({Year})!');
  await save.click();
  await expect(page.getByText('Automation saved')).toBeVisible();
  await pick('Do this', 'Mute a room');
  await expect(builder.getByRole('textbox', { name: 'Room' })).toHaveValue('');
  await expect(builder.getByLabel('Minutes (optional)')).not.toHaveAttribute('required');
  // Another event: the condition does not hold any more, and this one has no field.
  await pick('This happens', 'A scan ends');
  await expect(builder.getByText('If', { exact: true })).toHaveCount(0);
  await expect(builder.getByRole('button', { name: 'Title' })).toHaveCount(0);
});

test('navigation: right, top, compact, floating', async ({ page }) => {
  const bar = page.locator('.shell .chanui-sidebar');
  const column = page.locator('.shell .column');
  const toggle = page.getByRole('button', { name: 'Collapse menu' });
  const place = page.getByRole('radiogroup', { name: 'Place of the navigation' });
  const boxes = async () => [(await bar.boundingBox())!, (await column.boundingBox())!];
  await place.getByText('Right').click();
  let [a, b] = await boxes();
  expect(Math.round(a.x)).toBe(Math.round(b.x + b.width));
  await toggle.click();
  [a, b] = await boxes();
  expect(Math.round(a.width)).toBe(76);
  expect(Math.round(a.x)).toBe(Math.round(b.x + b.width));
  await bar.getByRole('button', { name: 'Photos' }).focus();
  await page.keyboard.press('Tab');
  // The tooltip opens towards the page.
  const tip = (await bar.locator('.bubble').boundingBox())!;
  expect(tip.x + tip.width).toBeLessThan(a.x + 14);
  await page.getByText('Names under the icons').click();
  await expect(page.getByRole('button', { name: 'Expand menu' })).toHaveCount(0);
  await expect(bar.getByText('Music')).toBeVisible();
  await place.getByText('Top').click();
  [a, b] = await boxes();
  expect(Math.round(b.y)).toBe(Math.round(a.y + a.height));
  await bar.getByRole('button', { name: 'Music' }).click();
  await expect(bar.locator('[aria-current]')).toHaveText('Music');
  await page.getByText('Floating', { exact: true }).click();
  [a, b] = await boxes();
  expect(Math.round(a.x - b.x)).toBe(12);
});

test('fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
