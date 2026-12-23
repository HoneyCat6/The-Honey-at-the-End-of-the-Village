import type { PlantKind } from '../data/rules.ts';
import { energyRules, groveRules, perkRules, plantRules, seasonRules, shopRules } from '../data/rules.ts';
import { hasPerk } from './friends.ts';
import type { GameState, Plant, Result } from './state.ts';
import { done, inGrove, isTileUsed, limits, nextId, refuse } from './state.ts';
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

const digEnergy = (state: GameState): number => energyRules.dig - (hasPerk(state, 'paksumat') ? perkRules.paksumat.digEnergy : 0);
export const waterEnergy = (state: GameState): number => energyRules.water - (hasPerk(state, 'nekjah') ? perkRules.nekjah.waterEnergy : 0);

/** Plants in bloom around the mother tree. */
export const groveInBloom = (state: GameState): number => state.plants.filter((plant) => inGrove(plant) && isBlooming(plant)).length;

/** Digs up a plant, to make room for another kind. Nothing is paid back. */
export function removePlant(state: GameState, plantId: number): Result {
  if (!state.plants.some(({ id }) => id === plantId)) return refuse('not-found');
  if (state.player.energy < digEnergy(state)) return refuse('no-energy');
  state.player.energy -= digEnergy(state);
  state.plants = state.plants.filter(({ id }) => id !== plantId);
  return done;
}

/** Digs a tile and plants on it, so it costs both amounts of energy. */
export function plantSeed(state: GameState, kind: PlantKind, x: number, z: number): Result {
  const { cost, fromChapter } = plantRules[kind];
  const energy = digEnergy(state) + energyRules.plant;
  const here = inGrove({ x, z });
  if (state.story.chapter < fromChapter) return refuse('locked');
  if (state.plants.filter((plant) => inGrove(plant) === here).length >= (here ? groveRules.most : limits(state).plants)) return refuse('limit');
  if (isTileUsed(state, x, z)) return refuse('occupied');
  if (state.money < cost) return refuse('no-money');
  if (state.player.energy < energy) return refuse('no-energy');
  state.money -= cost;
  state.player.energy -= energy;
  state.plants.push({ id: nextId(state.plants), kind, x, z, age: 0, watered: false });
  return done;
}

/** Waters one plant, and its neighbours too with a bigger can. */
export function waterPlant(state: GameState, plantId: number): Result {
  const plant = state.plants.find(({ id }) => id === plantId);
  if (!plant) return refuse('not-found');
  if (plant.watered) return refuse('already-watered');
  if (state.player.energy < waterEnergy(state)) return refuse('no-energy');
  state.player.energy -= waterEnergy(state);
  const { reach } = shopRules.cans[state.can]!;
  for (const near of state.plants) {
    if (Math.hypot(near.x - plant.x, near.z - plant.z) <= reach) near.watered = true;
  }
  return done;
}
