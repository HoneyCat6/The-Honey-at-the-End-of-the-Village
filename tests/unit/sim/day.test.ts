import { describe, expect, it } from 'vitest';
import { endOfDay } from '../../../src/sim/day.ts';
import { nextRandom } from '../../../src/sim/rng.ts';
import { newGame } from '../../../src/sim/state.ts';
import { advanceClock, todayFor } from '../../../src/sim/time.ts';
import { addHive, addPlant, dryDay, emptyGame } from './helpers.ts';

describe('end-of-day order, PRD 6.9', () => {
  it('makes nectar (1) before plants age (8): a plant that opens tonight waits a day', () => {
    const state = emptyGame();
    addPlant(state, 'airMata', 1, 0, { age: 1 });
    const hive = addHive(state, 0, 0, 1);
    endOfDay(state, dryDay, 'slept');
    expect(hive.storedMl).toBe(0);
    state.plants[0]!.watered = true;
    endOfDay(state, dryDay, 'slept');
    expect(hive.storedMl).toBeCloseTo(20);
  });

  it('stores honey (4) before hives grow (5): new strength counts from tomorrow', () => {
    const state = emptyGame();
    for (let x = 1; x <= 4; x++) addPlant(state, 'rambutan', x, 0);
    const hive = addHive(state, 0, 0, 2.75, { storedMl: 150 });
    endOfDay(state, dryDay, 'slept');
    expect(hive.strength).toBe(3);
    expect(hive.storedMl).toBeCloseTo(200); // the limit at strength 2
  });

  it('sells the box (7) before the day changes (9): the old season sets the price', () => {
    const state = emptyGame();
    state.clock.day = 8;
    state.box = [{ type: 'campur', grade: 'A', count: 1 }];
    endOfDay(state, todayFor(state.clock.day, true), 'slept');
    expect(state.money).toBe(1028);
    expect(todayFor(state.clock.day, true).season).toBe('bunga');
  });

  it('dries plants (8) and starts the next day at 6:00 with full energy (9)', () => {
    const state = newGame();
    state.plants[0]!.watered = true;
    state.player.energy = 3;
    state.clock.minute = 1200;
    endOfDay(state, dryDay, 'slept');
    expect(state.plants[0]).toMatchObject({ watered: false, age: 3 });
    expect(state.clock).toEqual({ day: 2, minute: 360 });
    expect(state.player.energy).toBe(100);
  });
});

describe('time', () => {
  it('runs a full day in 12 minutes, then falls asleep and wakes with 70% energy', () => {
    const state = newGame();
    let seconds = 0;
    while (!advanceClock(state, 1 / 30, dryDay)) seconds += 1 / 30;
    expect(seconds).toBeGreaterThan(715);
    expect(seconds).toBeLessThan(725);
    expect(state.clock).toEqual({ day: 2, minute: 360 });
    expect(state.player.energy).toBe(70);
  });

  it('stays in Kemarau when seasons are off, and cycles every 8 days when on', () => {
    expect(todayFor(20, false)).toEqual({ season: 'kemarau', needsWater: true, raining: false });
    expect([1, 8, 9, 16, 17, 24, 25].map((day) => todayFor(day, true).season)).toEqual([
      'kemarau', 'kemarau', 'bunga', 'bunga', 'tengkujuh', 'tengkujuh', 'kemarau',
    ]);
    expect([9, 10, 11, 17].map((day) => todayFor(day, true).needsWater)).toEqual([true, false, true, false]);
  });

  it('applies the season to nectar, and lets rain do the watering', () => {
    const state = emptyGame();
    addPlant(state, 'gelam', 1, 0, { watered: false });
    const hive = addHive(state, 0, 0, 3);
    endOfDay(state, todayFor(17, true), 'slept');
    expect(hive.storedMl).toBeCloseTo(36);
  });
});

it('random numbers repeat for the same seed and stay between 0 and 1', () => {
  const roll = (seed: number) => {
    const rolls: number[] = [];
    let rng = seed;
    for (let i = 0; i < 1000; i++) {
      const next = nextRandom(rng);
      rolls.push(next.value);
      rng = next.rng;
    }
    return rolls;
  };
  expect(roll(7)).toEqual(roll(7));
  expect(roll(7)).not.toEqual(roll(8));
  expect(Math.min(...roll(7))).toBeGreaterThanOrEqual(0);
  expect(Math.max(...roll(7))).toBeLessThan(1);
});
