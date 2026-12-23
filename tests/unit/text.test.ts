import { describe, expect, it } from 'vitest';
import { writeBar } from '../../src/audio/tune.ts';
import * as story from '../../src/data/story-text.ts';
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

describe('story text', () => {
  /** Every [ms, en] pair and [who, ms, en] line, wherever it is. */
  function pairs(value: unknown, path = ''): { path: string; ms: string; en: string; spoken: boolean }[] {
    if (Array.isArray(value) && value.length > 1 && value.every((item) => typeof item === 'string')) {
      const [ms, en] = value.slice(-2) as [string, string];
      return [{ path, ms, en, spoken: value.length === 3 }];
    }
    if (typeof value !== 'object' || value === null) return [];
    return Object.entries(value).flatMap(([key, inner]) => pairs(inner, `${path}.${key}`));
  }
  const all = pairs({ ...story });

  it('has both languages everywhere', () => {
    expect(all.length).toBeGreaterThan(200);
    for (const { path, ms, en } of all) {
      if (path.startsWith('.photoText.zul')) continue; // he has no photo
      expect(ms.trim() && en.trim(), path).not.toBe('');
      expect(names(en), path).toEqual(names(ms));
    }
  });

  it('keeps every spoken line at 90 characters or fewer, even with the longest name (PRD 4.4)', () => {
    const dialogue = all.filter(({ path, spoken }) => spoken || /smallTalk|invitations|clueText|caseQuestions|zulBefore/.test(path));
    for (const { path, ms, en } of dialogue) {
      for (const line of [ms, en]) expect(line.replaceAll('{name}', 'N'.repeat(20)).length, `${path}: ${line}`).toBeLessThanOrEqual(90);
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
