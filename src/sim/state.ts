import type { Grade, PlantKind } from '../data/rules.ts';
import { energyRules, plantRules, startRules, timeRules } from '../data/rules.ts';
import { solids, yard } from '../data/yard.ts';

/** A single-flower honey is named after its plant. */
export type HoneyType = PlantKind | 'rimba' | 'campur';

export interface Plant {
  id: number;
  kind: PlantKind;
  x: number;
  z: number;
  /** Nights since planting. */
  age: number;
  watered: boolean;
}

export interface Hive {
  id: number;
  x: number;
  z: number;
  /** Keeps its fraction. Use wholeStrength() in formulas. */
  strength: number;
  storedMl: number;
  /** Harvested since this morning, because the safe 70% counts per day. */
  takenTodayMl: number;
  /** Where the stored honey came from, in ml. */
  sources: Partial<Record<PlantKind, number>>;
}

export interface Bottles {
  type: HoneyType;
  grade: Grade;
  count: number;
}

export interface GameState {
  /** The starting number for all randomness, and where it is now. */
  seed: number;
  rng: number;
  player: { x: number; z: number; energy: number };
  clock: { day: number; minute: number };
  money: number;
  plants: Plant[];
  hives: Hive[];
  bottles: Bottles[];
  /** Honey waiting to fill the next bottle of the same type and grade. */
  leftovers: { type: HoneyType; grade: Grade; ml: number }[];
  /** The collection box, sold overnight. */
  box: Bottles[];
  story: { chapter: number };
}

/** Why an action was refused. A refused action changes nothing. */
export type Refusal =
  | 'not-found' | 'locked' | 'occupied' | 'limit' | 'no-money' | 'no-energy' | 'already-watered'
  | 'too-weak' | 'not-enough-honey' | 'not-enough-bottles' | 'over-harvest';

export type Result = { ok: true } | { ok: false; reason: Refusal };

export const done: Result = { ok: true };
export const refuse = (reason: Refusal): Result => ({ ok: false, reason });

/** Absorbs floating point noise, such as 0.3 / 0.5 landing just under 60%. Not a balance number. */
export const EPSILON = 1e-6;

/** Rounds RM to the sen. */
export const toSen = (rm: number): number => Math.round((rm + EPSILON) * 100) / 100;

export function newGame(seed = 1): GameState {
  return {
    seed,
    rng: seed,
    player: { ...yard.door, energy: energyRules.max },
    clock: { day: 1, minute: timeRules.wakeMinute },
    money: startRules.money,
    plants: startRules.plants.map((plant, i) => ({
      ...plant, id: i + 1, age: plantRules[plant.kind].daysToBloom, watered: false,
    })),
    hives: [{ ...startRules.hive, id: 1, takenTodayMl: 0, sources: {} }],
    bottles: [],
    leftovers: [],
    box: [],
    story: { chapter: 0 },
  };
}

export const nextId = (items: readonly { id: number }[]): number =>
  Math.max(0, ...items.map((item) => item.id)) + 1;

/** Each plant and each hive uses one tile. Buildings, trees and the yard's edge are not free either. */
export const isTileUsed = (state: GameState, x: number, z: number): boolean =>
  Math.max(Math.abs(x), Math.abs(z)) + 0.5 > yard.halfSize
  || solids.some((box) => Math.abs(x - box.x) < (box.width + 1) / 2 && Math.abs(z - box.z) < (box.depth + 1) / 2)
  || [...state.plants, ...state.hives].some((item) => item.x === x && item.z === z);
