import { readFileSync } from 'node:fs';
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
    const save = parseSave(toSave(state))!;
    expect(fromSave(save)).toEqual(state);
  });

  it('keeps three separate slots and remembers the last one played', () => {
    const storage = fakeStorage();
    expect(currentSlot(storage)).toBe(1);
    writeSlot(storage, 2, toSave(playedGame()));
    expect(currentSlot(storage)).toBe(2);
    expect([1, 2, 3].map((slot) => readSlot(storage, slot).kind)).toEqual(['empty', 'saved', 'empty']);
  });

  it('reports a full storage, and keeps a copy of a save it cannot read', () => {
    expect(writeSlot(fakeStorage(10), 1, toSave(newGame()))).toBe(false);
    const storage = fakeStorage();
    storage.setItem('madu.save.1', '{"version":99}');
    expect(readSlot(storage, 1).kind).toBe('broken');
    expect(writeSlot(storage, 1, toSave(newGame()))).toBe(true);
    expect(storage.getItem('madu.save.1.broken')).toBe('{"version":99}');
  });
});

describe('upgrades', () => {
  const old = readFileSync(new URL('./version-1.json', import.meta.url), 'utf8');

  it('opens a version 1 save, keeps what was in it and fills in the rest', () => {
    const before = JSON.parse(old);
    const state = fromSave(parseSave(old)!);
    expect(state).toMatchObject({ money: before.money, clock: before.clock, bottles: before.bottles, leftovers: before.leftovers });
    expect(state.hives[0]).toMatchObject({ ...before.hives[0], guardDays: 0, roomy: false });
    expect(state.story).toMatchObject({ chapter: 1, step: 0 });
    expect(state).not.toHaveProperty('settings');
    // One plant stood where Nek Jah stands now.
    expect(state.plants).toHaveLength(before.plants.length - 1);
  });

  it('keeps the old file as a backup, and never throws on a damaged one', () => {
    const storage = fakeStorage();
    storage.setItem('madu.save.1', old);
    writeSlot(storage, 1, toSave(newGame()));
    expect(storage.getItem('madu.save.1.old')).toBe(old);
    for (const damaged of ['{"version":1}', '{"version":1,"plants":5,"hives":null}', '{"version":1,"plants":[null],"hives":[]}']) {
      expect(parseSave(damaged)).toBeUndefined();
    }
  });
});

describe('F12 import', () => {
  const good = (): Save => JSON.parse(toSave(playedGame()));

  it.each<[string, (save: Save) => unknown]>([
    ['another version', (save) => ({ ...save, version: 3 })],
    ['a missing part', (save) => ({ ...save, hives: undefined })],
    ['an unknown extra field', (save) => ({ ...save, extra: '<img onerror=alert(1)>' })],
    ['an unknown plant', (save) => (Object.assign(save.plants[0]!, { kind: 'constructor' }), save)],
    ['text instead of a number', (save) => ({ ...save, money: '50' })],
    ['negative money', (save) => ({ ...save, money: -1 })],
    ['a colony that is too strong', (save) => (Object.assign(save.hives[0]!, { strength: 6 }), save)],
    ['too many plants', (save) => ({ ...save, plants: Array.from({ length: 67 }, (_, i) => ({ ...save.plants[0]!, id: i + 1, x: i % 10, z: Math.floor(i / 10) })) })],
    ['two plants on one tile', (save) => (Object.assign(save.plants[0]!, { x: 0, z: -2 }), save)],
    ['a repeated id', (save) => (Object.assign(save.plants[0]!, { id: 2 }), save)],
    ['a player inside the house', (save) => (Object.assign(save.player, { x: 0, z: -10 }), save)],
    ['no hives', (save) => ({ ...save, hives: [] })],
    ['HTML as a name', (save) => (Object.assign(save.player, { name: '<b>x</b>' }), save)],
    ['a long name', (save) => (Object.assign(save.player, { name: 'x'.repeat(21) }), save)],
    ['a story step that does not exist', (save) => (Object.assign(save.story, { step: 50 }), save)],
    ['a building twice', (save) => ({ ...save, buildings: ['hall', 'hall'] })],
    ['an unknown friend', (save) => ({ ...save, friends: { ...save.friends, stranger: { points: 1, talkedDay: 0, giftDay: 0 } } })],
  ])('refuses %s', (_name, damage) => {
    expect(parseSave(JSON.stringify(damage(good())))).toBeUndefined();
  });

  it('refuses text that is not a save', () => {
    for (const json of ['', 'null', '[]', '{', '"hello"', toSave(newGame()).slice(0, -5)]) {
      expect(parseSave(json)).toBeUndefined();
    }
    const infinite = toSave(newGame()).replace('"money":50', '"money":1e999');
    expect(infinite).toContain('1e999');
    expect(parseSave(infinite)).toBeUndefined();
  });

  it('refuses a file over 200 KB without opening it', async () => {
    const json = toSave(newGame());
    expect(await readSaveFile(new Blob([json]))).toBeDefined();
    const large = new Blob([json, ' '.repeat(saveRules.maxImportBytes)]);
    large.text = () => { throw new Error('opened'); };
    expect(await readSaveFile(large)).toBeUndefined();
  });
});
