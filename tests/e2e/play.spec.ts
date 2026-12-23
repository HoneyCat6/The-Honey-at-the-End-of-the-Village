import { expect, test } from '@playwright/test';
import { hold, openWith, saveNow, stored, watchProblems } from './helpers.ts';

test('F1: walks with the keyboard and stops at the house', async ({ page }) => {
  await openWith(page, (state) => Object.assign(state.player, { x: 2, z: -5 }));
  await hold(page, 'KeyW', 1500);
  const wall = await saveNow(page);
  expect(wall.player.z).toBeGreaterThan(-7.66);
  expect(wall.player.z).toBeLessThan(-7.3);
  await hold(page, 'ArrowDown', 1000);
  expect((await saveNow(page)).player.z).toBeGreaterThan(wall.player.z + 2);
});

test('F2: the clock runs at 1.5 game minutes a second', async ({ page }) => {
  await openWith(page, (state) => { state.clock.minute = 368; });
  // Timed inside the page: 20 game minutes should take 13.33 real seconds.
  const seconds = await page.evaluate(() => new Promise<number>((resolve) => {
    let start = 0;
    const label = document.querySelector('#day')!;
    new MutationObserver(() => {
      if (label.textContent!.includes('6:10')) start = performance.now();
      if (label.textContent!.includes('6:30')) resolve((performance.now() - start) / 1000);
    }).observe(label, { childList: true, characterData: true, subtree: true });
  }));
  // 5 seconds in 12 minutes is 0.7%. The label itself is up to 0.1 s late at each end.
  expect(Math.abs(seconds - 40 / 3)).toBeLessThan(0.007 * 13.33 + 0.12);
});

test('F2: time stops in panels', async ({ page }) => {
  await openWith(page);
  await page.keyboard.press('Escape');
  const paused = (await stored(page)).clock.minute;
  await page.waitForTimeout(3000);
  await page.keyboard.press('Escape');
  expect((await saveNow(page)).clock.minute - paused).toBeLessThan(1.5);
});

test('F2: sleeping starts the next day at 6:00', async ({ page }) => {
  await openWith(page, (state) => { state.clock.minute = 900; });
  await hold(page, 'KeyW', 200);
  await expect(page.locator('#act')).toHaveText('Tidur');
  await page.keyboard.press('KeyE');
  await page.getByRole('dialog').getByRole('button', { name: 'Tidur' }).click();
  await expect(page.locator('#day')).toHaveText('Hari 2 · 6:00 pagi');
});

test('F2: falls asleep at midnight and wakes with 70% energy', async ({ page }) => {
  await openWith(page, (state) => { state.clock.minute = 1437; });
  await expect(page.locator('#day')).toContainText('Hari 2');
  await expect(page.locator('#energy-text')).toHaveText('Tenaga 70');
  await expect(page.locator('#toast')).toContainText('tertidur');
});

test('F5: the preview of a new hive matches the next morning', async ({ page }, testInfo) => {
  await openWith(page, (state) => {
    state.hives[0]!.strength = 3.5;
    state.plants.forEach((plant) => { plant.watered = true; });
    Object.assign(state.player, { x: 3, z: -2 });
  });
  await page.keyboard.press('5');
  const preview = page.locator('#preview');
  await expect(preview).toContainText('Nektar dalam jarak: 8');
  await page.screenshot({ path: testInfo.outputPath('preview.png') });
  const [, ml, type] = /Esok: (\d+) ml, (.+)/.exec(await preview.innerText())!;

  await page.keyboard.press('Space');
  await expect(page.locator('#money')).toHaveText('RM10');
  const placed = await saveNow(page);
  expect(placed.hives[1]).toMatchObject({ x: 3, z: -1, strength: 1 });

  await page.keyboard.press('1');
  // Go to bed: the door is north, past the first hive.
  await hold(page, 'KeyW', 2600);
  await hold(page, 'KeyA', 900);
  await hold(page, 'KeyW', 150);
  await page.keyboard.press('KeyE');
  await page.getByRole('dialog').getByRole('button', { name: 'Tidur' }).click();
  await expect(page.locator('#day')).toContainText('Hari 2');
  const morning = await saveNow(page);
  expect(Math.round(morning.hives[1]!.storedMl)).toBe(Number(ml));
  expect(type).toBe('Madu Belimbing Buluh');
});

test('plants and waters', async ({ page }) => {
  await openWith(page, (state) => Object.assign(state.player, { x: 4, z: 2 }));
  await page.keyboard.press('2');
  await page.keyboard.press('KeyE');
  await expect(page.locator('#money')).toHaveText('RM42');
  await page.keyboard.press('KeyE');
  await expect(page.locator('#toast')).toHaveText('Tempat ini tak boleh guna.');
  await page.locator('[data-tool=water]').click();
  await page.locator('#act').click();
  await expect(page.locator('#energy-text')).toHaveText('Tenaga 92');
  expect((await saveNow(page)).plants.at(-1)).toMatchObject({ kind: 'airMata', x: 4, z: 3, watered: true });
});

test('sells the first bottle: harvest, box, sleep', async ({ page }, testInfo) => {
  const problems = watchProblems(page);
  await openWith(page, (state) => Object.assign(state.player, { x: 0, z: -4.6 }));
  await page.keyboard.press('KeyE');
  await expect(page.locator('#toast')).toBeEmpty(); // facing south with the hand: opens the hive
  await expect(page.getByRole('dialog')).toContainText('Kekuatan koloni: 2 daripada 5');
  await page.screenshot({ path: testInfo.outputPath('hive.png') });
  await page.getByRole('button', { name: 'Tuai madu' }).click();
  await page.getByRole('button', { name: 'Langkau' }).click();
  await expect(page.locator('#toast')).toHaveText('Gred B · Madu Campur · 105 ml');

  await hold(page, 'KeyD', 1250);
  await hold(page, 'KeyW', 1100);
  await expect(page.locator('#act')).toHaveText('Buka peti');
  await page.keyboard.press('KeyE');
  await page.getByRole('button', { name: 'Masuk semua' }).click();
  await expect(page.locator('#box-inside')).toContainText('1 botol');
  await page.screenshot({ path: testInfo.outputPath('box.png') });
  await page.getByRole('button', { name: 'Tutup' }).click();
  const save = await saveNow(page);
  expect(save.box).toEqual([{ type: 'campur', grade: 'B', count: 1 }]);
  expect(save.leftovers[0]!.ml).toBeCloseTo(5);
  expect(problems).toEqual([]);
});
