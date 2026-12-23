import type { DecorId } from '../data/rules.ts';
import { energyRules, perkRules, shopRules } from '../data/rules.ts';
import type { BuildingId } from '../data/village.ts';
import { buildings } from '../data/village.ts';
import { chapterRules } from '../data/rules.ts';
import { chapters } from '../data/story.ts';
import { hasPerk } from './friends.ts';
import type { GameState, Result } from './state.ts';
import { done, refuse } from './state.ts';

function pay(state: GameState, cost: number): Result {
  if (state.money < cost) return refuse('no-money');
  state.money -= cost;
  return done;
}

export const mealEnergy = (state: GameState): number =>
  shopRules.meal.energy + (hasPerk(state, 'kakyam') ? perkRules.kakyam.mealEnergy : 0);

/** One meal a day. */
export function eat(state: GameState): Result {
  if (state.player.ateDay === state.clock.day) return refuse('tomorrow');
  if (state.player.energy >= energyRules.max) return refuse('full');
  const paid = pay(state, shopRules.meal.cost);
  if (!paid.ok) return paid;
  state.player.ateDay = state.clock.day;
  state.player.energy = Math.min(energyRules.max, state.player.energy + mealEnergy(state));
  return done;
}

export const fruitCost = (state: GameState): number => (hasPerk(state, 'zul') ? 0 : shopRules.fruit.cost);
export function buyFruit(state: GameState): Result {
  if (state.fruit >= shopRules.fruit.most) return refuse('have-it');
  const paid = pay(state, fruitCost(state));
  if (paid.ok) state.fruit += 1;
  return paid;
}

export const nextCan = (state: GameState): { cost: number; reach: number } | undefined => shopRules.cans[state.can + 1];
export function buyCan(state: GameState): Result {
  const next = nextCan(state);
  if (!next) return refuse('have-it');
  const paid = pay(state, next.cost);
  if (paid.ok) state.can += 1;
  return paid;
}

export function buyRoomy(state: GameState, hiveId: number): Result {
  const hive = state.hives.find(({ id }) => id === hiveId);
  if (!hive) return refuse('not-found');
  if (hive.roomy) return refuse('have-it');
  const paid = pay(state, shopRules.roomy.cost);
  if (paid.ok) hive.roomy = true;
  return paid;
}

export function buyDecor(state: GameState, id: DecorId): Result {
  if (state.decor.includes(id)) return refuse('have-it');
  const paid = pay(state, shopRules.decor[id]);
  if (paid.ok) state.decor.push(id);
  return paid;
}

/** The building this step of the story is waiting for. */
export function wantedBuilding({ story }: GameState): BuildingId | undefined {
  const goal = chapters[story.chapter]?.[story.step]?.goal;
  return goal?.do === 'build' ? goal.building : undefined;
}

export const buildingCost = (id: BuildingId): number => chapterRules[buildings[id].chapter]!.cost;

/** Pays for a repair. It opens after one night (PRD 6.7). */
export function startBuilding(state: GameState, id: BuildingId): Result {
  if (state.building || state.buildings.includes(id)) return refuse('have-it');
  if (wantedBuilding(state) !== id) return refuse('locked');
  const paid = pay(state, buildingCost(id));
  if (paid.ok) state.building = id;
  return paid;
}

export function openBuilding(state: GameState): BuildingId | undefined {
  const { building } = state;
  if (!building) return undefined;
  state.buildings.push(building);
  state.building = null;
  return building;
}
