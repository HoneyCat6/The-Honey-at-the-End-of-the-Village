import { energyRules, timeRules } from '../data/rules.ts';
import { yard } from '../data/yard.ts';
import { forage, growHive, storeHoney } from './hives.ts';
import { sellBox } from './honey.ts';
import type { GameState } from './state.ts';
import type { Today } from './time.ts';

/**
 * Runs the night in the exact order of PRD 6.9. Changing the order needs Shelly's approval.
 * The caller saves the game afterwards, because src/sim cannot touch storage.
 */
export function endOfDay(state: GameState, today: Today, ending: 'slept' | 'midnight'): void {
  // 1 to 3. Plants make nectar, hives share it, and each uses up to its capacity.
  const foraged = forage(state, today);
  // 4. Nectar becomes honey.
  foraged.forEach(storeHoney);
  // 5. Well-fed hives grow.
  foraged.forEach(growHive);
  // 6. Night visitors act. Ants arrive in M5.
  // 7. The collection box is sold.
  sellBox(state, today.season);
  // 8. Plants age and dry out, and today's harvest is forgotten. Water guards and order deadlines arrive in M5.
  for (const plant of state.plants) {
    plant.age += 1;
    plant.watered = false;
  }
  for (const hive of state.hives) hive.takenTodayMl = 0;
  // 9. The next day starts.
  state.clock.day += 1;
  state.clock.minute = timeRules.wakeMinute;
  Object.assign(state.player, yard.door);
  state.player.energy = ending === 'midnight' ? energyRules.afterMidnight : energyRules.max;
}
