import { button, el } from './dom.ts';

export interface DebugActions {
  skipDay(): void;
  addMoney(): void;
  setSeed(seed: number): void;
}

/** Development builds only; main.ts never loads it in the public build. English, not for players. */
export function createDebugPanel(root: HTMLElement, actions: DebugActions): void {
  const seed = el('input', { type: 'number', value: '1', ariaLabel: 'Seed' });
  root.append(el('details', { className: 'debug card' },
    el('summary', {}, 'Debug'),
    button('Skip day', actions.skipDay),
    button('+RM100', actions.addMoney),
    seed,
    button('Set seed', () => actions.setSeed(Math.trunc(Number(seed.value)) || 1)),
  ));
}
