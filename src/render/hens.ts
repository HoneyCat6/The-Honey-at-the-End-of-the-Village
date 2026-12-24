/** Nek Jah's hens, who come back after the Prologue. They only wander about; no rule depends on them. */
import type { Group } from 'three';
import { palette as c, view } from '../data/view.ts';
import { slide } from '../sim/movement.ts';
import type { GameState } from '../sim/state.ts';
import { hen } from './models/people.ts';
import { poseHen } from './poses.ts';

interface Point {
  x: number;
  z: number;
}

interface Bird extends Point {
  figure: Group;
  turn: number;
  /** Where it is going. Without it, the hen stands and pecks. */
  to?: Point | undefined;
  wait: number;
  choice: number;
  speed: number;
}

export interface Hens {
  figures: Group[];
  update(state: GameState, scary: readonly Point[], night: boolean, time: number, seconds: number): void;
}

export function createHens(): Hens {
  const { home, roam, walk, run, scared } = view.hens;
  const birds: Bird[] = [c.woodLight, c.riceCream, c.roof].map((color, i) => ({
    figure: hen(color), x: home.x + i * 1.1, z: home.z + (i % 2), turn: i * 2, wait: i, choice: i * 5, speed: 0,
  }));
  return {
    figures: birds.map(({ figure }) => figure),
    update(state, scary, night, time, seconds) {
      birds.forEach((bird, i) => {
        const { figure } = bird;
        figure.visible = state.story.chapter > i;
        if (!figure.visible) return;
        const danger = scary.find(({ x, z }) => Math.hypot(x - bird.x, z - bird.z) < scared);
        if (danger) {
          const [x, z] = [bird.x - danger.x, bird.z - danger.z];
          const far = Math.hypot(x, z) || 1;
          bird.to = { x: bird.x + (x / far) * 1.6 + Math.sin(i + time) * 0.6, z: bird.z + (z / far) * 1.6 };
          bird.wait = 0;
        } else if (!bird.to && !night) {
          bird.wait -= seconds;
          if (bird.wait <= 0) {
            bird.choice += 1;
            const angle = bird.choice * 2.4;
            const reach = roam * Math.sqrt((bird.choice * 0.618) % 1);
            bird.to = { x: home.x + Math.cos(angle) * reach, z: home.z + Math.sin(angle) * reach };
          }
        }
        let moved = 0;
        if (bird.to && seconds > 0) {
          const [x, z] = [bird.to.x - bird.x, bird.to.z - bird.z];
          const far = Math.hypot(x, z);
          const step = Math.min(far, (danger ? run : walk) * seconds);
          const next = far > 0.05 ? slide(state, bird, { x: (x / far) * step, z: (z / far) * step }, 0.16) : bird;
          moved = Math.hypot(next.x - bird.x, next.z - bird.z);
          const wanted = Math.atan2(x, z);
          bird.turn += Math.atan2(Math.sin(wanted - bird.turn), Math.cos(wanted - bird.turn)) * Math.min(1, seconds * 9);
          Object.assign(bird, { x: next.x, z: next.z });
          // Arrived, or something is in the way: look for food here first.
          if (far <= 0.05 || moved < step * 0.3) {
            bird.to = undefined;
            bird.wait = 2 + ((bird.choice * 0.37) % 1) * 4;
          }
        }
        bird.speed += ((moved > 0 ? 1 : 0) - bird.speed) * Math.min(1, seconds * 10);
        const pecking = bird.speed < 0.2 && !night && Math.sin(time * 1.1 + i * 2) > -0.2 ? 1 : 0;
        figure.position.set(bird.x, night && bird.speed < 0.2 ? -0.1 : 0, bird.z);
        figure.rotation.y = bird.turn;
        poseHen(figure, time + i, bird.speed, pecking);
      });
    },
  };
}
