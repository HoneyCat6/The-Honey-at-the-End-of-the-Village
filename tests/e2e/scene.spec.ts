import { expect, test } from '@playwright/test';

test('shows the empty yard with no errors', async ({ page }, testInfo) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });

  await page.goto('/');
  await expect(page).toHaveTitle('Madu Hujung Kampung');
  await expect(page.locator('#scene')).toBeVisible();
  await expect(page.locator('#notice')).toBeHidden();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);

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
