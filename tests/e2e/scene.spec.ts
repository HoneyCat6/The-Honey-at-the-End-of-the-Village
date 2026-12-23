import { expect, test } from '@playwright/test';
import { openWith, resume, watchProblems } from './helpers.ts';

test('opens a new game with no errors and nothing off screen', async ({ page }, testInfo) => {
  const problems = watchProblems(page);
  await page.goto('/');
  await expect(page).toHaveTitle('Madu Hujung Kampung');
  await expect(page.locator('#scene')).toBeVisible();
  await expect(page.locator('#notice')).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath('title.png') });
  await page.getByRole('button', { name: 'Permainan baru' }).click();
  await page.screenshot({ path: testInfo.outputPath('name.png') });
  await page.locator('#name').fill('Shelly');
  await page.locator('#start').click();
  await expect(page.locator('#day')).toContainText('Hari 1');
  await expect(page.locator('#money')).toHaveText('RM50');
  await expect(page.locator('.debug')).toHaveCount(0); // development builds only

  const { width, height } = page.viewportSize()!;
  for (const button of await page.locator('#ui > * button:visible, #act').all()) {
    const box = (await button.boundingBox())!;
    expect(Math.min(box.width, box.height), await button.innerText()).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
  }
  await page.screenshot({ path: testInfo.outputPath('scene.png') });
  expect(problems).toEqual([]);
});

test('explains the problem when WebGL is missing', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(page.locator('#notice')).toContainText('3D');
  await expect(page.locator('#scene')).toBeHidden();
});

test('F13: the whole interface changes language, and remembers it', async ({ page }, testInfo) => {
  await openWith(page);
  await page.locator('#menu').click();
  await page.locator('[data-page=settings]').click();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('dialog')).toContainText('Back to the game');
  await page.screenshot({ path: testInfo.outputPath('menu.png') });
  await page.locator('[data-page=settings]').click();
  await page.getByRole('button', { name: 'Largest' }).click();
  await page.screenshot({ path: testInfo.outputPath('settings.png') });
  await page.keyboard.press('Escape');
  await expect(page.locator('#day')).toContainText('Day 1');
  await expect(page.locator('#act')).toHaveText('Use');
  await page.reload();
  await expect(page.getByRole('button', { name: /^Continue/ })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('F14: starts again with the network off', async ({ page, context }) => {
  await openWith(page, (state) => { state.money = 61; });
  await page.evaluate(() => navigator.serviceWorker.ready);
  // The first visit fills the copy; wait until every file is in it.
  await expect.poll(() => page.evaluate(async () => {
    const names = await caches.keys();
    const files = await Promise.all(names.map(async (name) => (await (await caches.open(name)).keys()).length));
    return files.reduce((a, b) => a + b, 0);
  })).toBeGreaterThan(5);
  await context.setOffline(true);
  await page.reload();
  await resume(page);
  await expect(page.locator('#money')).toHaveText('RM61');
});
