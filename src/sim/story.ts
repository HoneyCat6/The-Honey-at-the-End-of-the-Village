import { groveRules, visitorRules } from '../data/rules.ts';
import type { Step } from '../data/story.ts';
import { chapters } from '../data/story.ts';
import type { NpcId } from '../data/village.ts';
import { countTalk } from './friends.ts';
import { groveInBloom } from './plants.ts';
import type { GameState } from './state.ts';
import { hasFlag } from './state.ts';

/** Undefined in free play. */
export const currentStep = ({ story }: GameState): Step | undefined => chapters[story.chapter]?.[story.step];

/** How far the current goal is, as [have, need]. */
export function progress(state: GameState, { goal }: Step): [have: number, need: number] {
  switch (goal.do) {
    case 'talk': return [0, 1]; // only talkTo() finishes it
    case 'flags': return [goal.flags.filter((flag) => hasFlag(state, flag)).length, goal.flags.length];
    case 'sell': return [Math.min(state.stats.sold, goal.count), goal.count];
    case 'hives': return [Math.min(state.hives.length, goal.count), goal.count];
    case 'flavours': return [Math.min(state.stats.types.length, goal.count), goal.count];
    case 'build': return [state.buildings.includes(goal.building) ? 1 : 0, 1];
    case 'befriendBear': return [Math.min(state.story.offerings, visitorRules.offerings), visitorRules.offerings];
    case 'grove': return [Math.min(groveInBloom(state), groveRules.needed), groveRules.needed];
    case 'choose': return [state.story.ending ? 1 : 0, 1];
  }
}

function finish(state: GameState, step: Step): Step {
  const { story } = state;
  if (step.photo && !story.photos.includes(step.photo)) story.photos.push(step.photo);
  story.step += 1;
  if (story.step >= chapters[story.chapter]!.length) {
    story.chapter += 1;
    story.step = 0;
  }
  return step;
}

/** Finishes the current step if its goal is met. Returns it, so its scene can be shown. */
export function advanceStory(state: GameState): Step | undefined {
  const step = currentStep(state);
  if (!step) return undefined;
  const [have, need] = progress(state, step);
  return have >= need ? finish(state, step) : undefined;
}

/** Talks to someone. Returns the story step this finished, if any; otherwise it is small talk. */
export function talkTo(state: GameState, who: NpcId): Step | undefined {
  countTalk(state, who);
  const step = currentStep(state);
  return step?.goal.do === 'talk' && step.goal.who === who ? finish(state, step) : undefined;
}
