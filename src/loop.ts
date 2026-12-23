import { gameLoopRules } from './data/rules.ts';

const step = 1 / gameLoopRules.updatesPerSecond;

/**
 * Turns uneven screen frames into even game updates (PRD 9.2). Returns a function to call each
 * frame with the seconds since the last one. Its result, 0 to 1, is how far the screen is between
 * two updates.
 */
export function createFixedLoop(update: (seconds: number) => void): (frameSeconds: number) => number {
  let waiting = 0;
  return (frameSeconds) => {
    waiting += Math.min(Math.max(0, frameSeconds), gameLoopRules.maxFrameSeconds);
    while (waiting >= step) {
      waiting -= step;
      update(step);
    }
    return waiting / step;
  };
}
