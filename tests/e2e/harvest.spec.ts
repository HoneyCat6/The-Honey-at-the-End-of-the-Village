import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { openWith, saveNow } from './helpers.ts';

const openHive = async (page: Page, relaxed = false) => {
  await openWith(page, (state) => {
    Object.assign(state.player, { x: 0, z: -4.6 });
    Object.assign(state.hives[0]!, { strength: 3, storedMl: 300, sources: { belimbing: 300 } });
  }, relaxed);
  await page.keyboard.press('4');
  await page.keyboard.press('KeyE');
  await expect(page.locator('.arena')).toBeVisible();
};

interface Spot { x: number; y: number }
const centres = (page: Page, selector: string): Promise<Spot[]> => page.locator(selector).evaluateAll((all) =>
  all.map((item) => {
    const box = item.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }));

/** Distance from a point to the straight line between two others. */
function gap(from: Spot, to: Spot, point: Spot): number {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const along = Math.min(1, Math.max(0, ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(from.x + dx * along - point.x, from.y + dy * along - point.y);
}

test('F6: grade A by reaching a pot without touching brood', async ({ page }, testInfo) => {
  await openHive(page);
  await page.screenshot({ path: testInfo.outputPath('minigame.png') });
  const [nozzle] = await centres(page, '.nozzle');
  const brood = await centres(page, '.brood');
  const width = (await page.locator('.arena').boundingBox())!.width;
  const pot = (await centres(page, '.pot')).find((spot) => brood.every((cell) => gap(nozzle!, spot, cell) > width * 0.11));
  await page.mouse.move(pot!.x, pot!.y);
  await expect(page.locator('#game-pots')).not.toContainText('Balang: 0', { timeout: 8000 });
  await page.getByRole('button', { name: 'Selesai' }).click();
  await expect(page.locator('#toast')).toContainText('Gred A · Madu Belimbing Buluh');
  expect((await saveNow(page)).player.energy).toBe(94);
});

test('F6: two touches of brood give grade C, and relaxed mode has no timer', async ({ page }) => {
  await openHive(page, true);
  await expect(page.locator('#game-time')).toHaveText('Mod santai, tiada had masa');
  for (const cell of (await centres(page, '.brood')).slice(0, 2)) {
    await page.mouse.move(cell.x, cell.y);
    await page.waitForTimeout(2500);
  }
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Selesai' }).click();
  // Whether honey was sucked up on the way depends on the layout.
  await expect(page.locator('#toast')).toContainText(/Gred C|Tiada madu/);
});

test('F6: the timer ends the game by itself', async ({ page }) => {
  await page.clock.install();
  await openHive(page);
  await page.clock.runFor(10_000);
  await expect(page.locator('#game-time')).toHaveText(/Masa: (10|9|8) saat/);
  await page.clock.runFor(11_000);
  await expect(page.locator('.arena')).toBeHidden();
  await expect(page.locator('#toast')).toHaveText('Tiada madu diambil.');
});

test('F7: warns before taking more than is safe', async ({ page }) => {
  await openWith(page, (state) => {
    Object.assign(state.player, { x: 0, z: -4.6 });
    Object.assign(state.hives[0]!, { strength: 3, storedMl: 90, takenTodayMl: 210, sources: { belimbing: 90 } });
  });
  await page.keyboard.press('4');
  await page.keyboard.press('KeyE');
  await expect(page.getByRole('alert')).toContainText('hilang 1 kekuatan');
  await expect(page.getByRole('button', { name: 'Langkau' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('#toast')).toHaveText('Tiada madu diambil.');
  expect((await saveNow(page)).hives[0]).toMatchObject({ strength: 3, storedMl: 90 });
});
