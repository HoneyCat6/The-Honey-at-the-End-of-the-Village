import { nightMinute, orderRules } from '../data/rules.ts';
import type { FlagId } from '../data/story.ts';
import type { BuildingId, NpcId } from '../data/village.ts';
import { buildings, finaleSpots, npcIds, npcs, places } from '../data/village.ts';
import { yard } from '../data/yard.ts';
import { isHere } from './friends.ts';
import { wantedBuilding } from './shop.ts';
import type { GameState } from './state.ts';
import { hasFlag, junkLeft } from './state.ts';
import { currentStep } from './story.ts';
import { isBearFriend } from './visitors.ts';

interface Point {
  x: number;
  z: number;
}

/** Something the player can walk up to and use. */
export type Spot = Point & (
  | { kind: 'door' | 'box' | 'board' | 'shed' | 'stone' | 'tree' }
  | { kind: 'npc'; id: NpcId }
  | { kind: 'site'; id: BuildingId }
  | { kind: 'junk' | 'clue' | 'bear'; flag: FlagId }
);

export const isNight = (state: GameState): boolean => state.clock.minute >= nightMinute;

/** After dark on the last evening, everyone is at the mother tree until the choice is made. */
export const isGathering = (state: GameState): boolean =>
  isNight(state) && ['finale', 'choose'].includes(currentStep(state)?.id ?? '');

export function npcSpot(state: GameState, id: NpcId): Point {
  if (isGathering(state)) return finaleSpots[id];
  const { at, after } = npcs[id];
  return after && state.buildings.includes(after.building) ? after.at : at;
}

/** The next place on the trail, while the player is following Si Bulan. */
function trailNow(state: GameState): (Point & { flag: FlagId }) | undefined {
  if (currentStep(state)?.id !== 'follow') return undefined;
  return places.trail.map((spot, i) => ({ ...spot, flag: `trail${i + 1}` as FlagId })).find(({ flag }) => !hasFlag(state, flag));
}

/** Where Si Bulan can be seen, if at all. */
export const bearSpot = (state: GameState): Point | undefined =>
  trailNow(state) ?? (isBearFriend(state) ? places.bearHome : undefined);

export function spots(state: GameState): Spot[] {
  const list: Spot[] = [
    { kind: 'door', ...yard.door },
    { kind: 'box', x: yard.collectionBox.x, z: yard.collectionBox.z },
    ...npcIds.filter((id) => isHere(state, id)).map((id): Spot => ({ kind: 'npc', id, ...npcSpot(state, id) })),
    ...junkLeft(state).map((junk): Spot => ({ kind: 'junk', ...junk })),
  ];
  const { story } = state;
  const step = currentStep(state);
  if (story.chapter >= orderRules.fromChapter) list.push({ kind: 'board', ...places.board });
  if (state.buildings.includes('bridge')) list.push({ kind: 'shed', ...places.shed });
  if (step?.id === 'bearFriend' || (story.chapter >= 4 && !isBearFriend(state))) list.push({ kind: 'stone', ...places.stone });
  const site = state.building ?? wantedBuilding(state);
  if (site) list.push({ kind: 'site', id: site, ...buildings[site].sign });
  if (step?.id === 'clues') {
    places.clues.forEach((spot, i) => {
      const flag = `clue${i + 1}` as FlagId;
      if (!hasFlag(state, flag)) list.push({ kind: 'clue', flag, ...spot });
    });
  }
  const trail = trailNow(state);
  if (trail) list.push({ kind: 'bear', ...trail });
  if (step?.id === 'finale') list.push({ kind: 'tree', ...places.treeSpot });
  return list;
}

/** Places that would move the story forward now, for the markers and the arrow on the task card. */
export function goalSpots(state: GameState): Point[] {
  const step = currentStep(state);
  if (!step) return [];
  const { goal } = step;
  return spots(state).filter((spot) => {
    switch (goal.do) {
      case 'talk': return spot.kind === 'npc' && spot.id === goal.who;
      case 'build': return spot.kind === 'site';
      case 'befriendBear': return spot.kind === 'stone' && state.story.offeredDay !== state.clock.day;
      case 'flags':
        if (step.id === 'solve') return spot.kind === 'npc' && spot.id === 'meiling';
        if (step.id === 'invite') return spot.kind === 'npc' && goal.flags.includes(`invite.${spot.id}` as FlagId) && !hasFlag(state, `invite.${spot.id}` as FlagId);
        return ['junk', 'clue', 'bear', 'tree'].includes(spot.kind);
      case 'choose': return spot.kind === 'npc' && spot.id === 'zul';
      default: return false;
    }
  }).concat(step.id === 'lastHive' ? state.hives.slice(0, 1).map((hive) => ({ kind: 'door', x: hive.x, z: hive.z })) : []);
}
