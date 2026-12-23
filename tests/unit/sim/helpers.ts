import type { PlantKind } from '../../../src/data/rules.ts';
import { plantRules } from '../../../src/data/rules.ts';
import type { GameState, Hive, Plant } from '../../../src/sim/state.ts';
import { emptyHive, newGame } from '../../../src/sim/state.ts';
import type { Today } from '../../../src/sim/time.ts';

export const dryDay: Today = { season: 'kemarau', needsWater: true, raining: false };

/** A game with no plants or hives, and plenty of money, so a test sets up only what it needs. */
export function emptyGame(): GameState {
  return { ...newGame(), money: 1000, plants: [], hives: [] };
}

/** Adds a plant that is in bloom and watered, unless told otherwise. */
export function addPlant(state: GameState, kind: PlantKind, x: number, z: number, change: Partial<Plant> = {}): Plant {
  const plant = { id: 100 + state.plants.length, kind, x, z, age: plantRules[kind].daysToBloom, watered: true, ...change };
  state.plants.push(plant);
  return plant;
}

export function addHive(state: GameState, x: number, z: number, strength: number, change: Partial<Hive> = {}): Hive {
  const hive = { id: 200 + state.hives.length, x, z, strength, storedMl: 0, ...emptyHive(), ...change };
  state.hives.push(hive);
  return hive;
}
