import type { Grade } from '../data/rules.ts';
import { friendRules } from '../data/rules.ts';
import type { NpcId } from '../data/village.ts';
import { npcs } from '../data/village.ts';
import type { GameState, HoneyType, Result } from './state.ts';
import { done, refuse } from './state.ts';

/** 0 to 5 (PRD 6.7). */
export const friendLevel = (state: GameState, id: NpcId): number =>
  friendRules.levels.filter((points) => state.friends[id].points >= points).length;

export const hasPerk = (state: GameState, id: NpcId): boolean => friendLevel(state, id) >= friendRules.perkLevel;
export const isHere = (state: GameState, id: NpcId): boolean => state.story.chapter >= npcs[id].arrives;

/** The first talk of the day brings people a little closer. */
export function countTalk(state: GameState, id: NpcId): void {
  const friend = state.friends[id];
  if (friend.talkedDay === state.clock.day) return;
  friend.talkedDay = state.clock.day;
  friend.points += friendRules.talk;
}

/** Gives one bottle. One gift a day counts, so a second one is refused rather than wasted. */
export function giveBottle(state: GameState, id: NpcId, type: HoneyType, grade: Grade): Result {
  const have = state.bottles.find((item) => item.type === type && item.grade === grade);
  if (!have) return refuse('not-enough-bottles');
  const friend = state.friends[id];
  if (friend.giftDay === state.clock.day) return refuse('tomorrow');
  have.count -= 1;
  state.bottles = state.bottles.filter((item) => item.count > 0);
  friend.giftDay = state.clock.day;
  friend.points += type === npcs[id].favourite ? friendRules.favourite : friendRules.gift;
  return done;
}
