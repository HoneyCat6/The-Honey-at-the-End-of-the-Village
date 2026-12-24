/** Builds everything that stands still: land, trees, houses and the things the story leaves about. */
import type { Group } from 'three';
import { visitorRules } from '../data/rules.ts';
import type { BuildingId } from '../data/village.ts';
import { areas, buildings, decorSpots, lamps, places, villageSolids } from '../data/village.ts';
import { palette as c } from '../data/view.ts';
import { yard } from '../data/yard.ts';
import type { GameState } from '../sim/state.ts';
import { hasFlag } from '../sim/state.ts';
import { currentStep } from '../sim/story.ts';
import { spots } from '../sim/world.ts';
import type { Kit } from './kit.ts';
import { createKit } from './kit.ts';
import { toonMaterials } from './toon.ts';
import { spread } from './weather.ts';
import {
  boardwalk, bridge, collectionBox, decorModels, doorMat, fence, flagpole, house, kampungHouse, lampPost, orderBoard, signPost,
  stall, timberPile, warungFront,
} from './models/buildings.ts';
import { bananaPlant, bush, clue, coconutPalm, grassTuft, junk, lilyPad, motherTree, reeds, rock, shadeTree, stone, wildflower } from './models/nature.ts';

/** True where a tree would stand on a path, in water or in front of something. */
function isTaken(x: number, z: number, room: number): boolean {
  const { river } = places;
  if (Math.abs(z - river.z) < river.depth / 2 + 1 && Math.abs(x - river.x) < river.width / 2) return true;
  // More room to the south, so crowns do not cover the place from the camera.
  if (areas.some((area) => x > area.left - room && x < area.right + room && z > area.north - room && z < area.south + room + 4)) return true;
  return villageSolids.some((box) => Math.abs(x - box.x) < box.width / 2 + room && Math.abs(z - box.z) < box.depth / 2 + room);
}

/** True on the lanes and paths, where grass would look out of place. */
function isPath(x: number, z: number): boolean {
  if (x > 10 && x < 52 && Math.abs(z) < 1.7) return true;
  if (x > -34 && x < -11.5 && Math.abs(z) < 1.2) return true;
  if (Math.abs(x - places.bridge.x) < 1.4 && z > 0 && z < 27) return true;
  if (x > 23 && x < 43 && z > 24.2 && z < 26.8) return true;
  if (Math.abs(x) < 1.3 && z > -8 && z < -3) return true;
  if (x > 1 && x < 5.8 && Math.abs(z + 6) < 0.9) return true;
  return villageSolids.some((box) => z < 0 && z > -6.5 && Math.abs(x - box.x) < 1);
}

const plain = { line: false } as const;
type Outline = [number, number][];
const wave = (at: number): number => Math.sin(at * 1.7) * 0.5 + Math.sin(at * 3.9 + 1) * 0.3 + Math.sin(at * 0.6) * 0.4;

/** A soft round shape with an uneven edge. */
function blob(x: number, z: number, size: number, seed: number): Outline {
  return Array.from({ length: 20 }, (_, i) => {
    const turn = (i / 20) * Math.PI * 2;
    const far = size * (1 + 0.16 * Math.sin(turn * 3 + seed) + 0.09 * Math.sin(turn * 5 + seed * 2));
    return [x + Math.sin(turn) * far * 1.25, z + Math.cos(turn) * far * 0.8];
  });
}

/** A lane between two points along x or z, whose sides wander a little. */
function lane([x1, z1]: readonly [number, number], [x2, z2]: readonly [number, number], width: number, grow: number): Outline {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const [dx, dz] = [(x2 - x1) / length, (z2 - z1) / length];
  const steps = Math.ceil(length / 0.3);
  const sides: [Outline, Outline] = [[], []];
  for (let i = 0; i <= steps; i++) {
    const far = -grow + ((length + grow * 2) * i) / steps;
    // Round ends.
    const end = Math.min(1, Math.sqrt(Math.max(0.02, Math.min(far + grow, length + grow - far)) / 0.5));
    sides.forEach((list, side) => {
      const out = (side ? -1 : 1) * (width / 2 + grow + 0.13 * wave(far + x1 + z1 * 3 + side * 7)) * end;
      list.push([x1 + dx * far - dz * out, z1 + dz * far + dx * out]);
    });
  }
  return [...sides[0], ...sides[1].reverse()];
}

const { bridge: crossing } = places;
const lanes: { from: readonly [number, number]; to: readonly [number, number]; width: number }[] = [
  { from: [0, -8], to: [0, -3.4], width: 1.9 },
  { from: [0, -6], to: [5.4, -6], width: 1.1 },
  { from: [11.4, 0], to: [51, 0], width: 2.5 },
  ...Object.values(buildings).flatMap(({ boxes }) => boxes).filter(({ z }) => z < 0)
    .map(({ x }) => ({ from: [x, -6] as const, to: [x, -0.8] as const, width: 1.3 })),
  { from: [crossing.x, 0.8], to: [crossing.x, 9.6], width: 1.9 },
  { from: [24, 25.5], to: [42, 25.5], width: 1.8 },
  { from: [crossing.x, 20.8], to: [crossing.x, 25], width: 1.9 },
  { from: [-12, 0], to: [-28.4, 0], width: 1.7 },
];

function land(kit: Kit): void {
  kit.box(c.grass, [320, 0.1, 240], [0, -0.05, 0], plain);
  // Lighter and darker grass, so the ground is not one flat colour.
  for (let n = 0; n < 120; n++) {
    kit.flat(n % 3 ? c.grassLight : c.grassMid, blob(-46 + spread(n, 0.618) * 100, -14 + spread(n, 0.387) * 46, 0.8 + spread(n, 0.77) * 1.4, n), 0.002 + (n % 5) * 0.0008);
  }
  const half = yard.halfSize + 0.6;
  const edge: Outline = [];
  for (const [ax, az, dx, dz] of [[-half, -half, 1, 0], [half, -half, 0, 1], [half, half, -1, 0], [-half, half, 0, -1]] as const) {
    for (let far = 0; far < half * 2; far += 0.5) edge.push([ax + dx * far + dz * 0.2 * wave(far), az + dz * far - dx * 0.2 * wave(far)]);
  }
  kit.flat(c.grassDark, edge, 0.009);
  for (let n = 0; n < 16; n++) {
    kit.flat(c.grassYard, blob(-10 + spread(n, 0.618) * 20, -6 + spread(n, 0.387) * 16, 0.8 + spread(n, 0.77), n), 0.0115 + (n % 3) * 0.0006);
  }
  // First every rim, then every lane, so lanes join without a line across.
  for (const { from, to, width } of lanes) kit.flat(c.pathEdge, lane(from, to, width, 0.13), 0.016);
  lanes.forEach(({ from, to, width }, i) => {
    kit.flat(c.path, lane(from, to, width, 0), 0.021 + i * 0.0002);
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    for (let n = 0; n < length * 1.5; n++) {
      const part = 0.05 + 0.9 * spread(n + i, 0.618);
      const off = (spread(n, 0.387) - 0.5) * width * 0.75;
      const [x, z] = [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
      kit.flat(c.pathStone, blob(from[0] === to[0] ? x + off : x, from[0] === to[0] ? z : z + off, 0.04 + spread(n, 0.77) * 0.07, n).filter((_, k) => k % 3 === 0), 0.0245);
    }
  });
  const { river } = places;
  kit.box(c.soilDry, [river.width, 0.03, river.depth + 1], [river.x, 0.015, river.z], plain);
  // West: the clearing around the mother tree.
  kit.flat(c.leafDeep, blob(-39.5, -0.5, 8.2, 2), 0.0075);
  kit.flat(c.leafDeep, blob(-34.5, 3, 4.6, 5), 0.0068);
}

const ponds = [[-30, 0, 3.4], [-29.4, -5, 2.8], [-30.4, 5.4, 3], [-29.8, -9.5, 2.4]] as const;

/** Water has its own moving pattern, so it is kept apart from the land. */
function waters(): Group[] {
  const { river } = places;
  const flowing = createKit();
  flowing.box(c.water, [river.width, 0.03, river.depth], [river.x, 0.03, river.z], plain);
  const quiet = createKit();
  for (const [x, z, size] of ponds) quiet.tube(c.swamp, size, size, 0.03, [x, 0.02, z], { ...plain, sides: 14, stretch: [0.85, 1, 1] });
  return [flowing.finish({ material: toonMaterials.river }), quiet.finish({ material: toonMaterials.swamp })];
}

function yardProps(kit: Kit): void {
  kit.at(yard.collectionBox.x, 0, yard.collectionBox.z, () => collectionBox(kit));
  kit.at(yard.door.x, 0, yard.door.z, () => doorMat(kit));
  const edge = yard.halfSize + 0.3;
  const side = edge - 2;
  kit.at(-edge, 0, edge, () => fence(kit, edge * 2));
  // A gap in the middle of the east and west fences is the way out.
  for (const x of [-edge, edge]) for (const z of [edge, -2]) kit.at(x, 0, z, () => fence(kit, side), Math.PI / 2);
  for (const [x, z, flower] of [[-5, -7.6, c.hibiscus], [-6.2, -7.8, c.amber], [6.6, -8.4, c.hibiscus], [-11, -9, c.violet], [11, 10.6, c.amber], [-11.2, 11, c.hibiscus]] as const) {
    kit.at(x, 0, z, () => bush(kit, flower));
  }
}

/** The parts that never change. Split into strips, so what is off screen costs nothing. */
export function buildLand(): Group[] {
  const flat = createKit();
  land(flat);
  const strips = new Map<string, { tall: Kit; low: Kit }>();
  const strip = (x: number, z: number) => {
    const key = `${Math.floor(x / 22)},${z > 11 ? 1 : 0}`;
    if (!strips.has(key)) strips.set(key, { tall: createKit(), low: createKit() });
    return strips.get(key)!;
  };
  const tree = (x: number, z: number, i: number, size = 1) => {
    const { tall } = strip(x, z);
    tall.at(x, 0, z, () => (i % 7 === 0 ? coconutPalm(tall, i % 2 ? 1 : -1) : i % 7 === 3 ? bananaPlant(tall) : shadeTree(tall, i % 3)), i * 1.3, size);
  };

  yard.trees.forEach(({ x, z }, i) => tree(x, z, i % 3 === 1 ? 7 * (i + 1) : i * 7 + 1));
  const { tall, low } = strip(0, 0);
  tall.at(yard.house.x, 0, yard.house.z, () => kampungHouse(tall));
  yardProps(low);

  // The rest of the trees stand on a loose grid, wherever nobody needs to walk.
  let i = 0;
  for (let x = -62; x <= 66; x += 4.6) {
    for (let z = -24; z <= 40; z += 4.6) {
      i += 1;
      const at = { x: x + ((i * 1.7) % 2.4) - 1.2, z: z + ((i * 2.9) % 2.4) - 1.2 };
      // Thick in the forest, thin around the village.
      if (at.x > -13 && i % 3 === 0) continue;
      if (!isTaken(at.x, at.z, 1.7)) tree(at.x, at.z, i, 0.95 + (i % 4) * 0.13);
    }
  }
  const { river } = places;
  for (let n = 0; n < 440; n++) {
    const [x, z] = [((n * 13.37) % 98) - 46.5, ((n * 7.77) % 40) - 11.5];
    if (Math.abs(z - river.z) < 3.2 || isPath(x, z)) continue;
    if (ponds.some(([left, top, size]) => Math.hypot(x - left, z - top) < size + 0.2)) continue;
    // The yard stays tidy, because plants and hives go there.
    const inYard = Math.max(Math.abs(x), Math.abs(z)) < yard.halfSize;
    if (inYard && n % 3 > 0) continue;
    const { low: grass } = strip(x, z);
    const flower = [c.white, c.amber, c.violet][Math.floor(n / 6) % 3]!;
    grass.at(x, 0, z, () => (n % 6 === 1 ? wildflower(grass, flower) : grassTuft(grass)), n);
  }
  // Reeds and rocks at the river, but not under the bridge.
  for (let n = 0; n < 60; n++) {
    const x = -24 + n * 1.4 + spread(n, 0.618);
    const side = n % 2 ? 1 : -1;
    if (Math.abs(x - places.bridge.x) < 2.2) continue;
    const { low: bank } = strip(x, side < 0 ? 0 : 20);
    bank.at(x, 0, river.z + side * (river.depth / 2 + 0.05 + spread(n, 0.37) * 0.25), () => (n % 5 === 2 ? rock(bank, 0.28 + spread(n, 0.77) * 0.2) : reeds(bank)), n);
    if (n % 7 === 3) bank.at(x, 0, river.z + side * 1.3, () => rock(bank, 0.35));
  }
  ponds.forEach(([x, z, size], pond) => {
    const { low: swamp } = strip(x, z);
    for (let n = 0; n < 6; n++) {
      const angle = n * 1.1 + pond;
      const far = size * (0.4 + 0.25 * (n % 2));
      const at = { x: x + Math.cos(angle) * far * 0.85, z: z + Math.sin(angle) * far };
      if (Math.abs(at.z) > 1.6) swamp.at(at.x, 0, at.z, () => lilyPad(swamp, n % 3 === 0), angle);
    }
  });

  const south = strip(places.hut.x, places.hut.z);
  south.tall.at(places.hut.x, 0, places.hut.z, () => house(south.tall, { width: places.hut.width, depth: places.hut.depth, wall: c.thatch, roof: c.wood, door: c.bark }, true));
  south.low.at(places.hut.x + 3.4, 0, places.hut.z + 1.5, () => timberPile(south.low), 1.2);

  return [flat.finish({ shadow: true }), ...waters(), ...[...strips.values()].flatMap((kits) => [kits.tall.finish({ tall: true }), kits.low.finish()])];
}

/** One repaired or broken building, with the people and flowers it brings back. */
const buildingModels: Record<BuildingId, (tall: Kit, low: Kit, open: boolean) => void> = {
  hall(tall, low, open) {
    const [hall, warung] = buildings.hall.boxes as [typeof buildings.hall.boxes[0], typeof buildings.hall.boxes[0]];
    tall.at(hall.x, 0, hall.z, () => house(tall, { ...hall, wall: c.riceCream, roof: c.forestTeal, rise: 1.6 }, open));
    tall.at(warung.x, 0, warung.z, () => {
      house(tall, { ...warung, wall: c.woodLight, roof: c.roof }, open);
      if (open) warungFront(tall);
    });
    if (!open) return;
    for (const x of [15.6, 24.2]) low.at(x, 0, -5.3, () => bush(low, c.hibiscus));
  },
  workshop(tall, low, open) {
    const [box] = buildings.workshop.boxes;
    tall.at(box!.x, 0, box!.z, () => house(tall, { ...box!, wall: c.woodPale, roof: c.schoolBlue, door: c.wood }, open));
    low.at(box!.x + 3.6, 0, box!.z + 1.4, () => timberPile(low));
    if (!open) return;
    for (const x of [33.8, 40.6]) low.at(x, 0, -5.4, () => bush(low, c.amber));
  },
  bridge(tall, low, open) {
    low.at(places.bridge.x, 0, places.bridge.z, () => bridge(low, open));
    const [shed] = buildings.bridge.boxes;
    tall.at(shed!.x, 0, shed!.z, () => house(tall, { ...shed!, wall: c.riceCream, roof: c.violet, door: c.wood }, open));
    if (!open) return;
    for (const [x, z] of [[41, 23.6], [41.6, 23.9], [41.2, 24.3]] as const) low.box(c.woodPale, [0.5, 0.42, 0.5], [x, 0.21, z]);
    low.at(36.4, 0, 27.4, () => bush(low, c.violet));
    low.at(29.6, 0, 27.6, () => bush(low, c.hibiscus));
  },
  school(tall, low, open) {
    const [box] = buildings.school.boxes;
    tall.at(box!.x, 0, box!.z, () => house(tall, { ...box!, wall: c.white, roof: c.schoolBlue, door: c.amber, rise: 1.4 }, open));
    if (!open) return;
    low.at(50, 0, -5, () => flagpole(low));
    for (const x of [42.2, 49.4]) low.at(x, 0, -5.3, () => bush(low, c.violet));
  },
  boardwalk(_tall, low, open) {
    boardwalk(low, open);
  },
};

export function buildVillage(state: GameState, id: BuildingId): Group[] {
  const tall = createKit();
  const low = createKit();
  const open = state.buildings.includes(id);
  buildingModels[id](tall, low, open);
  if (open) for (const lamp of lamps) if (lamp.building === id) low.at(lamp.x, 0, lamp.z, () => lampPost(low));
  return [tall.finish({ tall: true }), low.finish()];
}

/** Small things that come and go with the story. Rebuilt when `propsKey` changes. */
export function propsKey(state: GameState): string {
  const { story, orders, building, decor, buildings: open } = state;
  return JSON.stringify([story, orders.length, building, decor, open.length, currentStep(state)?.id, state.clock.day]);
}

export function buildProps(state: GameState): Group[] {
  const kit = createKit();
  const tree = createKit();
  const home = hasFlag(state, 'finale');
  tree.at(places.motherTree.x, 0, places.motherTree.z, () => motherTree(tree, home));
  for (const spot of spots(state)) {
    kit.at(spot.x, 0, spot.z, () => {
      if (spot.kind === 'junk') junk(kit, Number(spot.flag.slice(-1)));
      if (spot.kind === 'clue') clue(kit, Number(spot.flag.slice(-1)) - 1);
      if (spot.kind === 'site') signPost(kit, state.building !== null);
    });
  }
  const { chapter } = state.story;
  if (chapter >= 1) kit.at(places.board.x, 0, places.board.z, () => orderBoard(kit, Math.min(3, state.orders.filter((order) => !order.parcel).length)));
  if (chapter >= 4) kit.at(places.stone.x, 0, places.stone.z, () => stone(kit, state.story.offeredDay === state.clock.day || state.story.offerings >= visitorRules.offerings));
  else kit.at(-yard.halfSize - 0.3, 0, 2, () => fence(kit, 4), Math.PI / 2); // the forest gate is shut
  if (chapter >= 3) kit.at(places.stall.x, 0, places.stall.z, () => stall(kit));
  for (const id of state.decor) kit.at(decorSpots[id].x, 0, decorSpots[id].z, () => decorModels[id](kit));
  return [kit.finish(), tree.finish({ tall: true })];
}
