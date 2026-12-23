import type { DecorId, Grade, PlantKind, VisitorKind } from '../data/rules.ts';
import { chapterRules, energyRules, plantRules, startRules, timeRules } from '../data/rules.ts';
import type { FlagId } from '../data/story.ts';
import type { BuildingId, NpcId } from '../data/village.ts';
import { grove, npcIds, places } from '../data/village.ts';
import { solids, yard } from '../data/yard.ts';

/** A single-flower honey is named after its plant. */
export type HoneyType = PlantKind | 'rimba' | 'campur';

export interface Plant {
  id: number;
  kind: PlantKind;
  x: number;
  z: number;
  /** Nights since planting. */
  age: number;
  watered: boolean;
}

export interface Hive {
  id: number;
  x: number;
  z: number;
  /** Keeps its fraction. Use wholeStrength() in formulas. */
  strength: number;
  storedMl: number;
  /** Harvested since this morning, because the safe 70% counts per day. */
  takenTodayMl: number;
  /** Where the stored honey came from, in ml. */
  sources: Partial<Record<PlantKind, number>>;
  /** Nights the water guard still keeps ants away. */
  guardDays: number;
  /** A gecko came last night, so the colony does not grow tonight. */
  slowed: boolean;
  /** Has Ravi's bigger honey box. */
  roomy: boolean;
}

export interface Bottles {
  type: HoneyType;
  grade: Grade;
  count: number;
}

export interface Order {
  id: number;
  who: NpcId;
  type: HoneyType;
  /** This grade or better. */
  grade: Grade;
  count: number;
  /** Days left, counting today. */
  days: number;
  /** A parcel is packed at the shed and paid the next morning. */
  parcel: boolean;
}

export const hairStyles = ['short', 'long', 'bun', 'tudung', 'songkok'] as const;
export interface PlayerLook {
  hair: (typeof hairStyles)[number];
  /** Places in the lists of colours in data/view.ts. */
  skin: number;
  shirt: number;
}

export interface Friend {
  points: number;
  /** The last day a talk or a gift counted. */
  talkedDay: number;
  giftDay: number;
}

export interface GameState {
  /** The starting number for all randomness, and where it is now. */
  seed: number;
  rng: number;
  player: { name: string; look: PlayerLook; x: number; z: number; energy: number; ateDay: number };
  clock: { day: number; minute: number };
  money: number;
  plants: Plant[];
  hives: Hive[];
  bottles: Bottles[];
  /** Honey waiting to fill the next bottle of the same type and grade. */
  leftovers: { type: HoneyType; grade: Grade; ml: number }[];
  /** The collection box, sold overnight. */
  box: Bottles[];
  orders: Order[];
  /** Paid tomorrow morning, for parcels. */
  owed: number;
  fruit: number;
  /** Which watering can the player owns: a place in shopRules.cans. */
  can: number;
  decor: DecorId[];
  /** Chosen each morning, so the warning at dusk and the placement preview can be right. */
  visitor: { kind: VisitorKind; hiveId: number } | null;
  lastVisitDay: number;
  friends: Record<NpcId, Friend>;
  story: {
    /** 0 is the Prologue; 6 is free play after the ending. */
    chapter: number;
    step: number;
    flags: FlagId[];
    photos: NpcId[];
    offerings: number;
    offeredDay: number;
    ending: 'factory' | 'coop' | null;
  };
  buildings: BuildingId[];
  /** Paid for, and opening tomorrow. */
  building: BuildingId | null;
  stats: { sold: number; earned: number; types: HoneyType[] };
}

/** Why an action was refused. A refused action changes nothing. */
export type Refusal =
  | 'not-found' | 'locked' | 'occupied' | 'limit' | 'no-money' | 'no-energy' | 'already-watered'
  | 'too-weak' | 'not-enough-honey' | 'not-enough-bottles' | 'over-harvest' | 'tomorrow' | 'have-it' | 'no-fruit' | 'full';

export type Result = { ok: true } | { ok: false; reason: Refusal };

export const done: Result = { ok: true };
export const refuse = (reason: Refusal): Result => ({ ok: false, reason });

/** Absorbs floating point noise, such as 0.3 / 0.5 landing just under 60%. Not a balance number. */
export const EPSILON = 1e-6;

/** Rounds RM to the sen. */
export const toSen = (rm: number): number => Math.round((rm + EPSILON) * 100) / 100;

export function newGame(seed = 1): GameState {
  return {
    seed,
    rng: seed,
    player: { name: '', look: { hair: 'short', skin: 1, shirt: 0 }, ...yard.door, energy: energyRules.max, ateDay: 0 },
    clock: { day: 1, minute: timeRules.wakeMinute },
    money: startRules.money,
    plants: startRules.plants.map((plant, i) => ({
      ...plant, id: i + 1, age: plantRules[plant.kind].daysToBloom, watered: false,
    })),
    hives: [{ ...startRules.hive, ...emptyHive(), id: 1 }],
    bottles: [],
    leftovers: [],
    box: [],
    orders: [],
    owed: 0,
    fruit: 0,
    can: 0,
    decor: [],
    visitor: null,
    lastVisitDay: 0,
    friends: Object.fromEntries(npcIds.map((id) => [id, { points: 0, talkedDay: 0, giftDay: 0 }])) as Record<NpcId, Friend>,
    story: { chapter: 0, step: 0, flags: [], photos: [], offerings: 0, offeredDay: 0, ending: null },
    buildings: [],
    building: null,
    stats: { sold: 0, earned: 0, types: [] },
  };
}

/** The parts of a hive that are the same for every new one. */
export const emptyHive = () => ({ takenTodayMl: 0, sources: {}, guardDays: 0, slowed: false, roomy: false });

/** What this chapter costs and allows. Free play keeps the last chapter's limits. */
export const limits = ({ story }: GameState): { cost: number; plants: number; hives: number } =>
  chapterRules[Math.min(story.chapter, chapterRules.length - 1)]!;

export const hasFlag = (state: GameState, flag: FlagId): boolean => state.story.flags.includes(flag);
export function setFlag(state: GameState, flag: FlagId): void {
  if (!hasFlag(state, flag)) state.story.flags.push(flag);
}

export const nextId = (items: readonly { id: number }[]): number =>
  Math.max(0, ...items.map((item) => item.id)) + 1;

export const inGrove = ({ x, z }: { x: number; z: number }): boolean =>
  x >= grove.left && x <= grove.right && z >= grove.north && z <= grove.south;

const inYard = ({ x, z }: { x: number; z: number }): boolean => Math.max(Math.abs(x), Math.abs(z)) + 0.5 <= yard.halfSize;

/** Rubbish still lying in the yard. It is all gone after the Prologue. */
export const junkLeft = (state: GameState): { flag: FlagId; x: number; z: number }[] =>
  state.story.chapter > 0 ? [] : places.junk
    .map((spot, i) => ({ ...spot, flag: `junk${i + 1}` as FlagId }))
    .filter(({ flag }) => !hasFlag(state, flag));

/** Each plant and each hive uses one tile. Buildings, trees and rubbish are in the way too. */
export const isTileUsed = (state: GameState, x: number, z: number): boolean =>
  !(inYard({ x, z }) || (state.buildings.includes('boardwalk') && inGrove({ x, z })))
  || (x === yard.nekJah.x && z === yard.nekJah.z)
  || junkLeft(state).some((junk) => junk.x === x && junk.z === z)
  || solids.some((box) => Math.abs(x - box.x) < (box.width + 1) / 2 && Math.abs(z - box.z) < (box.depth + 1) / 2)
  || [...state.plants, ...state.hives].some((item) => item.x === x && item.z === z);
