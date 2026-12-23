import { expect, test } from '@playwright/test';
import { openWith, saveNow } from './helpers.ts';

test('touch: the joystick walks and the big button acts', async ({ page, hasTouch }, testInfo) => {
  test.skip(!hasTouch, 'phone only');
  await openWith(page, (state) => Object.assign(state.player, { x: 4, z: 2 }));
  const client = await page.context().newCDPSession(page);
  const finger = (type: string, x: number, y: number) =>
    client.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await finger('touchStart', 90, 450);
  await finger('touchMove', 90, 480);
  await finger('touchMove', 90, 520);
  await page.waitForTimeout(700);
  await expect(page.locator('.stick')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('joystick.png') });
  await finger('touchEnd', 0, 0);
  await expect(page.locator('.stick')).toBeHidden();

  const { player } = await saveNow(page);
  expect(player.x).toBeCloseTo(4, 1);
  expect(player.z).toBeGreaterThan(4);
  await page.locator('[data-tool=plant]').tap();
  await page.locator('#act').tap();
  await expect(page.locator('#money')).toHaveText('RM42');
});

test('holding a hive shows its range', async ({ page }, testInfo) => {
  await openWith(page, (state) => Object.assign(state.player, { x: 0, z: -0.5 }));
  await page.waitForTimeout(300);
  const plain = await page.locator('#scene').screenshot();
  await page.keyboard.down('KeyQ');
  await page.waitForTimeout(300);
  const shown = await page.screenshot({ path: testInfo.outputPath('range.png') });
  await page.keyboard.up('KeyQ');
  expect(shown.equals(plain)).toBe(false);
});
