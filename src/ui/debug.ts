import { button, el } from './dom.ts';

export interface DebugActions {
  skipDay(): void;
  addMoney(): void;
  nextStep(): void;
  setSeed(seed: number): void;
  setHour(hour: number): void;
  stats(): { calls: number; triangles: number; bees: number; pixelRatio: number };
}

/** Development builds only; main.ts never loads it in the public build. English, not for players. */
export function createDebugPanel(root: HTMLElement, actions: DebugActions): void {
  const seed = el('input', { type: 'number', value: '1', ariaLabel: 'Seed' });
  const numbers = el('output');
  setInterval(() => {
    const { calls, triangles, bees, pixelRatio } = actions.stats();
    numbers.textContent = `${calls} calls, ${triangles} triangles, ${bees} bees, x${pixelRatio}`;
  }, 500);
  root.append(el('details', { className: 'debug card' },
    el('summary', {}, 'Debug'),
    button('Skip day', actions.skipDay),
    button('+RM1000', actions.addMoney),
    button('Next step', actions.nextStep),
    seed,
    button('19:00', () => actions.setHour(19)),
    numbers,
    button('Set seed', () => actions.setSeed(Math.trunc(Number(seed.value)) || 1)),
  ));
}
