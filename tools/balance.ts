/**
 * Pacing simulation (PRD 6.8). Computer players follow a simple plan using the real rules in
 * src/sim. Run it with `npm run balance` before and after changing any number.
 *
 * Left out, as in the PRD: Senduduk, orders, night threats, side activities and walking time.
 */
import type { Grade, PlantKind } from '../src/data/rules.ts';
import { chapterRules, energyRules, hiveRules, plantRules, timeRules } from '../src/data/rules.ts';
import { endOfDay } from '../src/sim/day.ts';
import { inRange, nectarCapacity, splitHive, storageLimitMl } from '../src/sim/hives.ts';
import { bottlePrice, harvest, putInBox, safeHarvestMl } from '../src/sim/honey.ts';
import { plantSeed, waterPlant } from '../src/sim/plants.ts';
import { nextRandom } from '../src/sim/rng.ts';
import type { GameState } from '../src/sim/state.ts';
import { isTileUsed, newGame } from '../src/sim/state.ts';
import { todayFor } from '../src/sim/time.ts';

interface Player {
  name: string;
  /** Chance of remembering to water each plant, and to check each hive. The PRD calls this yield. */
  care: number;
  /** Chance of each harvest grade, chosen so a bottle earns about `prdPrice`. */
  grades: Record<Grade, number>;
  prdPrice: number;
  /** Day each chapter was paid in PRD 6.8. */
  prdDays: number[];
  prdFirstDayNoSeasons: number;
}

const players: Player[] = [
  { name: 'Careless', care: 0.6, grades: { A: 0, B: 0.05, C: 0.95 }, prdPrice: 20, prdDays: [22, 33, 47, 61, 78], prdFirstDayNoSeasons: 21 },
  { name: 'Average', care: 0.8, grades: { A: 0.25, B: 0.45, C: 0.3 }, prdPrice: 26, prdDays: [12, 23, 32, 41, 51], prdFirstDayNoSeasons: 13 },
  { name: 'Skilled', care: 0.95, grades: { A: 0.67, B: 0.33, C: 0 }, prdPrice: 32, prdDays: [11, 21, 28, 34, 42], prdFirstDayNoSeasons: 11 },
];

const chapterOneHives = 3; // the goal of Chapter 1 (PRD 4.3)
const cheapestPlant = Math.min(...Object.values(plantRules).map((plant) => plant.cost));
const runs = 200; // different random seeds per player
const giveUpDay = 400;

interface Options {
  seasons: boolean;
  /** Buy the cheapest plant first, instead of the best one the player can afford. */
  cheapFirst?: boolean;
}

interface Run {
  paidDays: number[];
  bottles: number;
  earned: number;
  /** Plants left dry because energy ran out, as a share of all that needed water, by chapter. */
  tiredShare: number[];
}

function play(player: Player, seed: number, { seasons, cheapFirst = false }: Options): Run {
  const state = newGame();
  const run: Run = { paidDays: [], bottles: 0, earned: 0, tiredShare: [] };
  let rng = seed;
  const roll = () => {
    const next = nextRandom(rng);
    rng = next.rng;
    return next.value;
  };
  let needed = 0;
  let tooTired = 0;

  while (run.paidDays.length < chapterRules.length - 1 && state.clock.day < giveUpDay) {
    const today = todayFor(state.clock.day, seasons);
    const chapterPaid = payChapter(state);

    // Harvest a hive when tonight's honey would no longer fit.
    for (const hive of state.hives) {
      const full = hive.storedMl + nectarCapacity(hive) * hiveRules.mlPerNectar > storageLimitMl(hive);
      if (full && roll() < player.care) harvest(state, hive.id, safeHarvestMl(hive), pickGrade(player, roll()));
    }

    // Water the plants that give the most first.
    if (today.needsWater) {
      const blooming = state.plants
        .filter((plant) => plant.age >= plantRules[plant.kind].daysToBloom)
        .sort((a, b) => plantRules[b.kind].nectar - plantRules[a.kind].nectar);
      for (const plant of blooming) {
        if (roll() >= player.care) continue;
        needed += 1;
        if (!waterPlant(state, plant.id).ok) tooTired += 1;
      }
    }

    for (const { type, grade, count } of [...state.bottles]) {
      putInBox(state, type, grade, count);
      run.bottles += count;
      run.earned += count * bottlePrice(type, grade, today.season);
    }

    const soldFirstBottle = state.story.chapter === 0 && state.box.length > 0;
    buy(state, cheapFirst);

    const paidOn = state.clock.day;
    endOfDay(state, today, 'slept');
    // A paid building opens after one night, and the next chapter starts with it (PRD 6.7).
    if (chapterPaid) {
      run.paidDays.push(paidOn);
      run.tiredShare.push(needed ? tooTired / needed : 0);
      needed = tooTired = 0;
    }
    if (chapterPaid || soldFirstBottle) state.story.chapter = Math.min(state.story.chapter + 1, chapterRules.length - 1);
  }
  return run;
}

function payChapter(state: GameState): boolean {
  const { chapter } = state.story;
  if (chapter === 0 || state.money < chapterRules[chapter]!.cost) return false;
  if (chapter === 1 && state.hives.length < chapterOneHives) return false;
  state.money -= chapterRules[chapter]!.cost;
  return true;
}

function pickGrade({ grades }: Player, value: number): Grade {
  if (value < grades.A) return 'A';
  return value < grades.A + grades.B ? 'B' : 'C';
}

/** Buys whatever is useful and affordable: hives when a colony can be split, plants while bees go hungry. */
function buy(state: GameState, cheapFirst: boolean): void {
  const limits = chapterRules[state.story.chapter]!;
  for (;;) {
    const parent = [...state.hives].sort((a, b) => b.strength - a.strength)[0]!;
    // Finding a tile is slow, so first check that something can be bought at all.
    const canSplit = state.hives.length < limits.hives && parent.strength >= hiveRules.splitNeedsStrength;
    if (canSplit && state.money >= hiveRules.newHiveCost) {
      const tile = bestTile(state, state.plants);
      if (splitHive(state, parent.id, tile.x, tile.z).ok) continue;
    }

    // Plan for hives one strength bigger than today, because plants need days to bloom.
    const wanted = state.hives.reduce((sum, hive) => sum + nectarCapacity(hive) + hiveRules.nectarPerStrength, 0);
    const planted = state.plants.reduce((sum, plant) => sum + plantRules[plant.kind].nectar, 0);
    if (planted >= wanted || state.plants.length >= limits.plants || state.money < cheapestPlant) return;
    const tile = bestTile(state, state.hives);
    const kinds = (Object.keys(plantRules) as PlantKind[])
      .filter((kind) => kind !== 'senduduk')
      .sort((a, b) => cheapFirst
        ? plantRules[a].cost - plantRules[b].cost
        : plantRules[b].nectar - plantRules[a].nectar);
    if (!kinds.some((kind) => plantSeed(state, kind, tile.x, tile.z).ok)) return;
  }
}

/** The free tile near the first hive that is in range of the most targets. */
function bestTile(state: GameState, targets: readonly { x: number; z: number }[]): { x: number; z: number } {
  let best = { x: 0, z: 0, score: -Infinity };
  for (let x = -6; x <= 6; x++) {
    for (let z = -6; z <= 6; z++) {
      const reached = targets.filter((target) => inRange({ x, z }, target)).length;
      const score = reached - Math.hypot(x, z) / 100;
      if (score > best.score && !isTileUsed(state, x, z)) best = { x, z, score };
    }
  }
  return best;
}

const median = (values: number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!;

function summarise(player: Player, options: Options) {
  const results = Array.from({ length: runs }, (_, i) => play(player, i + 1, options));
  const chapters = player.prdDays.map((_, i) => i);
  return {
    days: chapters.map((i) => median(results.map((run) => run.paidDays[i] ?? giveUpDay))),
    tired: chapters.map((i) => median(results.map((run) => run.tiredShare[i] ?? 0))),
    price: results.reduce((sum, run) => sum + run.earned, 0) / results.reduce((sum, run) => sum + run.bottles, 0),
  };
}

const minutesPerDay = (timeRules.midnightMinute - timeRules.wakeMinute) / timeRules.gameMinutesPerSecond / 60;

function printTable(title: string, rows: string[][]): void {
  const widths = rows[0]!.map((_, column) => Math.max(...rows.map((row) => row[column]!.length)));
  console.log(`\n${title}`);
  rows.forEach((row, i) => {
    console.log(`| ${row.map((cell, column) => cell.padEnd(widths[column]!)).join(' | ')} |`);
    if (i === 0) console.log(`|${widths.map((width) => '-'.repeat(width + 2)).join('|')}|`);
  });
}

const signed = (difference: number): string => (difference > 0 ? `+${difference}` : `${difference}`);
const header = ['Player type', 'Ch. 1 paid', 'Ch. 2', 'Ch. 3', 'Ch. 4', 'Ch. 5'];

console.log(`Pacing simulation: median of ${runs} games per player, energy ${energyRules.max} a day.`);
const real = players.map((player) => summarise(player, { seasons: true }));
const calm = players.map((player) => summarise(player, { seasons: false }));
const cheap = players.map((player) => summarise(player, { seasons: false, cheapFirst: true }));

printTable('With seasons, as in PRD 6.8', [
  [...header, `Total at ${minutesPerDay} min per day`, 'RM a bottle (PRD)'],
  ...players.map((player, i) => [
    player.name,
    ...real[i]!.days.map(String),
    `${((real[i]!.days.at(-1)! * minutesPerDay) / 60).toFixed(1)} h`,
    `${real[i]!.price.toFixed(1)} (${player.prdPrice})`,
  ]),
]);
printTable('Difference from PRD 6.8, in days (* is more than 3)', [
  header,
  ...players.map((player, i) => [
    player.name,
    ...real[i]!.days.map((day, chapter) => {
      const difference = day - player.prdDays[chapter]!;
      return signed(difference) + (Math.abs(difference) > 3 ? ' *' : '');
    }),
  ]),
]);
printTable('Seasons off, as in the first release', [
  [...header, 'PRD Ch. 1'],
  ...players.map((player, i) => [player.name, ...calm[i]!.days.map(String), String(player.prdFirstDayNoSeasons)]),
]);
printTable('Seasons off, buying the cheapest plant first', [
  header,
  ...players.map((player, i) => [player.name, ...cheap[i]!.days.map(String)]),
]);
printTable('Waterings missed because energy ran out', [
  header,
  ...players.map((player, i) => [player.name, ...real[i]!.tired.map((share) => `${Math.round(share * 100)}%`)]),
]);

const onTarget = (day: number) => `day ${day}, ${day >= 10 && day <= 14 ? 'on target' : 'OFF TARGET'}`;
console.log('\nTarget: the average player pays Chapter 1 between day 10 and 14. In the first release:');
console.log(`  buying the best plant they can afford: ${onTarget(calm[1]!.days[0]!)}`);
console.log(`  buying the cheapest plant first: ${onTarget(cheap[1]!.days[0]!)}`);
