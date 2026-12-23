/** Every game number, in one place. The section numbers point to PRD.md. */

export type PlantKind = 'airMata' | 'belimbing' | 'rambutan' | 'gelam' | 'senduduk';
export type Grade = 'A' | 'B' | 'C';
export type SeasonId = 'kemarau' | 'bunga' | 'tengkujuh';

interface PlantRule {
  cost: number;
  daysToBloom: number;
  nectar: number;
  /** First chapter it can be bought in. 0 is the Prologue. */
  fromChapter: number;
}

/** 6.2 */
export const plantRules: Record<PlantKind, PlantRule> = {
  airMata: { cost: 8, daysToBloom: 2, nectar: 2, fromChapter: 0 },
  belimbing: { cost: 20, daysToBloom: 3, nectar: 3, fromChapter: 0 },
  rambutan: { cost: 35, daysToBloom: 4, nectar: 4, fromChapter: 1 },
  gelam: { cost: 60, daysToBloom: 5, nectar: 6, fromChapter: 2 },
  senduduk: { cost: 30, daysToBloom: 3, nectar: 3, fromChapter: 3 },
};

/** 6.1. Minutes are game minutes since midnight. */
export const timeRules = {
  wakeMinute: 6 * 60,
  midnightMinute: 24 * 60,
  gameMinutesPerSecond: 1.5,
} as const;

/** 6.1 */
export const energyRules = {
  max: 100,
  afterMidnight: 70,
  dig: 4,
  plant: 2,
  water: 2,
  harvest: 6,
} as const;

interface SeasonRule {
  nectar: number;
  price: number;
  /** Plants need water every this many days. 0 means rain does it. */
  waterEvery: number;
}

/** 6.1, in the order they come round. */
export const seasonDays = 8;
export const seasonOrder: readonly SeasonId[] = ['kemarau', 'bunga', 'tengkujuh'];
export const seasonRules: Record<SeasonId, SeasonRule> = {
  kemarau: { nectar: 1, price: 1, waterEvery: 1 },
  bunga: { nectar: 1.25, price: 0.9, waterEvery: 2 },
  tengkujuh: { nectar: 0.6, price: 1.35, waterEvery: 0 },
};

/** 6.3 and 6.9 */
export const hiveRules = {
  range: 5,
  minStrength: 1,
  maxStrength: 5,
  nectarPerStrength: 4,
  mlPerNectar: 10,
  storageMlPerStrength: 100,
  growth: 0.25,
  growthNeedsFill: 0.7,
  safeHarvestShare: 0.7,
  overHarvestLoss: 1,
  newHiveCost: 40,
  splitNeedsStrength: 3,
  splitLoss: 1,
  newHiveStrength: 1,
} as const;

/** 6.3 */
export const honeyRules = {
  bottleMl: 100,
  singleShare: 0.6,
  rimbaKinds: 3,
  rimbaMaxShare: 0.45,
} as const;

/** 6.3 and 6.5, in RM. */
export const priceRules = {
  base: { A: 28, B: 22, C: 16 } satisfies Record<Grade, number>,
  single: 1.15,
  rimba: 1.25,
  campur: 1,
  order: 1.25,
} as const;

/** 4.3 and 6.8. Index is the chapter; 0 is the Prologue. */
export const chapterRules: readonly { cost: number; plants: number; hives: number }[] = [
  { cost: 0, plants: 12, hives: 3 },
  { cost: 80, plants: 12, hives: 3 },
  { cost: 350, plants: 20, hives: 5 },
  { cost: 800, plants: 30, hives: 8 },
  { cost: 1600, plants: 40, hives: 11 },
  { cost: 2800, plants: 50, hives: 14 },
];

/** 6.0. Close enough to the door to be on screen when a new game starts. */
export const startRules: {
  money: number;
  hive: { x: number; z: number; strength: number; storedMl: number };
  plants: readonly { kind: PlantKind; x: number; z: number }[];
} = {
  money: 50,
  hive: { x: 0, z: -3, strength: 2, storedMl: 150 },
  plants: [
    { kind: 'airMata', x: 1, z: -3 },
    { kind: 'belimbing', x: 0, z: -2 },
    { kind: 'belimbing', x: -1, z: -3 },
  ],
};

/** Walking speed is in tiles per second; the rest is in tiles. */
export const playerRules = {
  speed: 4,
  radius: 0.35,
  /** How far in front of the player a tool works. */
  reach: 1,
  /** How close that point must be to a plant, hive, door or box. */
  aim: 1.1,
} as const;

/** 6.4. Distances are shares of the hive's width. */
export const minigameRules = {
  seconds: 20,
  pots: 10,
  brood: 4,
  /** The hive is a grid of cells, each with at most one pot or brood, so there is always a path. */
  gridSize: 4,
  jitter: 0.012,
  cellRadius: 0.075,
  nozzleRadius: 0.025,
  nozzleSpeed: 0.55,
  secondsPerPot: 0.45,
  careful: 1,
  skipGrade: 'B' satisfies Grade,
} as const;

/** 9.2 and 9.3 */
export const gameLoopRules = { updatesPerSecond: 30, maxFrameSeconds: 0.5 } as const;
export const saveRules = { slots: 3, autosaveSeconds: 60, maxImportBytes: 200 * 1024 } as const;

/** 6.1: the first release stays in Kemarau. */
export const releaseRules = { seasons: false } as const;
