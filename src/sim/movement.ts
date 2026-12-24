import { bodyRules, orderRules, playerRules } from '../data/rules.ts';
import type { Box } from '../data/yard.ts';
import { yard } from '../data/yard.ts';
import { areas, lamps, npcIds, npcs, places, townsfolk, villageSolids } from '../data/village.ts';
import { isHere } from './friends.ts';
import type { GameState } from './state.ts';
import { npcSpot } from './world.ts';

export interface Point {
  x: number;
  z: number;
}

const { radius, speed, easeSeconds } = playerRules;
/** Absorbs floating point noise, so standing right against a wall counts as standing free. */
const tiny = 1e-6;

/** Parts of the world open as buildings are repaired. */
export const isOpen = ({ buildings, story }: GameState, { building, chapter = 0 }: (typeof areas)[number]): boolean =>
  story.chapter >= chapter && (!building || buildings.includes(building));

const inArea = (state: GameState, { x, z }: Point, size: number): boolean =>
  areas.some((area) => x >= area.left + size - tiny && x <= area.right - size + tiny
    && z >= area.north + size - tiny && z <= area.south - size + tiny && isOpen(state, area));

/** How far a round body is inside something, and the way out. Below 0 there is a gap. */
interface Overlap extends Point {
  depth: number;
}
type Obstacle = (at: Point, size: number) => Overlap;

/** Trunks and people are round, so a body slides around them. */
const round = (centre: Point, own: number): Obstacle => (at, size) => {
  const [x, z] = [at.x - centre.x, at.z - centre.z];
  const far = Math.hypot(x, z);
  return far === 0 ? { x: 0, z: 1, depth: own + size } : { x: x / far, z: z / far, depth: own + size - far };
};

/** Measured from the nearest point of the box, so its corners are smooth to walk around. */
const square = (box: Box): Obstacle => (at, size) => {
  const [x, z] = [at.x - box.x, at.z - box.z];
  const [overX, overZ] = [Math.abs(x) - box.width / 2, Math.abs(z) - box.depth / 2];
  if (overX > 0 && overZ > 0) {
    const far = Math.hypot(overX, overZ);
    return { x: (Math.sign(x) * overX) / far, z: (Math.sign(z) * overZ) / far, depth: size - far };
  }
  return overX > overZ ? { x: Math.sign(x), z: 0, depth: size - overX } : { x: 0, z: Math.sign(z) || 1, depth: size - overZ };
};

const still: readonly Obstacle[] = [
  ...[yard.house, yard.collectionBox, ...villageSolids].map(square),
  ...yard.trees.map((tree) => round(tree, yard.trunkSize / 2)),
];

const board = square({ ...places.board, width: 1.7, depth: 0.2 });
const stall = square(places.stall);

const obstacles = (state: GameState): Obstacle[] => [
  ...still,
  ...(state.story.chapter >= orderRules.fromChapter ? [board] : []),
  ...(state.story.chapter >= npcs.zul.arrives ? [stall] : []),
  ...lamps.filter(({ building }) => state.buildings.includes(building)).map((lamp) => round(lamp, bodyRules.post)),
  ...npcIds.filter((id) => isHere(state, id)).map((id) => round(npcSpot(state, id), bodyRules.person)),
  ...townsfolk.filter(({ building }) => state.buildings.includes(building))
    .map((person) => round(person, bodyRules.person * (person.look.size ?? 1))),
];

/**
 * Moves a round body and returns where it ends up. What stands in the way pushes it out sideways,
 * so it slides along. Something it already overlaps, because a person moved there overnight, only
 * stops it from going deeper, so nobody can get stuck.
 */
export function slide(state: GameState, from: Point, move: Point, size: number): Point {
  const things = obstacles(state);
  const parts = Math.max(1, Math.ceil(Math.hypot(move.x, move.z) / size)); // so a slow frame cannot jump through a trunk
  let at = { x: from.x, z: from.z };
  for (let i = 0; i < parts; i++) {
    const allowed = things.map((thing) => Math.max(0, thing(at, size).depth));
    const attempt = (x: number, z: number): Point | undefined => {
      const to = { x: at.x + x / parts, z: at.z + z / parts };
      // Twice, because leaving one thing can push into its neighbour.
      for (let turn = 0; turn < 2; turn++) {
        things.forEach((thing, n) => {
          const out = thing(to, size);
          const push = out.depth - allowed[n]!;
          if (push <= 0) return;
          to.x += out.x * push;
          to.z += out.z * push;
        });
      }
      const free = things.every((thing, n) => thing(to, size).depth <= allowed[n]! + tiny);
      return free && inArea(state, to, size) ? to : undefined;
    };
    at = attempt(move.x, move.z) ?? attempt(move.x, 0) ?? attempt(0, move.z) ?? at;
  }
  return at;
}

export const canStand = (state: GameState, x: number, z: number): boolean =>
  inArea(state, { x, z }, radius) && obstacles(state).every((thing) => thing({ x, z }, radius).depth <= tiny);

/**
 * Walks in a direction. A length above 1 is cut to 1, so diagonals are not faster; a shorter one
 * walks slower, for the joystick.
 */
export function movePlayer(state: GameState, direction: Point, seconds: number): void {
  const length = Math.hypot(direction.x, direction.z);
  if (length === 0) return;
  const step = (speed * seconds) / Math.max(1, length);
  Object.assign(state.player, slide(state, state.player, { x: direction.x * step, z: direction.z * step }, radius));
}

/** Walks with a little weight: `velocity`, in tiles a second, catches up with the direction and is changed in place. */
export function walk(state: GameState, velocity: Point, direction: Point, seconds: number): void {
  const length = Math.max(1, Math.hypot(direction.x, direction.z));
  const change = { x: (direction.x / length) * speed - velocity.x, z: (direction.z / length) * speed - velocity.z };
  const part = Math.min(1, ((speed / easeSeconds) * seconds) / (Math.hypot(change.x, change.z) || 1));
  velocity.x += change.x * part;
  velocity.z += change.z * part;
  const { x, z } = state.player;
  movePlayer(state, { x: velocity.x / speed, z: velocity.z / speed }, seconds);
  // Whatever stopped the player also stops the speed, so it does not build up against a wall.
  velocity.x = (state.player.x - x) / seconds;
  velocity.z = (state.player.z - z) / seconds;
}
