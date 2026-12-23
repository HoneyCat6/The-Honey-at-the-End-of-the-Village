import { playerRules } from '../data/rules.ts';
import { yard } from '../data/yard.ts';
import { needsWatering } from './plants.ts';
import type { GameState, Hive, Plant } from './state.ts';
import type { Today } from './time.ts';

interface Point {
  x: number;
  z: number;
}

/** The point just in front of the player, where tools work. `facing` is a direction of length 1. */
export const frontOf = ({ player }: GameState, facing: Point): Point => ({
  x: player.x + facing.x * playerRules.reach,
  z: player.z + facing.z * playerRules.reach,
});

/** The tile a plant or hive would be placed on. Adding 0 turns -0 into 0, so saves stay clean. */
export function frontTile(state: GameState, facing: Point): Point {
  const front = frontOf(state, facing);
  return { x: Math.round(front.x) + 0, z: Math.round(front.z) + 0 };
}

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);

function nearest<T extends Point>(items: readonly T[], point: Point): T | undefined {
  let best: T | undefined;
  for (const item of items) {
    const near = distance(item, point);
    if (near <= playerRules.aim && (!best || near < distance(best, point))) best = item;
  }
  return best;
}

export const hiveInFront = (state: GameState, facing: Point): Hive | undefined =>
  nearest(state.hives, frontOf(state, facing));

/** Plants that need water first, so a watered neighbour never gets in the way. */
export function plantInFront(state: GameState, facing: Point, today: Today): Plant | undefined {
  const front = frontOf(state, facing);
  return nearest(state.plants.filter((plant) => needsWatering(plant, today)), front) ?? nearest(state.plants, front);
}

/** The door and the collection box work with any tool in hand. */
export function placeInFront(state: GameState, facing: Point): 'door' | 'box' | undefined {
  const front = frontOf(state, facing);
  if (nearest([yard.collectionBox], front)) return 'box';
  // The door is used from its mat, facing the house.
  if (facing.z < 0 && distance(state.player, yard.door) <= playerRules.aim) return 'door';
  return undefined;
}
