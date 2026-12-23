import type { Grade } from '../data/rules.ts';
import { minigameRules } from '../data/rules.ts';
import { safeHarvestMl } from './honey.ts';
import { nextRandom } from './rng.ts';
import type { GameState, Hive } from './state.ts';
import { EPSILON } from './state.ts';

interface Point {
  x: number;
  y: number;
}

/** The open hive. Positions run from 0 to 1, left to right and top to bottom. */
export interface Minigame {
  /** `left` goes from 1, full, to 0, empty. */
  pots: (Point & { left: number })[];
  brood: (Point & { touching: boolean })[];
  nozzle: Point;
  /** Missing in relaxed mode, which has no timer. */
  secondsLeft: number | undefined;
  touches: number;
}

const { gridSize, jitter, cellRadius, nozzleRadius, nozzleSpeed } = minigameRules;
export const touchDistance = cellRadius + nozzleRadius;

/** Lays out the hive with the game's own randomness. */
export function openHive(state: GameState, relaxed: boolean): Minigame {
  const roll = () => {
    const next = nextRandom(state.rng);
    state.rng = next.rng;
    return next.value;
  };
  const cells: Point[] = [];
  for (let row = 0; row < gridSize; row++) {
    for (let column = 0; column < gridSize; column++) {
      const nudge = () => (roll() * 2 - 1) * jitter;
      cells.push({ x: (column + 0.5) / gridSize + nudge(), y: (row + 0.5) / gridSize + nudge() });
    }
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [cells[i], cells[j]] = [cells[j]!, cells[i]!];
  }
  const { pots, brood } = minigameRules;
  return {
    pots: cells.slice(0, pots).map((cell) => ({ ...cell, left: 1 })),
    brood: cells.slice(pots, pots + brood).map((cell) => ({ ...cell, touching: false })),
    nozzle: { x: 0.5, y: 1 },
    secondsLeft: relaxed ? undefined : minigameRules.seconds,
    touches: 0,
  };
}

const near = (a: Point, b: Point): boolean => Math.hypot(a.x - b.x, a.y - b.y) < touchDistance;
const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * Moves the nozzle and sucks up honey. The speed limit is the same for mouse, touch and keys, so
 * the nozzle can never jump over brood. `move` has a length of at most 1.
 */
export function stepMinigame(game: Minigame, move: Point, seconds: number): void {
  if (isTimeUp(game)) return;
  game.nozzle.x = clamp(game.nozzle.x + move.x * nozzleSpeed * seconds);
  game.nozzle.y = clamp(game.nozzle.y + move.y * nozzleSpeed * seconds);
  for (const cell of game.brood) {
    const touching = near(cell, game.nozzle);
    if (touching && !cell.touching) game.touches += 1;
    cell.touching = touching;
  }
  for (const pot of game.pots) {
    if (near(pot, game.nozzle)) pot.left = Math.max(0, pot.left - seconds / minigameRules.secondsPerPot);
    if (pot.left < EPSILON) pot.left = 0;
  }
  if (game.secondsLeft !== undefined) game.secondsLeft = Math.max(0, game.secondsLeft - seconds);
}

export const isTimeUp = (game: Minigame): boolean => game.secondsLeft === 0;
export const emptyPots = (game: Minigame): number => game.pots.filter((pot) => pot.left === 0).length;

export function gradeOf({ touches }: Minigame): Grade {
  if (touches === 0) return 'A';
  return touches <= minigameRules.careful ? 'B' : 'C';
}

/** Each pot holds an equal share of the honey in the hive. */
export const potMl = (hive: Hive): number => hive.storedMl / minigameRules.pots;

/** How many pots can be emptied before the colony is hurt. */
export const safePots = (hive: Hive): number => Math.floor(safeHarvestMl(hive) / potMl(hive) + EPSILON);
