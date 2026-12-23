import { expect, it } from 'vitest';
import { createFixedLoop } from '../../src/loop.ts';
import { newGame } from '../../src/sim/state.ts';
import { advanceClock, todayFor } from '../../src/sim/time.ts';

it.each([1 / 144, 1 / 60, 1 / 13, 0.3])('F2: a day takes 12 minutes with frames of %d s', (frame) => {
  const state = newGame();
  const loop = createFixedLoop((seconds) => advanceClock(state, seconds, todayFor(state.clock.day, false)));
  let seconds = 0;
  while (state.clock.day === 1) {
    loop(frame);
    seconds += frame;
  }
  expect(Math.abs(seconds - 720)).toBeLessThan(5);
});
