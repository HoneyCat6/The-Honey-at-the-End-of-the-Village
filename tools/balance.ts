/**
 * Pacing simulation (PRD 6.8). Computer players follow the whole story with the real rules in
 * src/sim. Run it with `npm run balance` before and after changing any number.
 *
 * Orders are filled when the right bottles happen to be there. Left out: Senduduk, parcels planned
 * ahead, meals, better tools, friendship and walking time.
 */
import type { Grade } from '../src/data/rules.ts';
import { chapterRules, energyRules, timeRules } from '../src/data/rules.ts';
import { newGame } from '../src/sim/state.ts';
import { makeRoll, playDay } from './player.ts';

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

const runs = 200; // different random seeds per player
const giveUpDay = 400;

interface Options {
  seasons: boolean;
  /** Buy the cheapest plant first, instead of the best one the player can afford. */
  cheapFirst?: boolean;
}

interface Run {
  /** Day each chapter's building was paid for. */
  paidDays: number[];
  bottles: number;
  earned: number;
  /** Plants left dry because energy ran out, as a share of all that needed water, by chapter. */
  tiredShare: number[];
}

function play(player: Player, seed: number, { seasons, cheapFirst = false }: Options): Run {
  const state = newGame(seed);
  const run: Run = { paidDays: [], bottles: 0, earned: 0, tiredShare: [] };
  const roll = makeRoll(seed);
  let needed = 0;
  let tooTired = 0;
  while (run.paidDays.length < chapterRules.length - 1 && state.clock.day < giveUpDay) {
    const day = state.clock.day;
    const report = playDay(state, { ...player, cheapFirst }, roll, seasons);
    needed += report.needed;
    tooTired += report.tooTired;
    if (report.paidChapter === undefined) continue;
    run.paidDays.push(day);
    run.tiredShare.push(needed ? tooTired / needed : 0);
    needed = tooTired = 0;
  }
  run.bottles = state.stats.sold;
  run.earned = state.stats.earned;
  return run;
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
