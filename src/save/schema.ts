import * as v from 'valibot';
import type { Grade, PlantKind } from '../data/rules.ts';
import { chapterRules, energyRules, hiveRules, honeyRules, plantRules, saveRules, timeRules } from '../data/rules.ts';
import { canStand } from '../sim/movement.ts';
import type { GameState, HoneyType } from '../sim/state.ts';
import { isTileUsed } from '../sim/state.ts';

/** Version 1 kept this setting in the save. It now lives on the device, in settings.ts. */
interface SavedSettings {
  relaxed: boolean;
}

/** What is written to storage and to exported files (PRD 9.3). */
export type Save = { version: 1; settings: SavedSettings } & GameState;

const most = chapterRules.at(-1)!;
const kinds = Object.keys(plantRules) as [PlantKind, ...PlantKind[]];
const types: [HoneyType, ...HoneyType[]] = ['rimba', 'campur', ...kinds];
const grades: [Grade, ...Grade[]] = ['A', 'B', 'C'];

// Every number has limits, so no file can bring in Infinity or a colony of strength 1000.
const decimal = (min: number, max: number) => v.pipe(v.number(), v.minValue(min), v.maxValue(max));
const whole = (min: number, max: number) => v.pipe(decimal(min, max), v.integer());
const big = 1e9;
const tile = whole(-100, 100);
const storageMax = hiveRules.maxStrength * hiveRules.storageMlPerStrength;

const bottles = v.pipe(
  v.array(v.strictObject({ type: v.picklist(types), grade: v.picklist(grades), count: whole(1, big) })),
  v.maxLength(types.length * grades.length),
);

const saveSchema = v.pipe(
  v.strictObject({
    version: v.literal(1),
    settings: v.strictObject({ relaxed: v.boolean() }),
    seed: whole(-(2 ** 32), 2 ** 32),
    rng: whole(-(2 ** 32), 2 ** 32),
    player: v.strictObject({ x: decimal(-100, 100), z: decimal(-100, 100), energy: decimal(0, energyRules.max) }),
    clock: v.strictObject({ day: whole(1, big), minute: decimal(timeRules.wakeMinute, timeRules.midnightMinute) }),
    money: decimal(0, big),
    plants: v.pipe(
      v.array(v.strictObject({
        id: whole(1, big), kind: v.picklist(kinds), x: tile, z: tile, age: whole(0, big), watered: v.boolean(),
      })),
      v.maxLength(most.plants),
    ),
    hives: v.pipe(
      v.array(v.strictObject({
        id: whole(1, big), x: tile, z: tile,
        strength: decimal(hiveRules.minStrength, hiveRules.maxStrength),
        storedMl: decimal(0, storageMax),
        takenTodayMl: decimal(0, storageMax),
        sources: v.strictObject(v.entriesFromList(kinds, v.optional(decimal(0, storageMax + 1)))),
      })),
      v.minLength(1),
      v.maxLength(most.hives),
    ),
    bottles,
    leftovers: v.pipe(
      v.array(v.strictObject({ type: v.picklist(types), grade: v.picklist(grades), ml: decimal(0, honeyRules.bottleMl) })),
      v.maxLength(types.length * grades.length),
    ),
    box: bottles,
    story: v.strictObject({ chapter: whole(0, chapterRules.length - 1) }),
  }),
  v.check(({ player }) => canStand(player.x, player.z), 'player is inside something'),
  v.check((save) => {
    const items = [...save.plants, ...save.hives];
    const empty = { ...save, plants: [], hives: [] };
    return new Set(items.map(({ x, z }) => `${x},${z}`)).size === items.length
      && items.every(({ x, z }) => !isTileUsed(empty, x, z));
  }, 'two things on one tile'),
  v.check(({ plants, hives }) => [plants, hives].every(
    (list: { id: number }[]) => new Set(list.map(({ id }) => id)).size === list.length,
  ), 'repeated id'),
);

/**
 * Reads a save from text nobody has checked. Returns undefined when anything is wrong with it.
 * Every format change needs a new version number and an upgrade here, before the check.
 */
export function parseSave(json: string): Save | undefined {
  if (json.length > saveRules.maxImportBytes) return undefined;
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return undefined;
  }
  const result = v.safeParse(saveSchema, data);
  return result.success ? (result.output as Save) : undefined;
}

/** Reads a file the player picked. The size is checked before the file is opened. */
export async function readSaveFile(file: Blob): Promise<Save | undefined> {
  return file.size > saveRules.maxImportBytes ? undefined : parseSave(await file.text());
}

export function toSave(state: GameState, { relaxed }: SavedSettings): string {
  return JSON.stringify({ version: 1, settings: { relaxed }, ...state } satisfies Save);
}

/** The game inside a save. */
export function fromSave(save: Save): GameState {
  const state: Partial<Save> & GameState = { ...save };
  delete state.version;
  delete state.settings;
  return state;
}
