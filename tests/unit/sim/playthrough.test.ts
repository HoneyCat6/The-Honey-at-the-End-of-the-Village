import { describe, expect, it } from 'vitest';
import { chapters, freePlay } from '../../../src/data/story.ts';
import { scenes } from '../../../src/data/story-text.ts';
import { parseSave, toSave } from '../../../src/save/schema.ts';
import { canStand } from '../../../src/sim/movement.ts';
import type { GameState } from '../../../src/sim/state.ts';
import { newGame } from '../../../src/sim/state.ts';
import { currentStep } from '../../../src/sim/story.ts';
import { goalSpots, spots } from '../../../src/sim/world.ts';
import type { Habits } from '../../../tools/player.ts';
import { makeRoll, playDay } from '../../../tools/player.ts';

const careful: Habits = { care: 0.9, grades: { A: 0.4, B: 0.4, C: 0.2 }, cheapFirst: true };
const careless: Habits = { care: 0.5, grades: { A: 0, B: 0, C: 1 }, cheapFirst: true };

/** Every half tile the player can walk to from the door. */
function reachable(state: GameState): (x: number, z: number) => boolean {
  const key = (x: number, z: number) => `${x},${z}`;
  const queue = [{ x: 0, z: -7.5 }];
  const seen = new Set([key(0, -7.5)]);
  for (let at = queue.pop(); at; at = queue.pop()) {
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as const) {
      const next = { x: at.x + dx, z: at.z + dz };
      if (seen.has(key(next.x, next.z)) || !canStand(state, next.x, next.z)) continue;
      seen.add(key(next.x, next.z));
      queue.push(next);
    }
  }
  const all = [...seen].map((text) => text.split(',').map(Number) as [number, number]);
  return (x, z) => all.some(([ax, az]) => Math.hypot(ax - x, az - z) <= 1.1);
}

describe('F10, F20: the whole story', () => {
  it.each([['careful', careful, true], ['careless', careless, true], ['careful, no seasons', careful, false]] as const)(
    'a %s player reaches free play without getting stuck', (_name, habits, seasons) => {
      const state = newGame(11);
      const roll = makeRoll(11);
      const seen: string[] = [];
      let days = 0;
      while (state.story.chapter < freePlay && days < 250) {
        playDay(state, habits, roll, seasons, () => {
          const step = currentStep(state);
          if (!step || seen.includes(step.id)) return;
          seen.push(step.id);
          // Everything this step needs can be walked to, and the game can be saved and opened here.
          const canReach = reachable(state);
          const targets = goalSpots(state);
          for (const spot of targets) expect(canReach(spot.x, spot.z), `${step.id} ${spot.x},${spot.z}`).toBe(true);
          if (['talk', 'build'].includes(step.goal.do)) expect(targets.length, step.id).toBe(1);
          expect(parseSave(toSave(state)), step.id).toBeDefined();
        });
        days += 1;
      }
      expect(seen).toEqual(chapters.flat().map((step) => step.id));
      expect(seen.sort()).toEqual(Object.keys(scenes).sort());
      expect(state.story.photos).toHaveLength(6);
      expect(state.buildings).toHaveLength(5);

      // Free play goes on.
      for (let i = 0; i < 30; i++) playDay(state, habits, roll, seasons);
      expect(state.story.chapter).toBe(freePlay);
      expect(parseSave(toSave(state))).toBeDefined();
      const canReach = reachable(state);
      // Except the river bank, everyone and everything stays in reach.
      for (const spot of spots(state)) expect(canReach(spot.x, spot.z), `${spot.kind} ${spot.x},${spot.z}`).toBe(true);
    });

  it('keeps closed places closed', () => {
    const canReach = reachable(newGame());
    for (const [x, z] of [[33, 15], [27, 25], [-20, 0], [-38, 0]] as const) expect(canReach(x, z)).toBe(false);
    expect(canReach(46, 0)).toBe(true);
  });
});
