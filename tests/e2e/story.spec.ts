import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import type { GameState } from '../../src/sim/state.ts';
import { openWith, saveNow, stored, watchProblems } from './helpers.ts';

/** Walks with the joystick on a phone, or the keyboard on a desktop, in straight lines along x or z. */
async function walk(page: Page, isPhone: boolean, axis: 'x' | 'z', to: number): Promise<void> {
  const client = isPhone ? await page.context().newCDPSession(page) : undefined;
  const finger = (type: string, x: number, y: number) =>
    client!.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  for (let tries = 0; tries < 6; tries++) {
    const left = to - (await saveNow(page)).player[axis];
    if (Math.abs(left) < 0.35) return;
    const ms = Math.max(40, (Math.abs(left) / 4) * 1000 - 30);
    if (client) {
      const [dx, dy] = axis === 'x' ? [Math.sign(left) * 70, 0] : [0, Math.sign(left) * 70];
      await finger('touchStart', 90, 480);
      await finger('touchMove', 90 + dx / 2, 480 + dy / 2);
      await finger('touchMove', 90 + dx, 480 + dy);
      await page.waitForTimeout(ms);
      await finger('touchEnd', 0, 0);
    } else {
      const key = axis === 'x' ? (left > 0 ? 'KeyD' : 'KeyA') : left > 0 ? 'KeyS' : 'KeyW';
      await page.keyboard.down(key);
      await page.waitForTimeout(ms);
      await page.keyboard.up(key);
    }
  }
  throw new Error(`never arrived at ${axis} = ${to}`);
}

/** Presses the big button once it offers this. */
async function act(page: Page, label: string): Promise<void> {
  await expect(page.locator('#act')).toHaveText(label);
  await page.locator('#act').click();
}

/** Reads a conversation to its end. */
async function read(page: Page): Promise<string> {
  let words = '';
  await expect(page.locator('.next')).toBeVisible();
  while (await page.locator('.next').isVisible()) {
    words += await page.locator('.words').innerText();
    await page.locator('.next').click();
  }
  return words;
}

async function sleep(page: Page, isPhone: boolean): Promise<void> {
  await walk(page, isPhone, 'z', -5.4);
  await walk(page, isPhone, 'x', 0);
  await walk(page, isPhone, 'z', -7.4);
  await act(page, 'Tidur');
  await page.getByRole('dialog').getByRole('button', { name: 'Tidur' }).click();
}

const story = (chapter: number, step: number, change: (state: GameState) => void = () => {}) => (state: GameState) => {
  Object.assign(state.story, { chapter, step });
  state.player.name = 'Ain';
  change(state);
};

test('F10, F13: the whole Prologue, from a new game', async ({ page, hasTouch }, testInfo) => {
  test.setTimeout(90_000);
  const problems = watchProblems(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Permainan baru' }).click();
  await page.locator('#name').fill('Ain');
  await page.getByRole('button', { name: 'Tudung' }).click();
  await page.locator('#start').click();
  const go = (axis: 'x' | 'z', to: number) => walk(page, hasTouch, axis, to);

  await go('z', -6.4);
  await go('x', -2);
  await act(page, 'Cakap');
  await page.screenshot({ path: testInfo.outputPath('talk.png') });
  expect(await read(page)).toContain('Ayam tu pun dah lari');

  await expect(page.locator('#task')).toContainText('(0/5)');
  await go('z', -4);
  await go('x', -4.2);
  await act(page, 'Bersihkan');
  await go('x', -3);
  await go('z', 2);
  await go('x', -4.2);
  await act(page, 'Bersihkan');
  await go('x', 1);
  await go('z', 3.2);
  await act(page, 'Bersihkan');
  await go('z', 1);
  await go('x', 4.2);
  await act(page, 'Bersihkan');
  await go('z', -3.1);
  await act(page, 'Bersihkan');
  await read(page);

  await go('z', -5.2);
  await go('x', 0);
  await go('z', -4.2);
  await act(page, 'Lihat sarang');
  await page.getByRole('button', { name: 'Tuai madu' }).click();
  await page.getByRole('button', { name: 'Langkau' }).click();
  await read(page);

  await go('z', -4.8);
  await go('x', 5);
  await go('z', -5.8);
  await act(page, 'Buka peti');
  await page.getByRole('button', { name: 'Masuk semua' }).click();
  await page.getByRole('button', { name: 'Tutup' }).click();
  await sleep(page, hasTouch);
  await read(page);
  await go('z', -6.4);
  await go('x', -2);
  await act(page, 'Cakap');
  await read(page);

  await expect(page.locator('#task')).toContainText('Bab 1');
  expect((await saveNow(page)).story).toMatchObject({ chapter: 1, step: 0, photos: ['nekjah'] });
  expect(problems).toEqual([]);
});

test('F10, F13: Chapter 1, from Kak Yam to Nek Jah', async ({ page, hasTouch }, testInfo) => {
  test.setTimeout(90_000);
  await openWith(page, story(1, 0, (state) => {
    Object.assign(state.player, { x: 20, z: -2.4 });
    state.money = 130;
    state.hives[0]!.strength = 4.5;
    state.hives.push({ ...structuredClone(state.hives[0]!), id: 2, x: 3, strength: 1 });
  }));
  const go = (axis: 'x' | 'z', to: number) => walk(page, hasTouch, axis, to);
  await go('x', 23);
  await act(page, 'Cakap');
  expect(await read(page)).toContain('Ain!');

  // Back to the yard, to split the colony.
  await go('z', 0);
  await go('x', 7);
  await page.locator('[data-tool=hive]').click();
  await act(page, 'Letak sarang');
  await read(page);
  await page.locator('[data-tool=hand]').click();
  await go('z', 0);
  await go('x', 20);
  await go('z', -3.8);
  await act(page, 'Baca papan');
  await page.screenshot({ path: testInfo.outputPath('sign.png') });
  await page.getByRole('button', { name: 'Bayar RM80' }).click();
  await page.getByRole('button', { name: 'Tutup' }).click();
  await go('z', 0);
  await go('x', 2);
  await go('z', -1);
  await go('z', -5);
  await sleep(page, hasTouch);
  await read(page);
  expect((await saveNow(page)).buildings).toEqual(['hall']);

  await go('z', -5);
  await go('x', 3.8);
  await go('z', 0);
  await go('x', 29);
  await go('z', -3.6);
  await act(page, 'Cakap');
  await read(page);
  await go('z', 0);
  await go('x', -2);
  await go('z', -6);
  await act(page, 'Cakap');
  expect(await read(page)).toContain('Dia adik Nek');
  await expect(page.locator('#task')).toContainText('Bab 2');
});

test('F18: the fake honey case allows wrong answers and can be solved', async ({ page }, testInfo) => {
  await openWith(page, story(3, 2, (state) => {
    state.buildings = ['hall', 'workshop'];
    state.story.flags = ['clue1', 'clue2', 'clue3', 'clue4'];
    Object.assign(state.player, { x: 21, z: -2.8 });
  }));
  await act(page, 'Cakap');
  await page.getByRole('button', { name: 'Selesaikan kes' }).click();
  await page.getByRole('button', { name: 'Madu dari kampung lain' }).click();
  await expect(page.locator('.words')).toContainText('karung gula');
  await page.screenshot({ path: testInfo.outputPath('case.png') });
  for (const answer of ['Air gula', 'Ravi, sebab', 'Zul', 'Label kita sendiri']) await page.getByRole('button', { name: answer }).click();
  expect(await read(page)).toContain('Semuanya kena');
  expect((await stored(page)).story).toMatchObject({ chapter: 3, step: 3 });
});

for (const [ending, choice] of [['factory', 'Terima tawaran kilang'], ['coop', 'Tubuhkan koperasi']] as const) {
  test(`F20: the finale and the ${ending} ending, then free play`, async ({ page }, testInfo) => {
    await openWith(page, story(5, 6, (state) => {
      state.buildings = ['hall', 'workshop', 'bridge', 'school', 'boardwalk'];
      state.story.offerings = 5;
      state.clock.minute = 1150;
      Object.assign(state.player, { x: -38, z: -3 });
    }));
    await act(page, 'Padam lampu');
    await expect(page.locator('.next')).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: testInfo.outputPath('finale.png') });
    expect(await read(page)).toContain('Lebah liar pulang');
    await page.screenshot({ path: testInfo.outputPath('choice.png') });
    await page.getByRole('button', { name: choice }).click();
    expect(await read(page)).toContain('TAMAT');
    await expect(page.locator('#task')).toContainText('Main bebas');
    await expect(page.locator('#day')).toContainText('Hari 2');
    expect((await saveNow(page)).story).toMatchObject({ chapter: 6, ending });
  });
}

test('orders, gifts, meals and the workshop work', async ({ page }, testInfo) => {
  await openWith(page, story(2, 3, (state) => {
    state.buildings = ['hall', 'workshop'];
    state.money = 200;
    state.player.energy = 30;
    Object.assign(state.player, { x: 25, z: -3.6 });
    state.bottles = [{ type: 'belimbing', grade: 'A', count: 3 }];
    state.orders = [{ id: 1, who: 'nekjah', type: 'belimbing', grade: 'B', count: 2, days: 2, parcel: false }];
  }));
  await act(page, 'Baca papan');
  await page.screenshot({ path: testInfo.outputPath('orders.png') });
  await page.getByRole('button', { name: 'Hantar' }).click();
  await expect(page.locator('.news')).toContainText('RM80.50'); // 2 x 28 x 1.15 x 1.25
  await page.getByRole('button', { name: 'Tutup' }).click();

  await walk(page, false, 'x', 29);
  await act(page, 'Cakap');
  await page.getByRole('button', { name: /^Makan/ }).click();
  await expect(page.locator('.news')).toContainText('Kenyang');
  await page.getByRole('button', { name: 'Beri sebotol madu' }).click();
  await page.getByRole('listitem').getByRole('button').click();
  await expect(page.locator('.words')).toContainText('kegemaran');
  await page.getByRole('button', { name: 'Jumpa lagi' }).click();
  await walk(page, false, 'x', 37);
  await act(page, 'Cakap');
  await read(page); // his photo
  await act(page, 'Cakap');
  await page.getByRole('button', { name: 'Lihat barang bengkel' }).click();
  await page.screenshot({ path: testInfo.outputPath('workshop.png') });
  await page.getByRole('listitem').filter({ hasText: 'Cerek' }).getByRole('button').click();
  await page.keyboard.press('Escape');
  const save = await saveNow(page);
  expect(save).toMatchObject({ can: 1, bottles: [], player: { energy: 70 } });
  expect(save.money).toBeCloseTo(200 + 80.5 - 6 - 60);
  expect(save.friends.kakyam.points).toBe(6);
});
