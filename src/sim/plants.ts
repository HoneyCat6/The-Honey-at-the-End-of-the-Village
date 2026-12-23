import type { PlantKind } from '../data/rules.ts';
import { chapterRules, energyRules, plantRules, seasonRules } from '../data/rules.ts';
import type { GameState, Plant, Result } from './state.ts';
import { done, isTileUsed, nextId, refuse } from './state.ts';
import type { Today } from './time.ts';

export const isBlooming = (plant: Plant): boolean => plant.age >= plantRules[plant.kind].daysToBloom;

/** True when this plant would give no nectar tonight only because it is dry. */
export const needsWatering = (plant: Plant, today: Today): boolean =>
  isBlooming(plant) && today.needsWater && !plant.watered;

/** Step 1 of PRD 6.9: what this plant makes tonight. */
export function nectarTonight(plant: Plant, today: Today): number {
  if (!isBlooming(plant) || needsWatering(plant, today)) return 0;
  return plantRules[plant.kind].nectar * seasonRules[today.season].nectar;
}

/** Digs a tile and plants on it, so it costs both amounts of energy. */
export function plantSeed(state: GameState, kind: PlantKind, x: number, z: number): Result {
  const { cost, fromChapter } = plantRules[kind];
  const energy = energyRules.dig + energyRules.plant;
  if (state.story.chapter < fromChapter) return refuse('locked');
  if (state.plants.length >= chapterRules[state.story.chapter]!.plants) return refuse('limit');
  if (isTileUsed(state, x, z)) return refuse('occupied');
  if (state.money < cost) return refuse('no-money');
  if (state.player.energy < energy) return refuse('no-energy');
  state.money -= cost;
  state.player.energy -= energy;
  state.plants.push({ id: nextId(state.plants), kind, x, z, age: 0, watered: false });
  return done;
}

export function waterPlant(state: GameState, plantId: number): Result {
  const plant = state.plants.find(({ id }) => id === plantId);
  if (!plant) return refuse('not-found');
  if (plant.watered) return refuse('already-watered');
  if (state.player.energy < energyRules.water) return refuse('no-energy');
  state.player.energy -= energyRules.water;
  plant.watered = true;
  return done;
}
