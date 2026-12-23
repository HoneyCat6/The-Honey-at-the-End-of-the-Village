import { describe, expect, it } from 'vitest';
import { yard } from '../../../src/data/yard.ts';
import { canStand, movePlayer } from '../../../src/sim/movement.ts';
import { newGame } from '../../../src/sim/state.ts';

const directions = Array.from({ length: 16 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 8), z: Math.sin((i * Math.PI) / 8) }));

describe('F1 movement', () => {
  it('walks at the same speed in every direction', () => {
    for (const direction of [...directions, { x: 1, z: 1 }]) {
      const state = newGame();
      Object.assign(state.player, { x: 0, z: 2 });
      movePlayer(state, direction, 0.5);
      expect(Math.hypot(state.player.x, state.player.z - 2)).toBeCloseTo(2);
    }
  });

  it('never enters a building, a tree or leaves the yard, even in slow frames', () => {
    for (const seconds of [1 / 30, 0.5]) {
      for (const direction of directions) {
        const state = newGame();
        for (let i = 0; i < 300; i++) {
          movePlayer(state, directions[(directions.indexOf(direction) + Math.floor(i / 40) * 5) % 16]!, seconds);
          expect(canStand(state, state.player.x, state.player.z)).toBe(true);
        }
      }
    }
  });

  it('can reach every open tile in the yard from the door', () => {
    const key = (x: number, z: number) => `${x},${z}`;
    const start: { x: number; z: number } = { x: yard.door.x, z: Math.ceil(yard.door.z) };
    const seen = new Set([key(start.x, start.z)]);
    const queue = [start];
    for (let tile = queue.pop(); tile; tile = queue.pop()) {
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const state = newGame();
        Object.assign(state.player, tile);
        movePlayer(state, { x: dx, z: dz }, 0.25);
        const next = { x: tile.x + dx, z: tile.z + dz };
        const arrived = Math.hypot(state.player.x - next.x, state.player.z - next.z) < 0.01;
        if (!arrived || seen.has(key(next.x, next.z))) continue;
        seen.add(key(next.x, next.z));
        queue.push(next);
      }
    }
    for (let x = -11; x <= 11; x++) {
      for (let z = -11; z <= 11; z++) expect(seen.has(key(x, z)), `tile ${x},${z}`).toBe(canStand(newGame(), x, z));
    }
  });

  it('slides along a wall instead of sticking', () => {
    const state = newGame();
    movePlayer(state, { x: 0.7, z: -0.7 }, 0.5);
    expect(state.player.x).toBeGreaterThan(1);
  });
});
