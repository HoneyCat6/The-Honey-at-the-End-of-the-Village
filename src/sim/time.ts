import type { SeasonId } from '../data/rules.ts';
import { seasonDays, seasonOrder, seasonRules, timeRules } from '../data/rules.ts';
import { endOfDay } from './day.ts';
import type { GameState } from './state.ts';

export interface Today {
  season: SeasonId;
  /** False when rain, or yesterday's water in Musim Bunga, is enough. */
  needsWater: boolean;
}

/** The first release has no season change, so it calls this with seasonsOn = false (PRD 6.1). */
export function todayFor(day: number, seasonsOn: boolean): Today {
  const index = Math.floor((day - 1) / seasonDays) % seasonOrder.length;
  const season = (seasonsOn && seasonOrder[index]) || 'kemarau';
  const { waterEvery } = seasonRules[season];
  const dayOfSeason = (day - 1) % seasonDays;
  return { season, needsWater: waterEvery > 0 && dayOfSeason % waterEvery === 0 };
}

/**
 * Moves the clock by real seconds. Do not call it in menus, dialogue or minigames.
 * Returns true when midnight ended the day.
 */
export function advanceClock(state: GameState, realSeconds: number, today: Today): boolean {
  state.clock.minute += realSeconds * timeRules.gameMinutesPerSecond;
  if (state.clock.minute < timeRules.midnightMinute) return false;
  endOfDay(state, today, 'midnight');
  return true;
}
