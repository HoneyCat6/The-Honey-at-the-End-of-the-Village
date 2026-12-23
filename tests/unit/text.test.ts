import { describe, expect, it } from 'vitest';
import { writeBar } from '../../src/audio/tune.ts';
import { text } from '../../src/data/text.ts';
import { defaultSettings, readSettings } from '../../src/save/settings.ts';

const names = (line: string) => [...line.matchAll(/\{(\w+)\}/g)].map((found) => found[1]).sort();

describe('text', () => {
  it('has both languages for every line, with the same values to fill in', () => {
    for (const [key, [ms, en]] of Object.entries(text)) {
      expect(ms.trim(), key).not.toBe('');
      expect(en.trim(), key).not.toBe('');
      expect(names(en), key).toEqual(names(ms));
    }
  });
});

describe('settings', () => {
  const holding = (value: string | null) => ({ getItem: () => value }) as unknown as Storage;
  it('falls back value by value when something is damaged', () => {
    expect(readSettings(holding(null))).toEqual(defaultSettings);
    expect(readSettings(holding('{oops'))).toEqual(defaultSettings);
    expect(readSettings(holding('{"lang":"en","music":7,"textScale":9}'))).toEqual({ ...defaultSettings, lang: 'en' });
  });
});

describe('music', () => {
  const players = (families: number) => {
    const bars = Array.from({ length: 16 }, (_, bar) => writeBar(bar, families, false)).flat();
    return new Set(bars.map((note) => note.instrument)).size;
  };
  it('adds one instrument for every family that returns', () => {
    expect([0, 1, 2, 3, 4, 5].map(players)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('always writes the same bar the same way, inside the bar', () => {
    expect(writeBar(9, 5, false)).toEqual(writeBar(9, 5, false));
    for (const note of writeBar(9, 5, false)) expect(note.step).toBeLessThan(16);
  });
});
