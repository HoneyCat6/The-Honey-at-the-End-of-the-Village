import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import type { Save } from '../../src/save/schema.ts';
import type { GameState } from '../../src/sim/state.ts';
import { newGame } from '../../src/sim/state.ts';

/** Collects page errors, so a test can check that there were none. */
export function watchProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  return problems;
}

/** Past the title screen, into the saved game. */
export const resume = (page: Page): Promise<void> => page.getByRole('button', { name: /^Sambung/ }).click();

/** The page with the save slots and files. */
export async function openSaves(page: Page): Promise<void> {
  await page.locator('#menu').click();
  await page.locator('[data-page=saves]').click();
}

/** Picks a save file, as a player would. */
export async function chooseFile(page: Page, name: string, content: string): Promise<void> {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Buka fail simpanan' }).click()]);
  await chooser.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(content) });
}

/** Opens the game with this save in slot 1. A later reload keeps what the game saved itself. */
export async function openWith(page: Page, change: (state: GameState) => void = () => {}, relaxed = false): Promise<void> {
  const state = newGame(7);
  change(state);
  const save: Save = { version: 2, ...state };
  await page.addInitScript(({ json, choices }) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', 'yes');
    localStorage.setItem('madu.save.1', json);
    localStorage.setItem('madu.settings', choices);
  }, { json: JSON.stringify(save), choices: JSON.stringify({ relaxed }) });
  await page.goto('/');
  await resume(page);
  await expect(page.locator('#day')).toContainText(`Hari ${state.clock.day}`);
}

export const stored = (page: Page, slot = 1): Promise<Save> =>
  page.evaluate((n) => JSON.parse(localStorage.getItem(`madu.save.${n}`)!), slot);

/** Opening the menu saves, so this reads the game as it is right now. */
export async function saveNow(page: Page): Promise<Save> {
  await page.waitForTimeout(150); // the player takes a moment to stop
  await page.locator('#menu').click();
  const save = await stored(page);
  await page.getByRole('button', { name: 'Sambung main' }).click();
  return save;
}

export async function hold(page: Page, key: string, ms: number): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}
