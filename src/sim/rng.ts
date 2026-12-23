/**
 * The only source of randomness in the rules (mulberry32). The caller keeps `rng`, so the same
 * starting number always gives the same rolls and a bug can be repeated.
 */
export function nextRandom(rng: number): { value: number; rng: number } {
  const next = (rng + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { value: ((t ^ (t >>> 14)) >>> 0) / 2 ** 32, rng: next };
}

/** One roll from 0 up to 1, moving the game's own randomness on. */
export function roll(state: { rng: number }): number {
  const next = nextRandom(state.rng);
  state.rng = next.rng;
  return next.value;
}
