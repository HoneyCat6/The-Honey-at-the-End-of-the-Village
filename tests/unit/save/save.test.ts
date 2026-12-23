import { describe, expect, it } from 'vitest';
import { saveRules } from '../../../src/data/rules.ts';
import type { Save } from '../../../src/save/schema.ts';
import { fromSave, parseSave, readSaveFile, toSave } from '../../../src/save/schema.ts';
import { currentSlot, readSlot, writeSlot } from '../../../src/save/slots.ts';
import { endOfDay } from '../../../src/sim/day.ts';
import { harvest, putInBox } from '../../../src/sim/honey.ts';
import { waterPlant } from '../../../src/sim/plants.ts';
import { newGame } from '../../../src/sim/state.ts';
import { dryDay } from '../sim/helpers.ts';

function playedGame() {
  const state = newGame(42);
  for (const plant of state.plants) waterPlant(state, plant.id);
  harvest(state, 1, 105, 'A');
  putInBox(state, 'campur', 'A', 1);
  endOfDay(state, dryDay, 'slept');
  harvest(state, 1, 80, 'B');
  return state;
}

function fakeStorage(limit = Infinity): Storage {
  const items = new Map<string, string>();
  return {
    get length() { return items.size; },
    key: (i) => [...items.keys()][i] ?? null,
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => {
      if (value.length > limit) throw new Error('QuotaExceededError');
      items.set(key, value);
    },
  };
}

describe('F11 saving', () => {
  it('brings back exactly the same game', () => {
    const state = playedGame();
    const save = parseSave(toSave(state, { relaxed: true }))!;
    expect(fromSave(save)).toEqual({ state, settings: { relaxed: true } });
  });

  it('keeps three separate slots and remembers the last one played', () => {
    const storage = fakeStorage();
    expect(currentSlot(storage)).toBe(1);
    writeSlot(storage, 2, toSave(playedGame(), { relaxed: false }));
    expect(currentSlot(storage)).toBe(2);
    expect([1, 2, 3].map((slot) => readSlot(storage, slot).kind)).toEqual(['empty', 'saved', 'empty']);
  });

  it('reports a full storage, and keeps a copy of a save it cannot read', () => {
    expect(writeSlot(fakeStorage(10), 1, toSave(newGame(), { relaxed: false }))).toBe(false);
    const storage = fakeStorage();
    storage.setItem('madu.save.1', '{"version":99}');
    expect(readSlot(storage, 1).kind).toBe('broken');
    expect(writeSlot(storage, 1, toSave(newGame(), { relaxed: false }))).toBe(true);
    expect(storage.getItem('madu.save.1.broken')).toBe('{"version":99}');
  });
});

describe('F12 import', () => {
  const good = (): Save => JSON.parse(toSave(playedGame(), { relaxed: false }));

  it.each<[string, (save: Save) => unknown]>([
    ['another version', (save) => ({ ...save, version: 2 })],
    ['a missing part', (save) => ({ ...save, hives: undefined })],
    ['an unknown extra field', (save) => ({ ...save, extra: '<img onerror=alert(1)>' })],
    ['an unknown plant', (save) => (Object.assign(save.plants[0]!, { kind: 'constructor' }), save)],
    ['text instead of a number', (save) => ({ ...save, money: '50' })],
    ['negative money', (save) => ({ ...save, money: -1 })],
    ['a colony that is too strong', (save) => (Object.assign(save.hives[0]!, { strength: 6 }), save)],
    ['too many plants', (save) => ({ ...save, plants: Array.from({ length: 51 }, (_, i) => ({ ...save.plants[0]!, id: i + 1, x: i % 10, z: Math.floor(i / 10) })) })],
    ['two plants on one tile', (save) => (Object.assign(save.plants[0]!, { x: 0, z: -2 }), save)],
    ['a repeated id', (save) => (Object.assign(save.plants[0]!, { id: 2 }), save)],
    ['a player inside the house', (save) => (Object.assign(save.player, { x: 0, z: -10 }), save)],
    ['no hives', (save) => ({ ...save, hives: [] })],
  ])('refuses %s', (_name, damage) => {
    expect(parseSave(JSON.stringify(damage(good())))).toBeUndefined();
  });

  it('refuses text that is not a save', () => {
    for (const json of ['', 'null', '[]', '{', '"hello"', toSave(newGame(), { relaxed: false }).slice(0, -5)]) {
      expect(parseSave(json)).toBeUndefined();
    }
    const infinite = toSave(newGame(), { relaxed: false }).replace('"money":50', '"money":1e999');
    expect(infinite).toContain('1e999');
    expect(parseSave(infinite)).toBeUndefined();
  });

  it('refuses a file over 200 KB without opening it', async () => {
    const json = toSave(newGame(), { relaxed: false });
    expect(await readSaveFile(new Blob([json]))).toBeDefined();
    const large = new Blob([json, ' '.repeat(saveRules.maxImportBytes)]);
    large.text = () => { throw new Error('opened'); };
    expect(await readSaveFile(large)).toBeUndefined();
  });
});
