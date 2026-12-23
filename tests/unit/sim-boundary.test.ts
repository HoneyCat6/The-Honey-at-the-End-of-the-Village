import { ESLint } from 'eslint';
import { expect, it } from 'vitest';

/** Lints a line of code as if it were a file in src/sim, and returns the rules it breaks. */
async function brokenRules(code: string): Promise<(string | null)[]> {
  const [result] = await new ESLint().lintText(code, { filePath: 'src/sim/example.ts' });
  return result?.messages.map((message) => message.ruleId) ?? [];
}

it.each([
  ["import { Scene } from 'three';\nexport const a = Scene;", 'no-restricted-imports'],
  ["import { a } from '../render/scene.ts';\nexport const b = a;", 'no-restricted-imports'],
  ['export const now = Date.now();', 'no-restricted-globals'],
  ['export const body = document.body;', 'no-restricted-globals'],
  ['export const roll = Math.random();', 'no-restricted-properties'],
])('src/sim rejects: %s', async (code, rule) => {
  expect(await brokenRules(code)).toContain(rule);
});

it('src/sim accepts plain rules', async () => {
  expect(await brokenRules('export const double = (n: number) => n * 2;')).toEqual([]);
});
