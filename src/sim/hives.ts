import type { PlantKind } from '../data/rules.ts';
import { hiveRules, perkRules, shopRules } from '../data/rules.ts';
import { hasPerk } from './friends.ts';
import { nectarTonight } from './plants.ts';
import type { GameState, Hive, Result } from './state.ts';
import { done, emptyHive, EPSILON, inGrove, isTileUsed, limits, nextId, refuse } from './state.ts';
import type { Today } from './time.ts';

/** Strength in formulas is rounded down; growth keeps the fraction (PRD 6.9). */
export const wholeStrength = (hive: Hive): number => Math.floor(hive.strength);
export const nectarCapacity = (hive: Hive): number => wholeStrength(hive) * hiveRules.nectarPerStrength;
export const storageLimitMl = (hive: Hive): number =>
  wholeStrength(hive) * hiveRules.storageMlPerStrength * (hive.roomy ? shopRules.roomy.storage : 1);
export const hiveCost = (state: GameState): number =>
  hiveRules.newHiveCost - (hasPerk(state, 'ravi') ? perkRules.ravi.hiveDiscount : 0);

export const inRange = (hive: { x: number; z: number }, plant: { x: number; z: number }): boolean =>
  (hive.x - plant.x) ** 2 + (hive.z - plant.z) ** 2 <= hiveRules.range ** 2;

export interface Forage {
  hive: Hive;
  /** Nectar used, by plant, after scaling down to the hive's capacity. */
  sources: Partial<Record<PlantKind, number>>;
  used: number;
}

/** Steps 1 to 3 of PRD 6.9. Reads the state only, so the placement preview can use it too. */
export function forage(state: GameState, today: Today): Forage[] {
  const results: Forage[] = state.hives.map((hive) => ({ hive, sources: {}, used: 0 }));

  for (const plant of state.plants) {
    const nectar = nectarTonight(plant, today); // step 1
    if (nectar === 0) continue;
    const visitors = results.filter(({ hive }) => inRange(hive, plant));
    const totalStrength = visitors.reduce((sum, { hive }) => sum + wholeStrength(hive), 0);
    for (const visitor of visitors) { // step 2
      const share = (nectar * wholeStrength(visitor.hive)) / totalStrength;
      visitor.sources[plant.kind] = (visitor.sources[plant.kind] ?? 0) + share;
      visitor.used += share;
    }
  }

  for (const result of results) { // step 3
    const capacity = nectarCapacity(result.hive);
    if (result.used <= capacity) continue;
    scaleSources(result.sources, capacity / result.used);
    result.used = capacity;
  }
  return results;
}

/** Step 4: nectar becomes honey, up to the storage limit. */
export function storeHoney({ hive, sources, used }: Forage): void {
  const madeMl = used * hiveRules.mlPerNectar;
  const keptMl = Math.min(madeMl, Math.max(0, storageLimitMl(hive) - hive.storedMl));
  if (keptMl === 0) return;
  hive.storedMl += keptMl;
  for (const [kind, nectar] of Object.entries(sources) as [PlantKind, number][]) {
    hive.sources[kind] = (hive.sources[kind] ?? 0) + (nectar / used) * keptMl;
  }
}

/** Step 5: a hive that filled enough of its capacity grows, even if its storage was full. */
export function growHive({ hive, used }: Forage): void {
  if (hive.slowed) {
    hive.slowed = false; // last night's gecko costs one night of growth
    return;
  }
  if (used < nectarCapacity(hive) * hiveRules.growthNeedsFill - EPSILON) return;
  hive.strength = Math.min(hiveRules.maxStrength, hive.strength + hiveRules.growth);
}

/** A new hive is half of a strong colony, so the parent gets weaker (PRD 6.3, F16). */
export function splitHive(state: GameState, parentId: number, x: number, z: number): Result {
  const parent = state.hives.find(({ id }) => id === parentId);
  if (!parent) return refuse('not-found');
  if (state.hives.length >= limits(state).hives) return refuse('limit');
  if (parent.strength < hiveRules.splitNeedsStrength) return refuse('too-weak');
  // The clearing belongs to the wild bees.
  if (isTileUsed(state, x, z) || inGrove({ x, z })) return refuse('occupied');
  if (state.money < hiveCost(state)) return refuse('no-money');
  state.money -= hiveCost(state);
  parent.strength -= hiveRules.splitLoss;
  state.hives.push({ id: nextId(state.hives), x, z, strength: hiveRules.newHiveStrength, storedMl: 0, ...emptyHive() });
  return done;
}

export function scaleSources(sources: Partial<Record<PlantKind, number>>, factor: number): void {
  for (const kind of Object.keys(sources) as PlantKind[]) sources[kind]! *= factor;
}
