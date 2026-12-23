import type { Grade, PlantKind } from '../data/rules.ts';
import { friendRules, orderRules } from '../data/rules.ts';
import { npcIds } from '../data/village.ts';
import { isHere } from './friends.ts';
import { bottlePrice, earn } from './honey.ts';
import { roll } from './rng.ts';
import type { Bottles, GameState, HoneyType, Order, Result } from './state.ts';
import { done, nextId, refuse, toSen } from './state.ts';
import type { Today } from './time.ts';

const gradeOrder: Grade[] = ['A', 'B', 'C'];
const between = (state: GameState, low: number, high: number): number => low + Math.floor(roll(state) * (high - low + 1));

/** Step 8 of PRD 6.9. A missed order simply goes away. */
export function countOrderDays(state: GameState): void {
  for (const order of state.orders) order.days -= 1;
  state.orders = state.orders.filter((order) => order.days > 0);
}

/** One new order each morning until the board is full, and one parcel at a time once the shed is open. */
export function addOrders(state: GameState): void {
  if (state.story.chapter < orderRules.fromChapter) return;
  if (state.orders.filter((order) => !order.parcel).length < orderRules.open) state.orders.push(newOrder(state, false));
  if (state.buildings.includes('bridge') && !state.orders.some((order) => order.parcel)) state.orders.push(newOrder(state, true));
}

function newOrder(state: GameState, parcel: boolean): Order {
  // Only honey the player's own plants could make, so every order is possible.
  const types: HoneyType[] = ['campur', ...new Set<PlantKind>(state.plants.map((plant) => plant.kind))];
  const people = npcIds.filter((id) => id !== 'paksumat' && isHere(state, id));
  const luck = roll(state);
  const most = orderRules.maxCount + Math.floor(state.story.chapter / 2);
  return {
    id: nextId(state.orders),
    who: people[between(state, 0, people.length - 1)]!,
    type: types[between(state, 0, types.length - 1)]!,
    grade: luck < orderRules.gradeA ? 'A' : luck < orderRules.gradeA + orderRules.gradeB ? 'B' : 'C',
    count: parcel ? between(state, orderRules.parcelMin, orderRules.parcelMax) : between(state, 1, most),
    days: parcel ? orderRules.parcelDays : between(state, orderRules.minDays, orderRules.maxDays),
    parcel,
  };
}

/** The player's bottles that fit an order, lowest good-enough grade first. */
const fitting = (state: GameState, order: Order): Bottles[] =>
  state.bottles
    .filter(({ type, grade }) => type === order.type && gradeOrder.indexOf(grade) <= gradeOrder.indexOf(order.grade))
    .sort((a, b) => gradeOrder.indexOf(b.grade) - gradeOrder.indexOf(a.grade));

export const readyFor = (state: GameState, order: Order): number => fitting(state, order).reduce((sum, { count }) => sum + count, 0);

/** Every bottle earns the normal price of its own grade plus 25% (F8). */
export function deliver(state: GameState, orderId: number, today: Today): Result & { earned?: number } {
  const order = state.orders.find(({ id }) => id === orderId);
  if (!order) return refuse('not-found');
  if (readyFor(state, order) < order.count) return refuse('not-enough-bottles');
  let needed = order.count;
  let earned = 0;
  for (const bottles of fitting(state, order)) {
    const used = Math.min(needed, bottles.count);
    bottles.count -= used;
    needed -= used;
    earned = toSen(earned + used * bottlePrice(bottles.type, bottles.grade, today.season, { order: true }));
  }
  state.bottles = state.bottles.filter((item) => item.count > 0);
  state.orders = state.orders.filter((item) => item !== order);
  if (order.parcel) {
    state.owed = toSen(state.owed + earned);
    state.stats.sold += order.count;
  } else {
    earn(state, earned, order.count);
  }
  state.friends[order.who].points += friendRules.order;
  return { ...done, earned };
}
