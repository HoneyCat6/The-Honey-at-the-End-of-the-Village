import { describe, expect, it } from 'vitest';
import { minigameRules } from '../../../src/data/rules.ts';
import { harvest } from '../../../src/sim/honey.ts';
import type { Minigame } from '../../../src/sim/minigame.ts';
import { emptyPots, gradeOf, isTimeUp, openHive, potMl, safePots, stepMinigame, touchDistance } from '../../../src/sim/minigame.ts';
import { newGame } from '../../../src/sim/state.ts';
import { addHive, emptyGame } from './helpers.ts';

interface Point { x: number; y: number }
const step = 1 / 30;
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The shortest way to the nearest full pot that keeps away from brood, on a fine grid. */
function cleanPath({ nozzle, pots, brood }: Minigame): Point[] {
  const size = 80;
  const at = (i: number): Point => ({ x: (i % (size + 1)) / size, y: Math.floor(i / (size + 1)) / size });
  const start = Math.round(nozzle.y * size) * (size + 1) + Math.round(nozzle.x * size);
  const from = new Map([[start, -1]]);
  for (const i of from.keys()) {
    if (pots.some((pot) => pot.left > 0 && gap(pot, at(i)) < touchDistance * 0.7)) {
      const path: Point[] = [];
      for (let node = i; node !== -1; node = from.get(node)!) path.unshift(at(node));
      return path;
    }
    const column = i % (size + 1);
    for (const next of [column > 0 ? i - 1 : -1, column < size ? i + 1 : -1, i - size - 1, i + size + 1]) {
      if (next < 0 || next >= (size + 1) ** 2 || from.has(next)) continue;
      if (brood.some((cell) => gap(cell, at(next)) < touchDistance + 0.003)) continue;
      from.set(next, i);
    }
  }
  return [];
}

function moveTo(game: Minigame, target: Point): void {
  for (let i = 0; i < 200 && gap(game.nozzle, target) > 1e-6 && !isTimeUp(game); i++) {
    const stride = minigameRules.nozzleSpeed * step;
    const scale = Math.max(stride, gap(game.nozzle, target));
    stepMinigame(game, { x: (target.x - game.nozzle.x) / scale, y: (target.y - game.nozzle.y) / scale }, step);
  }
}

describe('F6 harvest minigame', () => {
  it('can always be done cleanly: grade A with all the safe honey, in time, in any layout', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const game = openHive(newGame(seed), false);
      let steps = 0;
      while (emptyPots(game) < 7) {
        const path = cleanPath(game);
        expect(path.length, `seed ${seed} has no clean path`).toBeGreaterThan(0);
        for (const point of path) moveTo(game, point);
        while (game.pots.some((pot) => pot.left > 0 && gap(pot, game.nozzle) < touchDistance)) stepMinigame(game, { x: 0, y: 0 }, step);
        expect((steps += 1)).toBeLessThan(20);
      }
      expect(gradeOf(game), `seed ${seed}`).toBe('A');
      expect(game.secondsLeft, `seed ${seed}`).toBeGreaterThan(3); // spare time for a person
    }
  }, 20_000);

  it('gives B for one touch and C for two, counting each visit once', () => {
    const game = openHive(newGame(3), true);
    const [first] = game.brood;
    game.nozzle = { x: first!.x, y: first!.y };
    stepMinigame(game, { x: 0, y: 0 }, step);
    stepMinigame(game, { x: 0, y: 0 }, step);
    expect(gradeOf(game)).toBe('B');
    game.nozzle = { x: 0.5, y: 0 };
    game.brood.forEach((cell) => (cell.touching = false));
    game.nozzle = { x: first!.x, y: first!.y };
    stepMinigame(game, { x: 0, y: 0 }, step);
    expect(gradeOf(game)).toBe('C');
  });

  it('stops after 20 seconds, except in relaxed mode', () => {
    const run = (relaxed: boolean, seconds: number) => {
      const game = openHive(newGame(), relaxed);
      for (let i = 0; i < seconds * 30; i++) stepMinigame(game, { x: 0, y: 0 }, step);
      return isTimeUp(game);
    };
    expect(run(false, 19)).toBe(false);
    expect(run(false, 20.1)).toBe(true);
    expect(run(true, 600)).toBe(false);
  });

  it('allows exactly 7 of 10 pots before the warning, and none once they are taken', () => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 3, { storedMl: 290 });
    expect(safePots(hive)).toBe(7);
    expect(harvest(state, hive.id, potMl(hive) * 7, 'A')).toEqual({ ok: true });
    expect(safePots(hive)).toBe(0);
  });
});
