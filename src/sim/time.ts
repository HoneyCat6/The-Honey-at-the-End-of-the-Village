import type { SeasonId } from '../data/rules.ts';
import { seasonDays, seasonOrder, seasonRules, timeRules } from '../data/rules.ts';
import { chapters } from '../data/story.ts';
import type { Night } from './day.ts';
import { endOfDay } from './day.ts';
import type { GameState } from './state.ts';

export interface Today {
  season: SeasonId;
  /** False when rain, or yesterday's water in Musim Bunga, is enough. */
  needsWater: boolean;
  raining: boolean;
}

/** The first release has no season change, so it calls this with seasonsOn = false (PRD 6.1). */
export function todayFor(day: number, seasonsOn: boolean): Today {
  const index = Math.floor((day - 1) / seasonDays) % seasonOrder.length;
  const season = (seasonsOn && seasonOrder[index]) || 'kemarau';
  const { waterEvery } = seasonRules[season];
  const dayOfSeason = (day - 1) % seasonDays;
  return { season, needsWater: waterEvery > 0 && dayOfSeason % waterEvery === 0, raining: season === 'tengkujuh' };
}

/** Today in this game, with the story's own rain. */
export function todayIn({ clock, story }: GameState, seasonsOn: boolean): Today {
  const today = todayFor(clock.day, seasonsOn);
  return chapters[story.chapter]?.[story.step]?.rain ? { ...today, needsWater: false, raining: true } : today;
}

/** The season that starts tomorrow, on the last day of this one (F15). */
export function seasonTomorrow(day: number, seasonsOn: boolean): SeasonId | undefined {
  const tomorrow = todayFor(day + 1, seasonsOn).season;
  return tomorrow === todayFor(day, seasonsOn).season ? undefined : tomorrow;
}

/**
 * Moves the clock by real seconds. Do not call it in menus, dialogue or minigames.
 * Returns what happened in the night when midnight ended the day.
 */
export function advanceClock(state: GameState, realSeconds: number, today: Today): Night | undefined {
  state.clock.minute += realSeconds * timeRules.gameMinutesPerSecond;
  if (state.clock.minute < timeRules.midnightMinute) return undefined;
  return endOfDay(state, today, 'midnight');
}
