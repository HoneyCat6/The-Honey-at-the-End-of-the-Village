/** People, buildings and places outside the yard. North is -z, and every building faces +z. */
import type { Look } from './looks.ts';
import { child } from './looks.ts';
import type { DecorId, PlantKind } from './rules.ts';
import type { Box } from './yard.ts';
import { palette as c } from './view.ts';
import { yard } from './yard.ts';

export const npcIds = ['nekjah', 'kakyam', 'ravi', 'meiling', 'suria', 'paksumat', 'zul'] as const;
export type NpcId = (typeof npcIds)[number];
export const buildingIds = ['hall', 'workshop', 'bridge', 'school', 'boardwalk'] as const;
export type BuildingId = (typeof buildingIds)[number];

export interface Spot {
  x: number;
  z: number;
}

interface Npc {
  /** First chapter they are in the village. */
  arrives: number;
  favourite: PlantKind | 'rimba' | 'campur';
  at: Spot;
  /** Where they stand once this building is open. */
  after?: { building: BuildingId; at: Spot };
}

export const npcs: Record<NpcId, Npc> = {
  nekjah: { arrives: 0, favourite: 'airMata', at: yard.nekJah },
  kakyam: { arrives: 1, favourite: 'belimbing', at: { x: 24, z: -3 }, after: { building: 'hall', at: { x: 29, z: -4.8 } } },
  ravi: { arrives: 2, favourite: 'rambutan', at: { x: 34, z: -3 }, after: { building: 'workshop', at: { x: 37, z: -4.8 } } },
  meiling: { arrives: 3, favourite: 'senduduk', at: { x: 21, z: -4 }, after: { building: 'bridge', at: { x: 39, z: 24.4 } } },
  suria: { arrives: 4, favourite: 'gelam', at: { x: 42, z: -3 }, after: { building: 'school', at: { x: 46, z: -4.8 } } },
  paksumat: { arrives: 0, favourite: 'rimba', at: { x: 27, z: 24.4 } },
  zul: { arrives: 3, favourite: 'campur', at: { x: 40, z: 3 } },
};

/** `chapter` is also the place in chapterRules that holds the price. `sign` is where the player pays. */
export const buildings: Record<BuildingId, { chapter: number; boxes: Box[]; sign: Spot }> = {
  // The hall's roof and the warung open together (PRD 4.3).
  hall: { chapter: 1, boxes: [{ x: 20, z: -8, width: 7, depth: 4 }, { x: 29, z: -8, width: 5, depth: 4 }], sign: { x: 20, z: -5 } },
  workshop: { chapter: 2, boxes: [{ x: 37, z: -8, width: 5, depth: 4 }], sign: { x: 35.5, z: -5 } },
  bridge: { chapter: 3, boxes: [{ x: 39, z: 21.5, width: 5, depth: 3 }], sign: { x: 31, z: 5 } },
  school: { chapter: 4, boxes: [{ x: 46, z: -8, width: 7, depth: 4 }], sign: { x: 44, z: -5 } },
  boardwalk: { chapter: 5, boxes: [], sign: { x: -26, z: -1.4 } },
};

export const places = {
  board: { x: 25, z: -5 },
  hut: { x: 27, z: 21.5, width: 5, depth: 3 },
  /** Zul's table, from Chapter 3. */
  stall: { x: 40, z: 4, width: 1.8, depth: 0.8 },
  shed: { x: 41, z: 24 },
  river: { x: 18, z: 16.5, width: 90, depth: 5 },
  bridge: { x: 33, z: 15, width: 2.4, depth: 12 },
  /** Fruit for Si Bulan goes here. */
  stone: { x: -15, z: -1.4 },
  motherTree: { x: -38, z: -7, width: 3.4, depth: 3 },
  treeSpot: { x: -38, z: -4.4 },
  /** Where Si Bulan waits while the player follows. */
  trail: [{ x: -17, z: 0.6 }, { x: -21, z: -0.8 }, { x: -25, z: 0.8 }],
  bearHome: { x: -18, z: -1.5 },
  /** Where the rattan ball lies each morning. */
  ball: { x: 2.3, z: -4.6 },
  junk: [{ x: -5, z: -4 }, { x: 4, z: -4 }, { x: 5, z: 1 }, { x: -5, z: 2 }, { x: 1, z: 4 }],
  clues: [{ x: 31.5, z: -4.6 }, { x: 18, z: -4.6 }, { x: 47, z: 2.5 }, { x: 16.5, z: 3.5 }],
} as const;

/** Each lights up when its building opens. */
export const lamps: readonly (Spot & { building: BuildingId })[] = [
  { building: 'hall', x: 17, z: 2 }, { building: 'hall', x: 26.5, z: 2 }, { building: 'workshop', x: 36, z: 2 },
  { building: 'bridge', x: 30.5, z: 24 }, { building: 'bridge', x: 35.5, z: 24 }, { building: 'school', x: 45.5, z: 1.9 },
];

/** Families who come home with a building. They have no lines; they make the place lively. */
export const townsfolk: readonly (Spot & { building: BuildingId; turn: number; look: Look; does: 'stand' | 'wave' | 'hop' })[] = [
  { building: 'hall', x: 32.8, z: -4.7, turn: -1.5, look: { shirt: c.schoolBlue, lower: c.bark, hair: 'short', hairColor: '#4A3A30' }, does: 'stand' },
  { building: 'hall', x: 18.4, z: 3, turn: 0.6, look: child(c.amber), does: 'hop' },
  { building: 'workshop', x: 38.7, z: -4, turn: -0.5, look: child(c.hibiscus, 'long'), does: 'wave' },
  { building: 'school', x: 44, z: 2.6, turn: 1, look: child(c.schoolBlue), does: 'hop' },
  { building: 'school', x: 45.4, z: 3.4, turn: -1.8, look: child(c.hibiscus, 'tudung', c.white), does: 'wave' },
  { building: 'school', x: 48, z: 3.2, turn: 0.2, look: child(c.lime, 'tudung', c.white), does: 'hop' },
  { building: 'school', x: 42.6, z: 3.8, turn: 2.2, look: child(c.white), does: 'stand' },
];

/** Where everyone stands in the last scene. */
export const finaleSpots: Record<NpcId, Spot> = {
  nekjah: { x: -39.4, z: -3.4 },
  paksumat: { x: -36.6, z: -3.4 },
  kakyam: { x: -41.2, z: -2.2 },
  ravi: { x: -34.8, z: -2.2 },
  meiling: { x: -42.4, z: -0.6 },
  suria: { x: -33.6, z: -0.6 },
  zul: { x: -41, z: 1 },
};

interface Area {
  left: number;
  right: number;
  north: number;
  south: number;
  /** Closed until this building is open, or this chapter begins. */
  building?: BuildingId;
  chapter?: number;
}

/** The player can walk wherever at least one of these reaches. Neighbours overlap, so there are no gaps. */
export const areas: readonly Area[] = [
  { left: -yard.halfSize, right: yard.halfSize, north: -yard.halfSize, south: yard.halfSize },
  { left: 11, right: 16, north: -2, south: 2 },
  { left: 14, right: 51, north: -5.9, south: 6 },
  { left: 31.8, right: 34.2, north: 5, south: 24, building: 'bridge' },
  { left: 22, right: 44, north: 22.6, south: 29, building: 'bridge' },
  { left: -29, right: -11, north: -2, south: 2, chapter: 4 },
  { left: -33, right: -27, north: -1.3, south: 1.3, building: 'boardwalk' },
  { left: -47, right: -31.5, north: -6, south: 6, building: 'boardwalk' },
];

/** Plants may also go here once the boardwalk is open. */
export const grove = { left: -46, right: -33, north: -4, south: 5 } as const;

/** Bought decorations each have one fixed place, away from the planting rows. */
export const decorSpots: Record<DecorId, Spot> = {
  pasu: { x: -1.6, z: -7.2 },
  bangku: { x: 7.5, z: -7.4 },
  lampu: { x: 2.4, z: -7.2 },
  wau: { x: 10.5, z: -9.5 },
  buaian: { x: -10, z: -8 },
};

/** Everything outside the yard that cannot be walked through. */
export const villageSolids: readonly Box[] = [
  ...Object.values(buildings).flatMap(({ boxes }) => boxes),
  { x: places.hut.x, z: places.hut.z, width: places.hut.width, depth: places.hut.depth },
  { x: places.motherTree.x, z: places.motherTree.z, width: places.motherTree.width, depth: places.motherTree.depth },
];
