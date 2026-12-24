import { describe, expect, it } from 'vitest';
import { ballRules, bodyRules, playerRules } from '../../../src/data/rules.ts';
import { areas, buildingIds, lamps, npcIds, places, townsfolk } from '../../../src/data/village.ts';
import { yard } from '../../../src/data/yard.ts';
import { newBall, stepBall } from '../../../src/sim/ball.ts';
import { canStand, isOpen, movePlayer, walk } from '../../../src/sim/movement.ts';
import type { GameState } from '../../../src/sim/state.ts';
import { newGame } from '../../../src/sim/state.ts';
import { npcSpot, spots } from '../../../src/sim/world.ts';

const tick = 1 / 30;
const none = { x: 0, z: 0 };
const at = (x: number, z: number, change: Partial<GameState> = {}): GameState => {
  const state = Object.assign(newGame(), change);
  Object.assign(state.player, { x, z });
  return state;
};
const wholeVillage = (x: number, z: number): GameState => {
  const state = at(x, z, { buildings: [...buildingIds] });
  state.story.chapter = 6;
  return state;
};

describe('walking with weight', () => {
  it('reaches full speed, then stops, within a moment', () => {
    const state = at(0, 2);
    const velocity = { x: 0, z: 0 };
    walk(state, velocity, { x: 1, z: 0 }, tick);
    expect(velocity.x).toBeGreaterThan(0);
    expect(velocity.x).toBeLessThan(playerRules.speed);
    for (let i = 0; i < 5; i++) walk(state, velocity, { x: 1, z: 0 }, tick);
    expect(velocity.x).toBeCloseTo(playerRules.speed);
    for (let i = 0; i < 5; i++) walk(state, velocity, none, tick);
    expect(velocity).toEqual(none);
  });

  it('covers the same distance as before for the same key press', () => {
    const state = at(-5, 1);
    const velocity = { x: 0, z: 0 };
    for (let i = 0; i < 30; i++) walk(state, velocity, { x: 1, z: 0 }, tick);
    for (let i = 0; i < 10; i++) walk(state, velocity, none, tick);
    expect(state.player.x).toBeCloseTo(-5 + playerRules.speed, 1);
  });

  it('does not build up speed against a wall', () => {
    const state = at(2, -7);
    const velocity = { x: 0, z: 0 };
    for (let i = 0; i < 60; i++) walk(state, velocity, { x: 0, z: -1 }, tick);
    expect(state.player.z).toBeCloseTo(-8 + playerRules.radius);
    expect(velocity.z).toBeCloseTo(0);
  });
});

describe('solid things', () => {
  it('lets the player slide around a trunk', () => {
    const [tree] = yard.trees;
    const state = at(tree.x - 0.2, tree.z + 2);
    for (let i = 0; i < 45; i++) movePlayer(state, { x: 0, z: -1 }, tick);
    expect(state.player.z).toBeLessThan(tree.z - 1);
  });

  it('does not let the player walk through people', () => {
    const { x, z } = npcSpot(newGame(), 'nekjah');
    const state = at(x, z + 2);
    for (let i = 0; i < 60; i++) {
      movePlayer(state, { x: 0, z: -1 }, tick);
      expect(Math.hypot(state.player.x - x, state.player.z - z)).toBeGreaterThan(playerRules.radius + bodyRules.person - 0.001);
    }
  });

  it('lets the player walk away from someone who appeared on the same spot', () => {
    const { x, z } = npcSpot(newGame(), 'nekjah');
    const state = at(x + 0.1, z);
    expect(canStand(state, x + 0.1, z)).toBe(false);
    for (let i = 0; i < 15; i++) movePlayer(state, { x: 1, z: 0 }, tick);
    expect(state.player.x).toBeGreaterThan(x + 1.5);
  });

  it('stops the player at the order board, the stall and lamp posts, once they are there', () => {
    const finished = wholeVillage(0, 0);
    for (const { x, z } of [places.board, places.stall, lamps[0]!]) expect(canStand(finished, x, z)).toBe(false);
    const early = wholeVillage(0, 0);
    Object.assign(early, { buildings: [] });
    expect(canStand(early, lamps[0]!.x, lamps[0]!.z)).toBe(true);
  });

  it('can still reach every person, sign and place in the finished village', () => {
    const state = wholeVillage(0, -7);
    const size = 0.25;
    const key = (x: number, z: number) => `${Math.round(x / size)},${Math.round(z / size)}`;
    const queue = [{ x: 0, z: -7 }];
    const seen = new Map([[key(0, -7), queue[0]!]]);
    for (let spot = queue.pop(); spot; spot = queue.pop()) {
      for (const [dx, dz] of [[size, 0], [-size, 0], [0, size], [0, -size]] as const) {
        const next = { x: spot.x + dx, z: spot.z + dz };
        if (seen.has(key(next.x, next.z)) || !canStand(state, next.x, next.z)) continue;
        seen.set(key(next.x, next.z), next);
        queue.push(next);
      }
    }
    const reached = [...seen.values()];
    for (const spot of [...spots(state), ...townsfolk, ...places.clues, places.treeSpot]) {
      expect(reached.some(({ x, z }) => Math.hypot(x - spot.x, z - spot.z) <= playerRules.near), JSON.stringify(spot)).toBe(true);
    }
    expect(npcIds.length).toBe(7);
  });
});

describe('the rattan ball', () => {
  it('starts on open ground and lies still', () => {
    const [state, ball] = [at(-5, 0), newBall()];
    expect(canStand(newGame(), ball.x, ball.z)).toBe(true);
    for (let i = 0; i < 30; i++) stepBall(state, ball, none, tick);
    expect(ball).toEqual(newBall());
  });

  it('flies off when walked into, then comes to rest', () => {
    const ball = newBall();
    const state = at(ball.x - 0.45, ball.z);
    expect(stepBall(state, ball, { x: playerRules.speed, z: 0 }, tick)).toBe(true);
    let highest = 0;
    for (let i = 0; i < 300; i++) {
      stepBall(state, ball, none, tick);
      highest = Math.max(highest, ball.y);
    }
    expect(highest).toBeGreaterThan(0.2);
    expect(ball.x).toBeGreaterThan(places.ball.x + 2);
    expect(ball).toMatchObject({ y: 0, vx: 0, vy: 0, vz: 0 });
  });

  it('bounces back from a wall', () => {
    const ball = { ...newBall(), x: 2, z: -7.5, vz: -6 };
    const state = at(-6, 3);
    for (let i = 0; i < 5; i++) stepBall(state, ball, none, tick);
    expect(ball.vz).toBeGreaterThan(0);
  });

  it('always stays where the player can go', () => {
    const state = wholeVillage(0, 10);
    for (let turn = 0; turn < 24; turn++) {
      const ball = { ...newBall(), vx: Math.cos(turn) * 9, vz: Math.sin(turn) * 9, vy: 3 };
      for (let i = 0; i < 200; i++) {
        stepBall(state, ball, none, tick);
        const inside = areas.some((area) => isOpen(state, area) && ball.x >= area.left && ball.x <= area.right && ball.z >= area.north && ball.z <= area.south);
        expect(inside).toBe(true);
      }
    }
    expect(ballRules.size).toBeLessThan(playerRules.radius);
  });
});
