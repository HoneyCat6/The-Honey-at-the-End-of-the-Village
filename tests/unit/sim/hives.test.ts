import { describe, expect, it } from 'vitest';
import { text } from '../../../src/data/text.ts';
import { endOfDay } from '../../../src/sim/day.ts';
import { forage, splitHive } from '../../../src/sim/hives.ts';
import { honeyType } from '../../../src/sim/honey.ts';
import { addHive, addPlant, dryDay, emptyGame } from './helpers.ts';

describe('F4 honey production', () => {
  it('matches the worked example in PRD 6.3: 120 ml of Madu Rambutan', () => {
    const state = emptyGame();
    addPlant(state, 'rambutan', 1, 0);
    addPlant(state, 'rambutan', 2, 0);
    addPlant(state, 'belimbing', 0, 1);
    addPlant(state, 'airMata', 0, 2);
    const hive = addHive(state, 0, 0, 3);
    endOfDay(state, dryDay, 'slept');
    expect(hive.storedMl).toBeCloseTo(120, 9);
    expect(hive.sources.rambutan! / hive.storedMl).toBeCloseTo(8 / 13, 9);
    expect(text[`honey.${honeyType(hive.sources)}`][0]).toBe('Madu Rambutan');
  });

  it('reaches plants up to 5.0 tiles away in a straight line', () => {
    const state = emptyGame();
    addPlant(state, 'airMata', 3, 4); // exactly 5
    addPlant(state, 'rambutan', 4, 4); // 5.66
    addHive(state, 0, 0, 5);
    expect(forage(state, dryDay)[0]!.sources).toEqual({ airMata: 2 });
  });

  it('shares nectar between overlapping hives by whole strength', () => {
    const state = emptyGame();
    addPlant(state, 'gelam', 1, 0);
    const strong = addHive(state, 0, 0, 2.75);
    const weak = addHive(state, 2, 0, 1);
    endOfDay(state, dryDay, 'slept');
    expect(strong.storedMl).toBeCloseTo(40);
    expect(weak.storedMl).toBeCloseTo(20);
  });

  it('stops at the storage limit and never throws away stored honey', () => {
    const state = emptyGame();
    for (let x = 1; x <= 4; x++) addPlant(state, 'rambutan', x, 0);
    const nearlyFull = addHive(state, 0, 0, 2, { storedMl: 170 });
    endOfDay(state, dryDay, 'slept');
    expect(nearlyFull.storedMl).toBeCloseTo(200);
    nearlyFull.storedMl = 290; // as after a split
    nearlyFull.strength = 2;
    endOfDay(state, dryDay, 'slept');
    expect(nearlyFull.storedMl).toBe(290);
  });

  it('grows at 70% of capacity, not below, and stops at 5', () => {
    const grown = (nectarPlants: number, strength: number) => {
      const state = emptyGame();
      for (let i = 0; i < nectarPlants; i++) addPlant(state, 'airMata', 1, i);
      const hive = addHive(state, 0, 0, strength);
      endOfDay(state, dryDay, 'slept');
      return hive.strength;
    };
    expect(grown(3, 2)).toBe(2.25); // 6 of 8 is 75%
    expect(grown(4, 3)).toBe(3); // 8 of 12 is 67%
    expect(grown(5, 5)).toBe(5);
  });
});

describe('honey type', () => {
  it.each([
    [{ rambutan: 60, belimbing: 40 }, 'rambutan'],
    [{ rambutan: 59, belimbing: 41 }, 'campur'],
    [{ rambutan: 45, belimbing: 30, airMata: 25 }, 'rimba'],
    [{ rambutan: 46, belimbing: 30, airMata: 24 }, 'campur'],
    [{ rambutan: 0.3, belimbing: 0.2 }, 'rambutan'], // 60% that floating point puts just under
    [{}, 'campur'],
  ])('%o is %s', (sources, type) => {
    expect(honeyType(sources)).toBe(type);
  });
});

describe('F16 new hives', () => {
  it('makes a strength 1 hive for RM40 and lowers the parent by 1', () => {
    const state = emptyGame();
    const parent = addHive(state, 0, 0, 3.5);
    expect(splitHive(state, parent.id, 3, 0)).toEqual({ ok: true });
    expect(parent.strength).toBe(2.5);
    expect(state.hives[1]).toMatchObject({ x: 3, z: 0, strength: 1, storedMl: 0 });
    expect(state.money).toBe(960);
  });

  it('refuses a weak parent, a used tile, too little money, or too many hives', () => {
    const state = emptyGame();
    const parent = addHive(state, 0, 0, 2.75);
    expect(splitHive(state, parent.id, 3, 0)).toEqual({ ok: false, reason: 'too-weak' });
    parent.strength = 3;
    expect(splitHive(state, parent.id, 0, 0)).toEqual({ ok: false, reason: 'occupied' });
    state.money = 39;
    expect(splitHive(state, parent.id, 3, 0)).toEqual({ ok: false, reason: 'no-money' });
    state.money = 40;
    addHive(state, 5, 0, 1);
    addHive(state, 6, 0, 1);
    expect(splitHive(state, parent.id, 3, 0)).toEqual({ ok: false, reason: 'limit' });
    expect(parent.strength).toBe(3);
  });
});
