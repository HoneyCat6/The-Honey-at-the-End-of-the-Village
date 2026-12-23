import { describe, expect, it } from 'vitest';
import { friendRules, perkRules, priceRules, shopRules, visitorRules } from '../../../src/data/rules.ts';
import { npcIds } from '../../../src/data/village.ts';
import { endOfDay } from '../../../src/sim/day.ts';
import { countTalk, friendLevel, giveBottle, hasPerk } from '../../../src/sim/friends.ts';
import { hiveCost, storageLimitMl } from '../../../src/sim/hives.ts';
import { addOrders, deliver, readyFor } from '../../../src/sim/orders.ts';
import { waterPlant } from '../../../src/sim/plants.ts';
import { buyCan, buyFruit, buyRoomy, eat, startBuilding } from '../../../src/sim/shop.ts';
import type { GameState, Order } from '../../../src/sim/state.ts';
import { newGame } from '../../../src/sim/state.ts';
import { seasonTomorrow, todayFor, todayIn } from '../../../src/sim/time.ts';
import { chooseVisitor, fillGuard, isBearFriend, offerFruit, shineTorch } from '../../../src/sim/visitors.ts';
import { addHive, addPlant, dryDay, emptyGame } from './helpers.ts';

const order = (change: Partial<Order> = {}): Order =>
  ({ id: 1, who: 'kakyam', type: 'belimbing', grade: 'B', count: 3, days: 2, parcel: false, ...change });

describe('F8 orders', () => {
  it('pays each bottle its own price plus 25%, worst good-enough grade first', () => {
    const state = emptyGame();
    state.orders = [order()];
    state.bottles = [
      { type: 'belimbing', grade: 'A', count: 5 }, { type: 'belimbing', grade: 'B', count: 2 },
      { type: 'belimbing', grade: 'C', count: 9 }, { type: 'campur', grade: 'A', count: 9 },
    ];
    expect(readyFor(state, state.orders[0]!)).toBe(7);
    const { earned } = deliver(state, 1, dryDay);
    const { A, B } = priceRules.base;
    expect(earned).toBeCloseTo((2 * B + A) * priceRules.single * 1.25, 1);
    expect(state.money).toBeCloseTo(1000 + earned!, 1);
    expect(state.bottles.map(({ count }) => count)).toEqual([4, 9, 9]);
    expect(state.orders).toEqual([]);
    expect(state.friends.kakyam.points).toBe(friendRules.order);
  });

  it('refuses without enough bottles, and changes nothing', () => {
    const state = emptyGame();
    state.orders = [order()];
    state.bottles = [{ type: 'belimbing', grade: 'B', count: 2 }];
    const before = structuredClone(state);
    expect(deliver(state, 1, dryDay)).toEqual({ ok: false, reason: 'not-enough-bottles' });
    expect(state).toEqual(before);
  });

  it('pays a parcel the next morning', () => {
    const state = emptyGame();
    addHive(state, 0, 0, 1);
    state.orders = [order({ parcel: true, count: 5 })];
    state.bottles = [{ type: 'belimbing', grade: 'B', count: 5 }];
    const { earned } = deliver(state, 1, dryDay);
    expect(state.money).toBe(1000);
    endOfDay(state, dryDay, 'slept');
    expect(state.money).toBeCloseTo(1000 + earned!, 2);
    expect(state.owed).toBe(0);
  });

  it('fills the board to three, only with honey the garden could make, and drops late orders', () => {
    const state = newGame(5);
    state.story.chapter = 2;
    for (let i = 0; i < 60; i++) {
      addOrders(state);
      expect(state.orders.length).toBeLessThanOrEqual(3);
      for (const { type, count, who } of state.orders) {
        expect(['campur', 'airMata', 'belimbing']).toContain(type);
        expect(count).toBeGreaterThan(0);
        expect(['nekjah', 'kakyam', 'ravi']).toContain(who);
      }
      if (i % 3 === 0) state.orders.splice(0, 1);
    }
    for (let i = 0; i < 4; i++) {
      state.story.chapter = 0; // no new ones
      endOfDay(state, dryDay, 'slept');
    }
    expect(state.orders).toEqual([]);
  });
});

describe('F9 ants', () => {
  const night = (guard: boolean) => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 3, { storedMl: 200, sources: { belimbing: 200 } });
    if (guard) fillGuard(state, hive.id);
    state.visitor = { kind: 'ants', hiveId: hive.id };
    const { visit } = endOfDay(state, dryDay, 'slept');
    return { hive, visit };
  };

  it('eat a fifth of one hive when there is no guard', () => {
    const { hive, visit } = night(false);
    expect(hive.storedMl).toBeCloseTo(160);
    expect(hive.sources.belimbing).toBeCloseTo(160);
    expect(visit).toMatchObject({ kind: 'ants', stopped: false, lostMl: 40 });
  });

  it('are always stopped by a filled guard, which lasts exactly five nights', () => {
    expect(night(true)).toMatchObject({ hive: { storedMl: 200 }, visit: { stopped: true } });
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 3, { storedMl: 300 });
    fillGuard(state, hive.id);
    expect(fillGuard(state, hive.id)).toEqual({ ok: false, reason: 'have-it' });
    for (let i = 0; i < visitorRules.guardDays; i++) {
      state.visitor = { kind: 'ants', hiveId: hive.id };
      endOfDay(state, dryDay, 'slept');
    }
    expect(hive.storedMl).toBe(300);
    state.visitor = { kind: 'ants', hiveId: hive.id };
    endOfDay(state, dryDay, 'slept');
    expect(hive.storedMl).toBeCloseTo(240);
  });
});

describe('night visitors', () => {
  it('come at most one night in three, and never in the Prologue', () => {
    for (const chapter of [0, 1, 2, 3, 5]) {
      const state = newGame(3);
      state.story.chapter = chapter;
      state.hives[0]!.strength = 4;
      const days: number[] = [];
      for (; state.clock.day < 300; state.clock.day++) {
        chooseVisitor(state);
        if (state.visitor) days.push(state.clock.day);
      }
      if (chapter === 0) expect(days).toEqual([]);
      else expect(days.length).toBeGreaterThan(40);
      days.slice(1).forEach((day, i) => expect(day - days[i]!).toBeGreaterThanOrEqual(3));
    }
  });

  it('gecko: costs one night of growth unless the torch sends it away at dusk', () => {
    const grown = (torch: boolean) => {
      const state = emptyGame();
      const hive = addHive(state, 0, 0, 1);
      for (let x = 1; x <= 2; x++) addPlant(state, 'belimbing', x, 0);
      state.visitor = { kind: 'gecko', hiveId: hive.id };
      expect(shineTorch(state)).toEqual({ ok: false, reason: 'not-found' }); // too early
      state.clock.minute = 19 * 60;
      if (torch) shineTorch(state);
      for (let i = 0; i < 2; i++) {
        for (const plant of state.plants) plant.watered = true;
        state.visitor = i === 0 ? state.visitor : null;
        endOfDay(state, dryDay, 'slept');
      }
      return hive.strength;
    };
    expect(grown(true) - grown(false)).toBeCloseTo(0.25);
  });

  it('F19: five fruits, one a day, make friends with the bear, and then it never raids', () => {
    const state = newGame(9);
    state.story.chapter = 4;
    Object.assign(state.hives[0]!, { strength: 4, storedMl: 200 });
    expect(offerFruit(state)).toEqual({ ok: false, reason: 'no-fruit' });
    for (let i = 0; i < 5; i++) {
      buyFruit(state);
      buyFruit(state);
      expect(offerFruit(state).ok).toBe(true);
      expect(offerFruit(state)).toEqual({ ok: false, reason: 'tomorrow' });
      state.visitor = { kind: 'bear', hiveId: 1 };
      const before = state.hives[0]!.storedMl;
      expect(endOfDay(state, dryDay, 'slept').visit?.stopped).toBe(true);
      expect(state.hives[0]!.storedMl).toBeGreaterThanOrEqual(before);
    }
    expect(isBearFriend(state)).toBe(true);
    for (let day = 0; day < 200; day++) {
      state.clock.day += 1;
      chooseVisitor(state);
      expect(state.visitor?.kind).not.toBe('bear');
    }
  });

  it('F19: a hungry bear takes honey but never weakens the colony', () => {
    const state = emptyGame();
    const hive = addHive(state, 0, 0, 4, { storedMl: 200 });
    state.visitor = { kind: 'bear', hiveId: hive.id };
    endOfDay(state, dryDay, 'slept');
    expect(hive).toMatchObject({ storedMl: 120, strength: 4 });
    expect(state.player.energy).toBe(100);
  });
});

describe('friends and shops', () => {
  const befriend = (state: GameState, level: number) => {
    for (const id of npcIds) state.friends[id].points = friendRules.levels[level - 1]!;
  };

  it('counts one talk and one gift a day, and favourites count more', () => {
    const state = emptyGame();
    state.bottles = [{ type: 'belimbing', grade: 'C', count: 2 }, { type: 'campur', grade: 'C', count: 1 }];
    countTalk(state, 'kakyam');
    countTalk(state, 'kakyam');
    expect(state.friends.kakyam.points).toBe(1);
    expect(giveBottle(state, 'kakyam', 'belimbing', 'C').ok).toBe(true);
    expect(state.friends.kakyam.points).toBe(6);
    expect(giveBottle(state, 'kakyam', 'campur', 'C')).toEqual({ ok: false, reason: 'tomorrow' });
    expect(state.bottles.map(({ count }) => count)).toEqual([1, 1]);
    expect(friendLevel(state, 'kakyam')).toBe(1);
  });

  it('helps out from level 3', () => {
    const state = emptyGame();
    befriend(state, 2);
    expect(hasPerk(state, 'ravi')).toBe(false);
    befriend(state, 3);
    expect(hiveCost(state)).toBe(40 - perkRules.ravi.hiveDiscount);
    addPlant(state, 'airMata', 0, 0, { watered: false });
    waterPlant(state, state.plants[0]!.id);
    expect(state.player.energy).toBe(99);
    buyFruit(state);
    expect(state).toMatchObject({ fruit: 1, money: 1000 });
  });

  it('sells a meal a day, bigger cans and bigger honey boxes', () => {
    const state = emptyGame();
    expect(eat(state)).toEqual({ ok: false, reason: 'full' });
    state.player.energy = 10;
    eat(state);
    expect(state).toMatchObject({ money: 1000 - shopRules.meal.cost, player: { energy: 50 } });
    expect(eat(state)).toEqual({ ok: false, reason: 'tomorrow' });

    for (let x = 0; x < 5; x++) addPlant(state, 'airMata', x, 0, { watered: false });
    buyCan(state);
    waterPlant(state, state.plants[0]!.id);
    expect(state.plants.map(({ watered }) => watered)).toEqual([true, true, false, false, false]);
    buyCan(state);
    expect(buyCan(state)).toEqual({ ok: false, reason: 'have-it' });

    const hive = addHive(state, 0, 2, 2);
    buyRoomy(state, hive.id);
    expect(storageLimitMl(hive)).toBe(300);
  });

  it('repairs only the building the story asks for, and opens it after one night', () => {
    const state = newGame();
    Object.assign(state.story, { chapter: 1, step: 2 });
    state.money = 79;
    expect(startBuilding(state, 'workshop')).toEqual({ ok: false, reason: 'locked' });
    expect(startBuilding(state, 'hall')).toEqual({ ok: false, reason: 'no-money' });
    state.money = 80;
    expect(startBuilding(state, 'hall').ok).toBe(true);
    expect(startBuilding(state, 'hall')).toEqual({ ok: false, reason: 'have-it' });
    expect(state).toMatchObject({ money: 0, buildings: [], building: 'hall' });
    expect(endOfDay(state, dryDay, 'slept').opened).toBe('hall');
    expect(state).toMatchObject({ buildings: ['hall'], building: null });
  });
});

describe('F15 seasons', () => {
  it('are announced exactly one day ahead, and the story can bring its own rain', () => {
    const announced = Array.from({ length: 24 }, (_, i) => seasonTomorrow(i + 1, true)).flatMap((season, i) => (season ? [[i + 1, season]] : []));
    expect(announced).toEqual([[8, 'bunga'], [16, 'tengkujuh'], [24, 'kemarau']]);
    for (const [day, season] of announced) expect(todayFor((day as number) + 1, true).season).toBe(season);
    const state = newGame();
    expect(todayIn(state, true).raining).toBe(false);
    Object.assign(state.story, { chapter: 4, step: 3 });
    expect(todayIn(state, true)).toEqual({ season: 'kemarau', needsWater: false, raining: true });
  });
});
