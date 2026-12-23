/** Builds everything that stands still: land, trees, houses and the things the story leaves about. */
import type { Group } from 'three';
import { child } from '../data/looks.ts';
import { visitorRules } from '../data/rules.ts';
import type { BuildingId } from '../data/village.ts';
import { areas, buildings, decorSpots, places, villageSolids } from '../data/village.ts';
import { palette as c } from '../data/view.ts';
import { yard } from '../data/yard.ts';
import type { GameState } from '../sim/state.ts';
import { hasFlag } from '../sim/state.ts';
import { currentStep } from '../sim/story.ts';
import { spots } from '../sim/world.ts';
import type { Kit } from './kit.ts';
import { createKit } from './kit.ts';
import {
  boardwalk, bridge, collectionBox, decorModels, doorMat, fence, flagpole, house, kampungHouse, lampPost, orderBoard, signPost,
  stall, timberPile, warungFront,
} from './models/buildings.ts';
import { bananaPlant, bush, clue, coconutPalm, grassTuft, junk, motherTree, shadeTree, stone } from './models/nature.ts';
import { person } from './models/people.ts';

/** True where a tree would stand on a path, in water or in front of something. */
function isTaken(x: number, z: number, room: number): boolean {
  const { river } = places;
  if (Math.abs(z - river.z) < river.depth / 2 + 1 && Math.abs(x - river.x) < river.width / 2) return true;
  // More room to the south, so crowns do not cover the place from the camera.
  if (areas.some((area) => x > area.left - room && x < area.right + room && z > area.north - room && z < area.south + room + 4)) return true;
  return villageSolids.some((box) => Math.abs(x - box.x) < box.width / 2 + room && Math.abs(z - box.z) < box.depth / 2 + room);
}

const plain = { line: false } as const;

function land(kit: Kit): void {
  kit.box(c.grass, [320, 0.1, 240], [0, -0.05, 0], plain);
  kit.box(c.grassDark, [yard.halfSize * 2 + 1, 0.02, yard.halfSize * 2 + 1], [0, 0, 0], plain);
  kit.box(c.path, [2, 0.03, 4.4], [0, 0.01, -5.6], plain);
  kit.box(c.path, [6, 0.03, 1.2], [2.6, 0.012, -6], plain);
  // The lane east, with a short path to every door.
  kit.box(c.path, [40, 0.03, 2.4], [31, 0.012, 0], plain);
  for (const { boxes } of Object.values(buildings)) {
    for (const box of boxes) if (box.z < 0) kit.box(c.path, [1.4, 0.03, 5], [box.x, 0.014, -3.5], plain);
  }
  kit.box(c.path, [2, 0.03, 9], [places.bridge.x, 0.013, 5], plain);
  kit.box(c.path, [18, 0.03, 1.8], [33, 0.013, 25.5], plain);
  kit.box(c.path, [2, 0.03, 4], [places.bridge.x, 0.014, 23.5], plain);
  const { river } = places;
  kit.box(c.soilDry, [river.width, 0.03, river.depth + 1], [river.x, 0.015, river.z], plain);
  kit.box(c.water, [river.width, 0.03, river.depth], [river.x, 0.03, river.z], plain);
  for (let i = 0; i < 26; i++) kit.box(c.white, [0.9, 0.01, 0.06], [-24 + i * 3.3, 0.05, river.z - 1.8 + (i % 4) * 1.2], plain);
  // West: the forest path, the swamp and the clearing.
  kit.box(c.soilDry, [17, 0.03, 1.7], [-20.5, 0.012, 0], plain);
  kit.tube(c.leafDeep, 8.6, 8.6, 0.02, [-39.5, 0.008, -0.5], { ...plain, sides: 22 });
  kit.tube(c.leafDeep, 5, 5, 0.02, [-34.5, 0.007, 3], { ...plain, sides: 16 });
  for (const [x, z, size] of [[-30, 0, 3.4], [-29.4, -5, 2.8], [-30.4, 5.4, 3], [-29.8, -9.5, 2.4]] as const) {
    kit.tube(c.swamp, size, size, 0.03, [x, 0.02, z], { ...plain, sides: 14, stretch: [0.85, 1, 1] });
  }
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
  for (let n = 0; n < 260; n++) {
    const [x, z] = [((n * 13.37) % 98) - 46.5, ((n * 7.77) % 40) - 11.5];
    if (Math.abs(z - places.river.z) < 3.2) continue;
    const { low: grass } = strip(x, z);
    grass.at(x, 0, z, () => grassTuft(grass), n);
  }

  const south = strip(places.hut.x, places.hut.z);
  south.tall.at(places.hut.x, 0, places.hut.z, () => house(south.tall, { width: places.hut.width, depth: places.hut.depth, wall: c.thatch, roof: c.wood, door: c.bark }, true));
  south.low.at(places.hut.x + 3.4, 0, places.hut.z + 1.5, () => timberPile(south.low), 1.2);

  return [flat.finish({ shadow: true }), ...[...strips.values()].flatMap((kits) => [kits.tall.finish({ tall: true }), kits.low.finish()])];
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
    for (const x of [17, 26.5]) low.at(x, 0, 2, () => lampPost(low));
    low.at(31, 0, -3.6, () => person(low, { shirt: c.schoolBlue, lower: c.bark, hair: 'short', hairColor: '#4A3A30' }), -1.3);
    low.at(18.4, 0, 3, () => person(low, child(c.amber)), 0.6);
  },
  workshop(tall, low, open) {
    const [box] = buildings.workshop.boxes;
    tall.at(box!.x, 0, box!.z, () => house(tall, { ...box!, wall: c.woodPale, roof: c.schoolBlue, door: c.wood }, open));
    low.at(box!.x + 3.6, 0, box!.z + 1.4, () => timberPile(low));
    if (!open) return;
    low.at(38.7, 0, -4, () => person(low, child(c.hibiscus, 'long')), -0.5);
    low.at(36, 0, 2, () => lampPost(low));
    for (const x of [33.8, 40.6]) low.at(x, 0, -5.4, () => bush(low, c.amber));
  },
  bridge(tall, low, open) {
    low.at(places.bridge.x, 0, places.bridge.z, () => bridge(low, open));
    const [shed] = buildings.bridge.boxes;
    tall.at(shed!.x, 0, shed!.z, () => house(tall, { ...shed!, wall: c.riceCream, roof: c.violet, door: c.wood }, open));
    if (!open) return;
    for (const [x, z] of [[41, 23.6], [41.6, 23.9], [41.2, 24.3]] as const) low.box(c.woodPale, [0.5, 0.42, 0.5], [x, 0.21, z]);
    for (const x of [30.5, 35.5]) low.at(x, 0, 24, () => lampPost(low));
    low.at(36.4, 0, 27.4, () => bush(low, c.violet));
    low.at(29.6, 0, 27.6, () => bush(low, c.hibiscus));
  },
  school(tall, low, open) {
    const [box] = buildings.school.boxes;
    tall.at(box!.x, 0, box!.z, () => house(tall, { ...box!, wall: c.white, roof: c.schoolBlue, door: c.amber, rise: 1.4 }, open));
    if (!open) return;
    low.at(50, 0, -5, () => flagpole(low));
    for (const [x, z, shirt, turn] of [[44, 2.6, c.schoolBlue, 1], [45.4, 3.4, c.hibiscus, -1.8], [47.6, 2.8, c.lime, 0.2], [42.6, 3.8, c.white, 2.2]] as const) {
      low.at(x, 0, z, () => person(low, child(shirt, x > 45 ? 'tudung' : 'short', x > 45 ? c.white : '#231A16')), turn);
    }
    low.at(45.5, 0, 1.9, () => lampPost(low));
    for (const x of [42.2, 49.4]) low.at(x, 0, -5.3, () => bush(low, c.violet));
  },
  boardwalk(_tall, low, open) {
    boardwalk(low, open);
  },
};

export function buildVillage(state: GameState, id: BuildingId): Group[] {
  const tall = createKit();
  const low = createKit();
  buildingModels[id](tall, low, state.buildings.includes(id));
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
  if (chapter >= 3) kit.at(40, 0, 4, () => stall(kit));
  for (const id of state.decor) kit.at(decorSpots[id].x, 0, decorSpots[id].z, () => decorModels[id](kit));
  return [kit.finish(), tree.finish({ tall: true })];
}
