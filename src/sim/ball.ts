/** The children's rattan ball. It is only for fun: it changes nothing else and is not saved. */
import { ballRules, bodyRules, playerRules } from '../data/rules.ts';
import { places } from '../data/village.ts';
import type { Point } from './movement.ts';
import { slide } from './movement.ts';
import type { GameState } from './state.ts';

export interface Ball {
  x: number;
  /** Height of its lowest point. */
  y: number;
  z: number;
  /** Speeds, in tiles a second. */
  vx: number;
  vy: number;
  vz: number;
}

export const newBall = (): Ball => ({ ...places.ball, y: 0, vx: 0, vy: 0, vz: 0 });

/** Rolls, bounces and gets kicked. Returns true at the moment of a kick. */
export function stepBall(state: GameState, ball: Ball, walking: Point, seconds: number): boolean {
  const { size, gravity, bounce, rollSeconds, kick, lift, mostSpeed, rest } = ballRules;
  let kicked = false;
  const [x, z] = [ball.x - state.player.x, ball.z - state.player.z];
  const far = Math.hypot(x, z);
  if (far < size + playerRules.radius && ball.y < bodyRules.height) {
    const away = far > 0 ? { x: x / far, z: z / far } : { x: 0, z: 1 };
    const push = walking.x * away.x + walking.z * away.z;
    const own = ball.vx * away.x + ball.vz * away.z;
    // A walking player sends it off; one who stands still only stops it from rolling through.
    const speed = push > rest ? push * kick : -own * bounce;
    if (speed > own) {
      kicked = push > rest;
      ball.vx += away.x * (speed - own);
      ball.vz += away.z * (speed - own);
      if (kicked) ball.vy = push * lift;
    }
  }

  const speed = Math.hypot(ball.vx, ball.vz);
  if (speed === 0 && ball.y === 0 && ball.vy === 0) return kicked;
  const slower = speed < rest && ball.y === 0 ? 0 : Math.min(1, mostSpeed / (speed || 1)) * Math.exp(-seconds / rollSeconds);
  ball.vx *= slower;
  ball.vz *= slower;

  const move = { x: ball.vx * seconds, z: ball.vz * seconds };
  const to = slide(state, ball, move, size);
  // The difference between where it wanted to go and where it went points away from the wall.
  const off = { x: to.x - ball.x - move.x, z: to.z - ball.z - move.z };
  const hit = Math.hypot(off.x, off.z);
  if (hit > 1e-4) {
    const into = (ball.vx * off.x + ball.vz * off.z) / hit;
    if (into < 0) {
      ball.vx -= ((1 + bounce) * into * off.x) / hit;
      ball.vz -= ((1 + bounce) * into * off.z) / hit;
    }
  }
  ball.x = to.x;
  ball.z = to.z;

  ball.vy -= gravity * seconds;
  ball.y += ball.vy * seconds;
  if (ball.y <= 0) {
    ball.y = 0;
    ball.vy = -ball.vy * bounce > gravity * seconds * 2 ? -ball.vy * bounce : 0;
  }
  return kicked;
}
