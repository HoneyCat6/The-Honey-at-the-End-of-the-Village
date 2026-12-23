import { expect, test } from '@playwright/test';
import { watchProblems } from './helpers.ts';

test('opens a new game with no errors and nothing off screen', async ({ page }, testInfo) => {
  const problems = watchProblems(page);
  await page.goto('/');
  await expect(page).toHaveTitle('Madu Hujung Kampung');
  await expect(page.locator('#scene')).toBeVisible();
  await expect(page.locator('#notice')).toBeHidden();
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
