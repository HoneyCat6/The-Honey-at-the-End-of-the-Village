import { describe, expect, it } from 'vitest';
import type { PlantKind } from '../../../src/data/rules.ts';
import { plantRules } from '../../../src/data/rules.ts';
import { endOfDay } from '../../../src/sim/day.ts';
import { isBlooming, plantSeed, waterPlant } from '../../../src/sim/plants.ts';
import { newGame } from '../../../src/sim/state.ts';
import { addHive, addPlant, dryDay, emptyGame } from './helpers.ts';

describe('F3 planting and watering', () => {
  it.each(Object.keys(plantRules) as PlantKind[])('%s blooms after its listed days, not before', (kind) => {
    const state = emptyGame();
    state.story.chapter = 5;
    expect(plantSeed(state, kind, 3, 3)).toEqual({ ok: true });
    const plant = state.plants[0]!;
    for (let night = 1; night <= plantRules[kind].daysToBloom; night++) {
      expect(isBlooming(plant)).toBe(false);
      endOfDay(state, dryDay, 'slept');
    }
    expect(isBlooming(plant)).toBe(true);
  });

  it('gives no nectar on a dry day, and does not die', () => {
    const state = emptyGame();
    const plant = addPlant(state, 'rambutan', 1, 0, { watered: false });
    const hive = addHive(state, 0, 0, 3);
    endOfDay(state, dryDay, 'slept');
    expect(hive.storedMl).toBe(0);

    expect(waterPlant(state, plant.id)).toEqual({ ok: true });
    endOfDay(state, dryDay, 'slept');
    expect(hive.storedMl).toBeCloseTo(40);
  });

  it('gives no nectar before it blooms, even when watered', () => {
    const state = emptyGame();
    addPlant(state, 'rambutan', 1, 0, { age: 3 });
    const hive = addHive(state, 0, 0, 3);
    endOfDay(state, dryDay, 'slept');
    expect(hive.storedMl).toBe(0);
  });

  it('costs money and energy', () => {
    const state = newGame();
    expect(plantSeed(state, 'belimbing', 3, 3)).toEqual({ ok: true });
    expect(state.money).toBe(30);
    expect(state.player.energy).toBe(94); // dig 4 + plant 2
    expect(waterPlant(state, state.plants[0]!.id)).toEqual({ ok: true });
    expect(state.player.energy).toBe(92);
  });

  it('refuses, and changes nothing, when a rule blocks it', () => {
    const cases: [string, (state: ReturnType<typeof newGame>) => ReturnType<typeof plantSeed>][] = [
      ['locked', (s) => plantSeed(s, 'rambutan', 3, 3)],
      ['occupied', (s) => plantSeed(s, 'airMata', 0, -3)],
      ['no-money', (s) => ((s.money = 7), plantSeed(s, 'airMata', 3, 3))],
      ['no-energy', (s) => ((s.player.energy = 5), plantSeed(s, 'airMata', 3, 3))],
      ['limit', (s) => {
        for (let i = s.plants.length; i < 12; i++) addPlant(s, 'airMata', 11, i);
        return plantSeed(s, 'airMata', 3, 3);
      }],
      ['no-energy', (s) => ((s.player.energy = 1), waterPlant(s, s.plants[0]!.id))],
      ['not-found', (s) => waterPlant(s, 999)],
    ];
    for (const [reason, act] of cases) {
      const state = newGame();
      const result = act(state);
      expect(result).toEqual({ ok: false, reason });
      expect(state.plants.some((plant) => plant.x === 3 && plant.z === 3)).toBe(false);
      expect(state.plants.some((plant) => plant.watered && plant.x < 11)).toBe(false);
    }
  });
});
