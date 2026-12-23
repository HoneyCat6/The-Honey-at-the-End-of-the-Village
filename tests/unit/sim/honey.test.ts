import { describe, expect, it } from 'vitest';
import { endOfDay } from '../../../src/sim/day.ts';
import { bottlePrice, harvest, putInBox, safeHarvestMl } from '../../../src/sim/honey.ts';
import { newGame } from '../../../src/sim/state.ts';
import { addHive, dryDay, emptyGame } from './helpers.ts';

describe('F7 over-harvest', () => {
  it('is safe at exactly 70%', () => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 3, { storedMl: 300, sources: { rambutan: 300 } });
    expect(safeHarvestMl(hive)).toBeCloseTo(210);
    expect(harvest(state, hive.id, safeHarvestMl(hive), 'A')).toEqual({ ok: true });
    expect(hive.strength).toBe(3);
    expect(hive.storedMl).toBeCloseTo(90);
  });

  it('warns first and changes nothing, then costs 1 strength once confirmed', () => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 3.25, { storedMl: 300, sources: { rambutan: 300 } });
    const before = structuredClone(state);
    expect(harvest(state, hive.id, 211, 'A')).toEqual({ ok: false, reason: 'over-harvest' });
    expect(state).toEqual(before);

    expect(harvest(state, hive.id, 211, 'A', { confirmed: true })).toEqual({ ok: true });
    expect(hive.strength).toBe(2.25);
  });

  it('counts the 70% over the whole day, so two harvests are the same as one', () => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 3, { storedMl: 300, sources: { rambutan: 300 } });
    harvest(state, hive.id, 210, 'A');
    expect(safeHarvestMl(hive)).toBeCloseTo(0);
    expect(harvest(state, hive.id, 60, 'A')).toEqual({ ok: false, reason: 'over-harvest' });
    harvest(state, hive.id, 60, 'A', { confirmed: true });
    expect(hive.strength).toBe(2);
    expect(harvest(state, hive.id, 30, 'A')).toEqual({ ok: true }); // already paid for today
    expect(hive.strength).toBe(2);
  });

  it('allows 70% again the next day', () => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 3, { storedMl: 300 });
    harvest(state, hive.id, 210, 'A');
    endOfDay(state, dryDay, 'slept');
    expect(safeHarvestMl(hive)).toBeCloseTo(63);
  });

  it('never drops a hive below strength 1', () => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 1.5, { storedMl: 100 });
    harvest(state, hive.id, 100, 'A', { confirmed: true });
    expect(hive.strength).toBe(1);
  });
});

describe('harvest and bottles', () => {
  it('fills whole bottles and keeps the rest for the same type and grade', () => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 5, { storedMl: 200, sources: { rambutan: 200 } });
    harvest(state, hive.id, 140, 'A');
    expect(state.bottles).toEqual([{ type: 'rambutan', grade: 'A', count: 1 }]);
    expect(state.leftovers).toEqual([{ type: 'rambutan', grade: 'A', ml: 40 }]);

    Object.assign(hive, { storedMl: 200, takenTodayMl: 0, sources: { rambutan: 200 } });
    harvest(state, hive.id, 60, 'B');
    expect(state.bottles).toHaveLength(1); // another grade does not mix in
    harvest(state, hive.id, 60, 'A');
    expect(state.bottles).toEqual([{ type: 'rambutan', grade: 'A', count: 2 }]);
    expect(state.leftovers).toEqual([{ type: 'rambutan', grade: 'B', ml: 60 }]);
  });

  it('lowers every source equally, and forgets them when emptied', () => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 5, { storedMl: 200, sources: { rambutan: 150, airMata: 50 } });
    harvest(state, hive.id, 100, 'A');
    expect(hive.sources).toEqual({ rambutan: 75, airMata: 25 });
    harvest(state, hive.id, 100, 'A', { confirmed: true });
    expect(hive).toMatchObject({ storedMl: 0, sources: {} });
  });

  it('refuses without energy, or for more honey than there is', () => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 2, { storedMl: 100 });
    expect(harvest(state, hive.id, 101, 'A', { confirmed: true })).toEqual({ ok: false, reason: 'not-enough-honey' });
    expect(harvest(state, hive.id, 0, 'A')).toEqual({ ok: false, reason: 'not-enough-honey' });
    expect(harvest(state, hive.id, NaN, 'A')).toEqual({ ok: false, reason: 'not-enough-honey' });
    state.player.energy = 5;
    expect(harvest(state, hive.id, 50, 'A')).toEqual({ ok: false, reason: 'no-energy' });
  });

  it('lets a new player sell the first bottle on day 1', () => {
    const state = newGame();
    const hive = state.hives[0]!;
    harvest(state, hive.id, safeHarvestMl(hive), 'B');
    expect(putInBox(state, 'campur', 'B', 1)).toEqual({ ok: true });
    endOfDay(state, dryDay, 'slept');
    expect(state.money).toBe(72);
  });
});

describe('F8 selling', () => {
  it.each([
    ['campur', 'A', 'kemarau', 28],
    ['campur', 'B', 'kemarau', 22],
    ['campur', 'C', 'kemarau', 16],
    ['rambutan', 'A', 'kemarau', 32.2],
    ['rimba', 'A', 'kemarau', 35],
    ['campur', 'A', 'bunga', 25.2],
    ['rimba', 'B', 'tengkujuh', 37.13], // 37.125, rounded to the sen
  ] as const)('%s grade %s in %s sells for RM%d', (type, grade, season, price) => {
    expect(bottlePrice(type, grade, season)).toBe(price);
  });

  it('pays 25% more for an order', () => {
    expect(bottlePrice('campur', 'A', 'kemarau', { order: true })).toBe(35);
    expect(bottlePrice('rambutan', 'A', 'kemarau', { order: true })).toBe(40.25);
  });

  it('sells the box overnight, and only what was put in it', () => {
    const state = emptyGame();
    state.bottles = [{ type: 'rambutan', grade: 'A', count: 3 }];
    expect(putInBox(state, 'rambutan', 'A', 4)).toEqual({ ok: false, reason: 'not-enough-bottles' });
    expect(putInBox(state, 'rambutan', 'A', 2)).toEqual({ ok: true });
    expect(state.money).toBe(1000);
    endOfDay(state, dryDay, 'slept');
    expect(state.money).toBe(1064.4);
    expect(state.box).toEqual([]);
    expect(state.bottles).toEqual([{ type: 'rambutan', grade: 'A', count: 1 }]);
  });
});
