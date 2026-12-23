import type { Grade, PlantKind, SeasonId } from '../data/rules.ts';
import { energyRules, hiveRules, honeyRules, priceRules, seasonRules } from '../data/rules.ts';
import { nectarCapacity, scaleSources, storageLimitMl } from './hives.ts';
import type { Bottles, GameState, Hive, HoneyType, Result } from './state.ts';
import { done, EPSILON, refuse, toSen } from './state.ts';

/** PRD 6.3. Honey with no recorded source, such as the first hive's 150 ml, is Campur. */
export function honeyType(sources: Hive['sources']): HoneyType {
  const amounts = (Object.entries(sources) as [PlantKind, number][]).filter(([, amount]) => amount > 0);
  const total = amounts.reduce((sum, [, amount]) => sum + amount, 0);
  if (total === 0) return 'campur';
  const [topKind, topAmount] = amounts.reduce((top, next) => (next[1] > top[1] ? next : top));
  const topShare = topAmount / total;
  if (topShare >= honeyRules.singleShare - EPSILON) return topKind;
  if (amounts.length >= honeyRules.rimbaKinds && topShare <= honeyRules.rimbaMaxShare + EPSILON) return 'rimba';
  return 'campur';
}

/**
 * The most that can still be taken today without hurting the colony. The share counts over the
 * whole day. Once a day's penalty is paid, the rest is free to take.
 */
export function safeHarvestMl(hive: Hive): number {
  const safeToday = (hive.storedMl + hive.takenTodayMl) * hiveRules.safeHarvestShare;
  if (hive.takenTodayMl > safeToday + EPSILON) return hive.storedMl;
  return Math.max(0, safeToday - hive.takenTodayMl);
}

/** Worth a visit: it can fill a bottle safely, or tonight's honey may not fit. */
export const isRipe = (hive: Hive): boolean =>
  safeHarvestMl(hive) >= honeyRules.bottleMl
  || hive.storedMl + nectarCapacity(hive) * hiveRules.mlPerNectar > storageLimitMl(hive);

/**
 * Takes honey and bottles it. Taking more than is safe is refused with 'over-harvest' until the
 * player has seen the warning and confirmed; then the colony loses strength (F7).
 */
export function harvest(
  state: GameState, hiveId: number, ml: number, grade: Grade, { confirmed = false } = {},
): Result {
  const hive = state.hives.find(({ id }) => id === hiveId);
  if (!hive) return refuse('not-found');
  if (!(ml > 0 && ml <= hive.storedMl + EPSILON)) return refuse('not-enough-honey');
  if (state.player.energy < energyRules.harvest) return refuse('no-energy');
  const tooMuch = ml > safeHarvestMl(hive) + EPSILON;
  if (tooMuch && !confirmed) return refuse('over-harvest');

  state.player.energy -= energyRules.harvest;
  hive.takenTodayMl += ml;
  const type = honeyType(hive.sources); // decided before anything is taken
  const left = hive.storedMl - ml;
  if (left < EPSILON) {
    hive.storedMl = 0;
    hive.sources = {};
  } else {
    scaleSources(hive.sources, left / hive.storedMl);
    hive.storedMl = left;
  }
  if (tooMuch) hive.strength = Math.max(hiveRules.minStrength, hive.strength - hiveRules.overHarvestLoss);
  fillBottles(state, type, grade, ml);
  return done;
}

function fillBottles(state: GameState, type: HoneyType, grade: Grade, ml: number): void {
  const waiting = state.leftovers.find((item) => item.type === type && item.grade === grade)?.ml ?? 0;
  const total = waiting + ml;
  const count = Math.floor((total + EPSILON) / honeyRules.bottleMl);
  const rest = total - count * honeyRules.bottleMl;
  state.leftovers = state.leftovers.filter((item) => item.type !== type || item.grade !== grade);
  if (rest > EPSILON) state.leftovers.push({ type, grade, ml: rest });
  if (count > 0) addBottles(state.bottles, { type, grade, count });
}

function addBottles(list: Bottles[], added: Bottles): void {
  const same = list.find((item) => item.type === added.type && item.grade === added.grade);
  if (same) same.count += added.count;
  else list.push(added);
}

/** Price of one bottle: base x honey type x season, plus 25% for an order (PRD 6.5). */
export function bottlePrice(type: HoneyType, grade: Grade, season: SeasonId, { order = false } = {}): number {
  const typePrice = type === 'rimba' || type === 'campur' ? priceRules[type] : priceRules.single;
  return toSen(priceRules.base[grade] * typePrice * seasonRules[season].price * (order ? priceRules.order : 1));
}

export function putInBox(state: GameState, type: HoneyType, grade: Grade, count: number): Result {
  const have = state.bottles.find((item) => item.type === type && item.grade === grade);
  if (!have || !Number.isInteger(count) || count < 1 || have.count < count) return refuse('not-enough-bottles');
  have.count -= count;
  state.bottles = state.bottles.filter((item) => item.count > 0);
  addBottles(state.box, { type, grade, count });
  return done;
}

/** Step 7 of PRD 6.9. */
export function sellBox(state: GameState, season: SeasonId): void {
  const earned = state.box.reduce((sum, { type, grade, count }) => sum + bottlePrice(type, grade, season) * count, 0);
  // Selling the first bottle ends the Prologue (PRD 4.3). The story itself arrives in M5.
  if (state.story.chapter === 0 && state.box.length > 0) state.story.chapter = 1;
  state.money = toSen(state.money + earned);
  state.box = [];
}
