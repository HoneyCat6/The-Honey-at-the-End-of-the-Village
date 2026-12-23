import type { PlantKind } from '../data/rules.ts';
import { hiveRules, plantRules } from '../data/rules.ts';
import { endOfDay } from './day.ts';
import { forage, inRange, splitHive } from './hives.ts';
import { honeyType } from './honey.ts';
import { nectarTonight, plantSeed } from './plants.ts';
import type { GameState, Hive, HoneyType, Refusal } from './state.ts';
import type { Today } from './time.ts';

export type Placement = { what: 'hive' } | { what: 'plant'; kind: PlantKind };

export interface HiveForecast {
  hiveId: number;
  isNew: boolean;
  /** Honey added by tomorrow morning if nothing else changes. */
  tomorrowMl: number;
  tomorrowType: HoneyType;
  /** Honey a day, and its type, once every plant is in bloom and watered. */
  bloomMl: number;
  bloomType: HoneyType;
}

export interface Preview {
  /** Why it cannot be placed right now. The forecast is missing only when the tile itself is no good. */
  refusal?: Refusal;
  /** For a hive: nectar in range tonight and at full bloom. For a plant: its own. */
  nectarTonight: number;
  nectarInBloom: number;
  /** The new hive, or every hive that reaches the new plant. */
  hives: HiveForecast[];
}

/** The strongest colony gives the new hive its bees. */
export const strongestHive = (state: GameState): Hive | undefined =>
  state.hives.reduce<Hive | undefined>((best, hive) => (best && best.strength >= hive.strength ? best : hive), undefined);

export const placeHive = (state: GameState, x: number, z: number) =>
  splitHive(state, strongestHive(state)?.id ?? -1, x, z);

/**
 * Shows what placing something would do (F5). It places it in a copy of the game and lets the real
 * rules run the night, so the forecast cannot disagree with the next morning.
 */
export function previewPlacement(state: GameState, placement: Placement, x: number, z: number, today: Today): Preview {
  const place = (game: GameState) => (placement.what === 'hive' ? placeHive(game, x, z) : plantSeed(game, placement.kind, x, z));
  let placed = structuredClone(state);
  const result = place(placed);
  const refusal = result.ok ? undefined : result.reason;
  if (refusal) {
    // Still show what it would bring, so the player knows what to save up for.
    placed = structuredClone(state);
    placed.money = placed.player.energy = Infinity;
    const parent = strongestHive(placed);
    if (parent) parent.strength = Math.max(parent.strength, hiveRules.splitNeedsStrength);
    if (!place(placed).ok) return { refusal, nectarTonight: 0, nectarInBloom: 0, hives: [] };
  }

  const inBloom = structuredClone(placed);
  for (const plant of inBloom.plants) Object.assign(plant, { age: plantRules[plant.kind].daysToBloom, watered: true });

  const morning = structuredClone(placed);
  endOfDay(morning, today, 'slept');
  const bloomNight = forage(inBloom, today);
  const newHiveId = placement.what === 'hive' ? placed.hives.at(-1)!.id : undefined;
  const affected = placed.hives.filter((hive) => (newHiveId ? hive.id === newHiveId : inRange(hive, { x, z })));

  const hives = affected.map((hive): HiveForecast => {
    const after = morning.hives.find(({ id }) => id === hive.id)!;
    const bloom = bloomNight.find((night) => night.hive.id === hive.id)!;
    return {
      hiveId: hive.id,
      isNew: hive.id === newHiveId,
      tomorrowMl: after.storedMl - hive.storedMl,
      tomorrowType: honeyType(after.sources),
      bloomMl: bloom.used * hiveRules.mlPerNectar,
      bloomType: honeyType(bloom.sources),
    };
  });

  const offered = (game: GameState): number => {
    const plants = placement.what === 'hive' ? game.plants.filter((plant) => inRange({ x, z }, plant)) : [game.plants.at(-1)!];
    return plants.reduce((sum, plant) => sum + nectarTonight(plant, today), 0);
  };
  return { ...(refusal && { refusal }), nectarTonight: offered(placed), nectarInBloom: offered(inBloom), hives };
}
