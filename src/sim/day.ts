import { energyRules, timeRules } from '../data/rules.ts';
import type { BuildingId } from '../data/village.ts';
import { yard } from '../data/yard.ts';
import { forage, growHive, storeHoney } from './hives.ts';
import { sellBox } from './honey.ts';
import { addOrders, countOrderDays } from './orders.ts';
import { openBuilding } from './shop.ts';
import type { GameState } from './state.ts';
import type { Today } from './time.ts';
import type { Visit } from './visitors.ts';
import { chooseVisitor, visit } from './visitors.ts';

/** What the player hears about in the morning. */
export interface Night {
  ending: 'slept' | 'midnight';
  madeMl: number;
  earned: number;
  visit: Visit | undefined;
  opened: BuildingId | undefined;
}

const honeyIn = (state: GameState): number => state.hives.reduce((sum, hive) => sum + hive.storedMl, 0);

/**
 * Runs the night in the exact order of PRD 6.9. Changing the order needs Shelly's approval.
 * The caller saves the game afterwards, because src/sim cannot touch storage.
 */
export function endOfDay(state: GameState, today: Today, ending: 'slept' | 'midnight'): Night {
  const before = { honey: honeyIn(state), money: state.money };
  // 1 to 3. Plants make nectar, hives share it, and each uses up to its capacity.
  const foraged = forage(state, today);
  // 4. Nectar becomes honey.
  foraged.forEach(storeHoney);
  const madeMl = honeyIn(state) - before.honey;
  // 5. Well-fed hives grow.
  foraged.forEach(growHive);
  // 6. Night visitors act.
  const visited = visit(state);
  // 7. The collection box is sold, and yesterday's parcels are paid.
  sellBox(state, today.season);
  // 8. Plants age and dry out, today's harvest is forgotten, guards and orders lose a day.
  for (const plant of state.plants) {
    plant.age += 1;
    plant.watered = false;
  }
  for (const hive of state.hives) {
    hive.takenTodayMl = 0;
    hive.guardDays = Math.max(0, hive.guardDays - 1);
  }
  countOrderDays(state);
  // 9. The next day starts. A paid building opens, a new order comes, and tonight's visitor is chosen.
  state.clock.day += 1;
  state.clock.minute = timeRules.wakeMinute;
  Object.assign(state.player, yard.door);
  state.player.energy = ending === 'midnight' ? energyRules.afterMidnight : energyRules.max;
  const opened = openBuilding(state);
  addOrders(state);
  chooseVisitor(state);
  return { ending, madeMl, earned: state.money - before.money, visit: visited, opened };
}
