import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { hold, openWith, saveNow, stored } from './helpers.ts';

test('F11: closing the tab saves, and reopening continues from there', async ({ page }) => {
  await openWith(page, (state) => Object.assign(state.player, { x: 4, z: 2 }));
  await page.keyboard.press('2');
  await page.keyboard.press('KeyE');
  await hold(page, 'KeyS', 600);
  await page.reload();
  await expect(page.locator('#money')).toHaveText('RM42');
  const save = await stored(page);
  expect(save.plants).toHaveLength(4);
  expect(save.player.z).toBeGreaterThan(3);
});

test('F11: saves every 60 seconds, even if the browser crashes later', async ({ page }) => {
  await page.clock.install();
  await openWith(page);
  await page.keyboard.press('2');
  await page.keyboard.press('KeyD');
  await page.clock.runFor(300);
  await page.keyboard.press('KeyE');
  await page.clock.runFor(300);
  await expect(page.locator('#money')).toHaveText('RM42');
  expect((await stored(page)).money).toBe(50); // not saved yet
  await page.clock.fastForward(60_000);
  expect((await stored(page)).money).toBe(42);
});

test('F12: refuses bad files and leaves the current save alone', async ({ page }, testInfo) => {
  await openWith(page, (state) => { state.money = 123; });
  await page.locator('#menu').click();
  const before = await page.evaluate(() => localStorage.getItem('madu.save.1'));
  const good = JSON.parse(before!);
  const files = {
    'cut.json': before!.slice(0, 200),
    'changed.json': JSON.stringify({ ...good, money: -5 }),
    'script.json': JSON.stringify({ ...good, name: '<img src=x onerror=alert(1)>' }),
    'large.json': before! + ' '.repeat(200 * 1024),
    'photo.json': '\u0000\u0001PNG',
  };
  for (const [name, content] of Object.entries(files)) {
    await page.locator('#file').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(content) });
    await expect(page.locator('#file-problem'), name).toContainText('Simpanan awak tak berubah');
    expect(await page.evaluate(() => localStorage.getItem('madu.save.1')), name).toBe(before);
    await page.locator('#file-problem').evaluate((line) => { line.textContent = ''; });
  }
  await page.screenshot({ path: testInfo.outputPath('menu.png') });
});

test('exports a file that can be opened again, after asking', async ({ page }) => {
  await openWith(page, (state) => { state.money = 77; });
  await page.locator('#menu').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Simpan ke fail' }).click()]);
  const file = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(file.money).toBe(77);

  const buffer = Buffer.from(JSON.stringify({ ...file, money: 500 }));
  await page.locator('#file').setInputFiles({ name: 'save.json', mimeType: 'application/json', buffer });
  await expect(page.getByRole('dialog')).toContainText('RM500');
  expect((await stored(page)).money).toBe(77); // still only a question
  await page.getByRole('button', { name: 'Ganti' }).click();
  await expect(page.locator('#money')).toHaveText('RM500');
});

test('keeps separate slots', async ({ page }) => {
  await openWith(page, (state) => { state.money = 77; });
  await page.locator('#menu').click();
  await page.getByRole('listitem').nth(1).getByRole('button', { name: 'Mula baru' }).click();
  await expect(page.locator('#money')).toHaveText('RM50');
  await page.locator('#menu').click();
  await page.getByRole('listitem').nth(0).getByRole('button', { name: 'Main' }).click();
  await expect(page.locator('#money')).toHaveText('RM77');
  expect((await saveNow(page)).money).toBe(77);
});
