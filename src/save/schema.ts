import * as v from 'valibot';
import type { DecorId, Grade, PlantKind } from '../data/rules.ts';
import {
  chapterRules, energyRules, groveRules, hiveRules, honeyRules, nameRules, plantRules, saveRules, shopRules, timeRules, visitorRules,
} from '../data/rules.ts';
import { chapters, flagIds, freePlay } from '../data/story.ts';
import { buildingIds, npcIds } from '../data/village.ts';
import { lookColors } from '../data/view.ts';
import { yard } from '../data/yard.ts';
import { canStand } from '../sim/movement.ts';
import type { GameState, HoneyType } from '../sim/state.ts';
import { emptyHive, hairStyles, isTileUsed, newGame } from '../sim/state.ts';

/** What is written to storage and to exported files (PRD 9.3). */
export type Save = { version: 2 } & GameState;

const most = chapterRules.at(-1)!;
const kinds = Object.keys(plantRules) as [PlantKind, ...PlantKind[]];
const types: [HoneyType, ...HoneyType[]] = ['rimba', 'campur', ...kinds];
const grades: [Grade, ...Grade[]] = ['A', 'B', 'C'];

// Every number has limits, so no file can bring in Infinity or a colony of strength 1000.
const decimal = (min: number, max: number) => v.pipe(v.number(), v.minValue(min), v.maxValue(max));
const whole = (min: number, max: number) => v.pipe(decimal(min, max), v.integer());
const big = 1e9;
const tile = whole(-100, 100);
const storageMax = hiveRules.maxStrength * hiveRules.storageMlPerStrength * shopRules.roomy.storage;
const list = <T extends string>(options: readonly T[]) => v.pipe(
  v.array(v.picklist(options as [T, ...T[]])), v.maxLength(options.length), v.check((items) => new Set(items).size === items.length),
);
const decorIds = Object.keys(shopRules.decor) as DecorId[];

const bottles = v.pipe(
  v.array(v.strictObject({ type: v.picklist(types), grade: v.picklist(grades), count: whole(1, big) })),
  v.maxLength(types.length * grades.length),
);

const saveSchema = v.pipe(
  v.strictObject({
    version: v.literal(2),
    seed: whole(-(2 ** 32), 2 ** 32),
    rng: whole(-(2 ** 32), 2 ** 32),
    player: v.strictObject({
      // Letters, marks, numbers, spaces and a little punctuation: no control characters and no tags.
      name: v.pipe(v.string(), v.maxLength(nameRules.most), v.regex(/^[\p{L}\p{M}\p{N} .'’@-]*$/u)),
      look: v.strictObject({
        hair: v.picklist(hairStyles), skin: whole(0, lookColors.skin.length - 1), shirt: whole(0, lookColors.shirt.length - 1),
      }),
      x: decimal(-100, 100), z: decimal(-100, 100), energy: decimal(0, energyRules.max), ateDay: whole(0, big),
    }),
    clock: v.strictObject({ day: whole(1, big), minute: decimal(timeRules.wakeMinute, timeRules.midnightMinute) }),
    money: decimal(0, big),
    plants: v.pipe(
      v.array(v.strictObject({
        id: whole(1, big), kind: v.picklist(kinds), x: tile, z: tile, age: whole(0, big), watered: v.boolean(),
      })),
      v.maxLength(most.plants + groveRules.most),
    ),
    hives: v.pipe(
      v.array(v.strictObject({
        id: whole(1, big), x: tile, z: tile,
        strength: decimal(hiveRules.minStrength, hiveRules.maxStrength),
        storedMl: decimal(0, storageMax),
        takenTodayMl: decimal(0, storageMax),
        sources: v.strictObject(v.entriesFromList(kinds, v.optional(decimal(0, storageMax + 1)))),
        guardDays: whole(0, visitorRules.guardDays), slowed: v.boolean(), roomy: v.boolean(),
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
    orders: v.pipe(v.array(v.strictObject({
      id: whole(1, big), who: v.picklist(npcIds), type: v.picklist(types), grade: v.picklist(grades),
      count: whole(1, 99), days: whole(1, 99), parcel: v.boolean(),
    })), v.maxLength(9)),
    owed: decimal(0, big),
    fruit: whole(0, shopRules.fruit.most),
    can: whole(0, shopRules.cans.length - 1),
    decor: list(decorIds),
    visitor: v.nullable(v.strictObject({ kind: v.picklist(['ants', 'gecko', 'bear']), hiveId: whole(1, big) })),
    lastVisitDay: whole(0, big),
    friends: v.strictObject(v.entriesFromList(npcIds, v.strictObject({ points: whole(0, big), talkedDay: whole(0, big), giftDay: whole(0, big) }))),
    story: v.strictObject({
      chapter: whole(0, freePlay), step: whole(0, 99), flags: list(flagIds), photos: list(npcIds),
      offerings: whole(0, big), offeredDay: whole(0, big), ending: v.nullable(v.picklist(['factory', 'coop'])),
    }),
    buildings: list(buildingIds),
    building: v.nullable(v.picklist(buildingIds)),
    stats: v.strictObject({ sold: whole(0, big), earned: decimal(0, big), types: list(types) }),
  }),
  v.check(({ story }) => (story.chapter === freePlay ? story.step === 0 : story.step < chapters[story.chapter]!.length), 'no such step'),
  v.check((save) => canStand(save, save.player.x, save.player.z), 'player is inside something'),
  v.check((save) => {
    const items = [...save.plants, ...save.hives];
    const empty = { ...save, plants: [], hives: [] };
    return new Set(items.map(({ x, z }) => `${x},${z}`)).size === items.length
      && items.every(({ x, z }) => !isTileUsed(empty, x, z));
  }, 'two things on one tile'),
  v.check(({ plants, hives, orders }) => [plants, hives, orders].every(
    (list: { id: number }[]) => new Set(list.map(({ id }) => id)).size === list.length,
  ), 'repeated id'),
);

/** Version 1 (M2 to M4) had no name, story steps, friends, orders or buildings. Everything else stays. */
function upgradeFrom1(old: Record<string, unknown>): unknown {
  const fresh = newGame();
  const rest = { ...old } as Record<string, unknown> & Pick<GameState, 'player' | 'plants' | 'hives'>;
  delete rest.settings; // these now belong to the device
  const { chapter = 0 } = (old.story ?? {}) as { chapter?: number };
  // Nek Jah now stands in the yard. A plant on her spot goes; a hive moves one tile over if it can.
  const onNekJah = ({ x, z }: { x: number; z: number }) => x === yard.nekJah.x && z === yard.nekJah.z;
  return {
    ...fresh,
    ...rest,
    version: 2,
    player: { ...fresh.player, ...rest.player },
    plants: rest.plants.filter((plant) => !onNekJah(plant)),
    hives: rest.hives.map((hive) => ({ ...emptyHive(), ...hive, ...(onNekJah(hive) && freeTileBeside(rest)) })),
    // The yard was already in use, so the rubbish counts as cleared.
    story: { ...fresh.story, chapter, flags: ['junk1', 'junk2', 'junk3', 'junk4', 'junk5'] },
  };
}

function freeTileBeside(old: Pick<GameState, 'plants' | 'hives'>): { x: number; z: number } | undefined {
  const taken = { ...newGame(), plants: old.plants, hives: old.hives };
  for (let z = yard.nekJah.z; z <= yard.halfSize; z++) {
    for (let x = yard.nekJah.x - 1; x >= -yard.halfSize; x--) if (!isTileUsed(taken, x, z)) return { x, z };
  }
  return undefined;
}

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
  try {
    if (typeof data === 'object' && data !== null && 'version' in data && data.version === 1) data = upgradeFrom1(data as Record<string, unknown>);
    const result = v.safeParse(saveSchema, data);
    return result.success ? (result.output as Save) : undefined;
  } catch {
    return undefined; // too damaged to upgrade
  }
}

/** Reads a file the player picked. The size is checked before the file is opened. */
export async function readSaveFile(file: Blob): Promise<Save | undefined> {
  return file.size > saveRules.maxImportBytes ? undefined : parseSave(await file.text());
}

export function toSave(state: GameState): string {
  return JSON.stringify({ version: 2, ...state } satisfies Save);
}

/** The game inside a save. */
export function fromSave(save: Save): GameState {
  const state: Partial<Save> & GameState = { ...save };
  delete state.version;
  return state;
}
