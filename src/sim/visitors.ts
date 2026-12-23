import type { VisitorKind } from '../data/rules.ts';
import { visitorRules } from '../data/rules.ts';
import { roll } from './rng.ts';
import { scaleSources } from './hives.ts';
import type { GameState, Hive, Result } from './state.ts';
import { done, refuse } from './state.ts';

export interface Visit {
  kind: VisitorKind;
  hiveId: number;
  /** The player had prepared, so nothing happened. */
  stopped: boolean;
  lostMl: number;
}

export const isBearFriend = (state: GameState): boolean => state.story.offerings >= visitorRules.offerings;
export const visitedHive = (state: GameState): Hive | undefined => state.hives.find(({ id }) => id === state.visitor?.hiveId);

/** Each morning decides who comes tonight, at most one night in three (PRD 6.6). */
export function chooseVisitor(state: GameState): void {
  state.visitor = null;
  const { chapter } = state.story;
  const kinds = (Object.keys(visitorRules.fromChapter) as VisitorKind[]).filter((kind) => {
    if (chapter < visitorRules.fromChapter[kind]) return false;
    return kind !== 'bear' || (!isBearFriend(state) && state.hives.some((hive) => hive.strength >= visitorRules.bearNeedsStrength));
  });
  if (kinds.length === 0 || state.hives.length === 0 || state.clock.day - state.lastVisitDay < visitorRules.nights || roll(state) > visitorRules.chance) return;
  const kind = kinds[Math.floor(roll(state) * kinds.length)]!;
  const hives = state.hives.filter((hive) => kind !== 'bear' || hive.strength >= visitorRules.bearNeedsStrength);
  state.visitor = { kind, hiveId: hives[Math.floor(roll(state) * hives.length)]!.id };
  state.lastVisitDay = state.clock.day;
}

/** Step 6 of PRD 6.9. Nothing here can hurt the bear, and nothing hurts the player. */
export function visit(state: GameState): Visit | undefined {
  const { visitor } = state;
  const hive = visitedHive(state);
  if (!visitor || !hive) return undefined;
  const before = hive.storedMl;
  let stopped = false;
  if (visitor.kind === 'gecko') hive.slowed = true; // the torch would have sent it away before tonight
  else {
    stopped = visitor.kind === 'ants' ? hive.guardDays > 0 : state.story.offeredDay === state.clock.day;
    const share = visitor.kind === 'ants' ? visitorRules.antsShare : visitorRules.bearShare;
    if (!stopped) {
      hive.storedMl *= 1 - share;
      scaleSources(hive.sources, 1 - share);
    }
  }
  return { kind: visitor.kind, hiveId: hive.id, stopped, lostMl: before - hive.storedMl };
}

export const isDusk = (state: GameState): boolean => state.clock.minute >= visitorRules.duskMinute;
/** A gecko can be seen beside its hive from dusk. */
export const geckoAt = (state: GameState): Hive | undefined =>
  (state.visitor?.kind === 'gecko' && isDusk(state) ? visitedHive(state) : undefined);

export function shineTorch(state: GameState): Result {
  if (!geckoAt(state)) return refuse('not-found');
  state.visitor = null;
  return done;
}

export function fillGuard(state: GameState, hiveId: number): Result {
  const hive = state.hives.find(({ id }) => id === hiveId);
  if (!hive) return refuse('not-found');
  if (hive.guardDays === visitorRules.guardDays) return refuse('have-it');
  if (state.money < visitorRules.guardCost) return refuse('no-money');
  state.money -= visitorRules.guardCost;
  hive.guardDays = visitorRules.guardDays;
  return done;
}

/** Fruit at the forest edge. One a day counts, and tonight the bear leaves the hives alone (F19). */
export function offerFruit(state: GameState): Result {
  if (state.fruit < 1) return refuse('no-fruit');
  if (state.story.offeredDay === state.clock.day) return refuse('tomorrow');
  state.fruit -= 1;
  state.story.offerings += 1;
  state.story.offeredDay = state.clock.day;
  return done;
}
