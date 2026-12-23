/** A computer player that follows a simple plan with the real rules. Used by balance.ts and the full-story test. */
import type { Grade, PlantKind } from '../src/data/rules.ts';
import { groveRules, hiveRules, plantRules, startRules } from '../src/data/rules.ts';
import { grove } from '../src/data/village.ts';
import type { Night } from '../src/sim/day.ts';
import { endOfDay } from '../src/sim/day.ts';
import { hiveCost, inRange, nectarCapacity, splitHive, storageLimitMl } from '../src/sim/hives.ts';
import { harvest, putInBox, safeHarvestMl } from '../src/sim/honey.ts';
import { deliver, readyFor } from '../src/sim/orders.ts';
import { isBlooming, plantSeed, waterPlant } from '../src/sim/plants.ts';
import { nextRandom } from '../src/sim/rng.ts';
import { buyFruit, startBuilding } from '../src/sim/shop.ts';
import type { GameState } from '../src/sim/state.ts';
import { inGrove, isTileUsed, limits, setFlag } from '../src/sim/state.ts';
import { advanceStory, currentStep, talkTo } from '../src/sim/story.ts';
import { todayIn } from '../src/sim/time.ts';
import { fillGuard, offerFruit, shineTorch, visitedHive } from '../src/sim/visitors.ts';

export interface Habits {
  /** Chance of remembering each small job. */
  care: number;
  /** Chance of each harvest grade. */
  grades: Record<Grade, number>;
  cheapFirst?: boolean;
}

export interface DayReport {
  /** Waterings wanted, and those missed because energy ran out. */
  needed: number;
  tooTired: number;
  /** The chapter whose building was paid for today. */
  paidChapter: number | undefined;
  night: Night;
}

const cheapestPlant = Math.min(...Object.values(plantRules).map((plant) => plant.cost));

export function makeRoll(seed: number): () => number {
  let rng = seed;
  return () => {
    const next = nextRandom(rng);
    rng = next.rng;
    return next.value;
  };
}

/** Plays one whole day and sleeps. `onStep` is called at every point of the story, for tests. */
export function playDay(state: GameState, habits: Habits, roll: () => number, seasons: boolean, onStep: () => void = () => {}): DayReport {
  const today = todayIn(state, seasons);
  const report = { needed: 0, tooTired: 0, paidChapter: followStory(state, onStep) };

  // Harvest a hive when tonight's honey would no longer fit.
  for (const hive of state.hives) {
    const full = hive.storedMl + nectarCapacity(hive) * hiveRules.mlPerNectar > storageLimitMl(hive);
    if (full && roll() < habits.care) harvest(state, hive.id, safeHarvestMl(hive), pickGrade(habits, roll()));
  }

  // Water the plants that give the most first.
  if (today.needsWater) {
    const blooming = state.plants
      .filter((plant) => isBlooming(plant) && !inGrove(plant))
      .sort((a, b) => plantRules[b.kind].nectar - plantRules[a.kind].nectar);
    for (const plant of blooming) {
      if (plant.watered || roll() >= habits.care) continue;
      report.needed += 1;
      if (!waterPlant(state, plant.id).ok) report.tooTired += 1;
    }
  }

  for (const order of [...state.orders]) if (readyFor(state, order) >= order.count) deliver(state, order.id, today);
  for (const { type, grade, count } of [...state.bottles]) putInBox(state, type, grade, count);
  buy(state, habits.cheapFirst ?? false);

  // At dusk, deal with tonight's visitor.
  state.clock.minute = 23 * 60;
  const visited = visitedHive(state);
  if (visited && roll() < habits.care) {
    if (state.visitor?.kind === 'ants') fillGuard(state, visited.id);
    if (state.visitor?.kind === 'gecko') shineTorch(state);
  }
  return { ...report, night: endOfDay(state, today, 'slept') };
}

/** Does everything the story asks for that can be done today. */
function followStory(state: GameState, onStep: () => void): number | undefined {
  let paid: number | undefined;
  for (;;) {
    onStep();
    const step = currentStep(state);
    if (!step) return paid;
    const { goal } = step;
    const { chapter } = state.story;
    if (goal.do === 'talk') talkTo(state, goal.who);
    else {
      if (goal.do === 'flags') goal.flags.forEach((flag) => setFlag(state, flag));
      if (goal.do === 'build' && startBuilding(state, goal.building).ok) paid = chapter;
      if (goal.do === 'befriendBear' && buyFruit(state).ok) offerFruit(state);
      if (goal.do === 'grove') plantGrove(state);
      if (goal.do === 'choose') state.story.ending = 'coop';
      if (!advanceStory(state)) return paid;
    }
  }
}

function plantGrove(state: GameState): void {
  for (let x = grove.left; x < grove.right && state.plants.filter(inGrove).length < groveRules.needed; x++) {
    if (!plantSeed(state, 'airMata', x, grove.south).ok) return;
  }
}

function pickGrade({ grades }: Habits, value: number): Grade {
  if (value < grades.A) return 'A';
  return value < grades.A + grades.B ? 'B' : 'C';
}

/** Buys whatever is useful and affordable: hives when a colony can be split, plants while bees go hungry. */
function buy(state: GameState, cheapFirst: boolean): void {
  const most = limits(state);
  for (;;) {
    const parent = [...state.hives].sort((a, b) => b.strength - a.strength)[0]!;
    // Finding a tile is slow, so first check that something can be bought at all.
    const canSplit = state.hives.length < most.hives && parent.strength >= hiveRules.splitNeedsStrength;
    if (canSplit && state.money >= hiveCost(state)) {
      const tile = bestTile(state, state.plants);
      if (splitHive(state, parent.id, tile.x, tile.z).ok) continue;
    }

    // Plan for hives one strength bigger than today, because plants need days to bloom.
    const inYard = state.plants.filter((plant) => !inGrove(plant));
    const wanted = state.hives.reduce((sum, hive) => sum + nectarCapacity(hive) + hiveRules.nectarPerStrength, 0);
    const planted = inYard.reduce((sum, plant) => sum + plantRules[plant.kind].nectar, 0);
    if (planted >= wanted || inYard.length >= most.plants || state.money < cheapestPlant) return;
    const tile = bestTile(state, state.hives);
    const kinds = (Object.keys(plantRules) as PlantKind[])
      .filter((kind) => kind !== 'senduduk')
      .sort((a, b) => cheapFirst
        ? plantRules[a].cost - plantRules[b].cost
        : plantRules[b].nectar - plantRules[a].nectar);
    // Three flavours need three kinds of flower, so plant what is missing first.
    if (currentStep(state)?.id === 'threeFlavours') kinds.sort((a, b) => Number(hasKind(state, a)) - Number(hasKind(state, b)));
    if (!kinds.some((kind) => plantSeed(state, kind, tile.x, tile.z).ok)) return;
  }
}

const hasKind = (state: GameState, kind: PlantKind): boolean => state.plants.some((plant) => plant.kind === kind);

/** The free tile near the first hive that is in range of the most targets. */
function bestTile(state: GameState, targets: readonly { x: number; z: number }[]): { x: number; z: number } {
  let best = { x: 0, z: 0, score: -Infinity };
  const { hive } = startRules;
  for (let x = hive.x - 6; x <= hive.x + 6; x++) {
    for (let z = hive.z - 6; z <= hive.z + 6; z++) {
      const reached = targets.filter((target) => inRange({ x, z }, target)).length;
      const score = reached - Math.hypot(x - hive.x, z - hive.z) / 100;
      if (score > best.score && !isTileUsed(state, x, z)) best = { x, z, score };
    }
  }
  return best;
}
