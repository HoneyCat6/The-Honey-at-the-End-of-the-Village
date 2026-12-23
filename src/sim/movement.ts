import { playerRules } from '../data/rules.ts';
import type { Box } from '../data/yard.ts';
import { solids } from '../data/yard.ts';
import { areas, villageSolids } from '../data/village.ts';
import type { GameState } from './state.ts';

const { radius, speed } = playerRules;

const hits = (x: number, z: number, box: Box): boolean =>
  Math.abs(x - box.x) < box.width / 2 + radius && Math.abs(z - box.z) < box.depth / 2 + radius;

/** Parts of the world open as buildings are repaired. */
export const isOpen = ({ buildings, story }: GameState, { building, chapter = 0 }: (typeof areas)[number]): boolean =>
  story.chapter >= chapter && (!building || buildings.includes(building));

export const canStand = (state: GameState, x: number, z: number): boolean =>
  areas.some((area) => x >= area.left + radius && x <= area.right - radius
    && z >= area.north + radius && z <= area.south - radius && isOpen(state, area))
  && !solids.some((box) => hits(x, z, box)) && !villageSolids.some((box) => hits(x, z, box));

/**
 * Walks in a direction. A length above 1 is cut to 1, so diagonals are not faster; a shorter one
 * walks slower, for the joystick. Each axis moves alone, so the player slides along walls.
 */
export function movePlayer(state: GameState, direction: { x: number; z: number }, seconds: number): void {
  const length = Math.hypot(direction.x, direction.z);
  if (length === 0) return;
  const step = (speed * seconds) / Math.max(1, length);
  // Short steps, so a slow frame cannot jump through a thin trunk.
  const steps = Math.ceil((step * length) / radius);
  for (let i = 0; i < steps; i++) {
    const x = state.player.x + (direction.x * step) / steps;
    if (canStand(state, x, state.player.z)) state.player.x = x;
    const z = state.player.z + (direction.z * step) / steps;
    if (canStand(state, state.player.x, z)) state.player.z = z;
  }
}
