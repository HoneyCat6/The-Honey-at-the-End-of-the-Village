import { describe, expect, it } from 'vitest';
import { endOfDay } from '../../../src/sim/day.ts';
import { honeyType } from '../../../src/sim/honey.ts';
import { plantSeed } from '../../../src/sim/plants.ts';
import { placeHive, previewPlacement } from '../../../src/sim/preview.ts';
import { addHive, addPlant, dryDay, emptyGame } from './helpers.ts';

function yardWithHives() {
  const state = emptyGame();
  addPlant(state, 'belimbing', 1, 0);
  addPlant(state, 'belimbing', 3, 0);
  addPlant(state, 'airMata', 4, 1, { watered: false });
  addPlant(state, 'gelam', 5, 0, { age: 1 });
  addHive(state, 0, 0, 3.5, { storedMl: 40, sources: { airMata: 40 } });
  addHive(state, -3, 0, 2);
  return state;
}

describe('F5 placement preview', () => {
  it.each([[2, 0], [4, 0], [-5, 3], [6, 5]])('of a hive at %d,%d matches the next morning', (x, z) => {
    const state = yardWithHives();
    const before = structuredClone(state);
    const preview = previewPlacement(state, { what: 'hive' }, x, z, dryDay);
    expect(state).toEqual(before); // looking changes nothing

    expect(placeHive(state, x, z)).toEqual({ ok: true });
    endOfDay(state, dryDay, 'slept');
    const hive = state.hives.at(-1)!;
    expect(preview.hives).toHaveLength(1);
    expect(preview.hives[0]).toMatchObject({ hiveId: hive.id, isNew: true, tomorrowMl: hive.storedMl, tomorrowType: honeyType(hive.sources) });
  });

  it('of a plant matches the next morning, and lists every hive that reaches it', () => {
    const state = yardWithHives();
    const stored = state.hives.map((hive) => hive.storedMl);
    const preview = previewPlacement(state, { what: 'plant', kind: 'airMata' }, -1, 0, dryDay);
    expect(preview.nectarTonight).toBe(0); // it has to bloom first
    expect(preview.nectarInBloom).toBe(2);

    plantSeed(state, 'airMata', -1, 0);
    endOfDay(state, dryDay, 'slept');
    expect(preview.hives.map((hive) => hive.tomorrowMl)).toEqual(state.hives.map((hive, i) => hive.storedMl - stored[i]!));
    expect(preview.hives.map((hive) => hive.tomorrowType)).toEqual(state.hives.map((hive) => honeyType(hive.sources)));
  });

  it('shows what full bloom will bring', () => {
    const state = emptyGame();
    state.story.chapter = 1;
    addHive(state, 0, 0, 3);
    addPlant(state, 'rambutan', 1, 0, { age: 0, watered: false });
    addPlant(state, 'belimbing', 2, 0, { age: 0 });
    const { hives } = previewPlacement(state, { what: 'plant', kind: 'rambutan' }, 0, 1, dryDay);
    expect(hives[0]).toMatchObject({ tomorrowMl: 0, bloomType: 'rambutan' });
    expect(hives[0]!.bloomMl).toBeCloseTo(110);
  });

  it('still shows the forecast when only money or bees are missing', () => {
    const state = yardWithHives();
    Object.assign(state, { money: 0 });
    state.hives[0]!.strength = 2;
    const preview = previewPlacement(state, { what: 'hive' }, 2, 0, dryDay);
    expect(preview.refusal).toBe('too-weak');
    expect(preview.hives[0]!.tomorrowMl).toBeGreaterThan(0);
  });

  it('says why something cannot be placed', () => {
    const state = yardWithHives();
    expect(previewPlacement(state, { what: 'hive' }, 1, 0, dryDay).refusal).toBe('occupied');
    expect(previewPlacement(state, { what: 'plant', kind: 'airMata' }, 0, -9, dryDay).refusal).toBe('occupied'); // the house
  });
});
