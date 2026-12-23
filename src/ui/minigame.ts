import type { Effect } from '../audio/audio.ts';
import type { Grade } from '../data/rules.ts';
import { minigameRules } from '../data/rules.ts';
import { t } from '../data/text.ts';
import { createFixedLoop } from '../loop.ts';
import { safeHarvestMl } from '../sim/honey.ts';
import type { Minigame } from '../sim/minigame.ts';
import { emptyPots, gradeOf, isTimeUp, potMl, safePots, stepMinigame } from '../sim/minigame.ts';
import type { Hive } from '../sim/state.ts';
import { button, el } from './dom.ts';
import type { Panels } from './panel.ts';

export interface HarvestResult {
  ml: number;
  grade: Grade;
  /** The player saw the warning and chose to take more than is safe. */
  confirmed: boolean;
}

const arrows: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
/** Keeps the nozzle visible above a finger. */
const fingerGap = 44;

/** Runs the harvest game in a panel and reports once, however it ends (F6, F7). */
export function openMinigame(panels: Panels, game: Minigame, hive: Hive, onDone: (result: HarvestResult) => void, play: (effect: Effect) => void): void {
  const safe = safePots(hive);
  let confirmed = false;
  let result: HarvestResult | undefined;
  let frame = 0;
  let pointer: { x: number; y: number } | undefined;
  const held = new Set<string>();

  const at = (element: HTMLElement, { x, y }: { x: number; y: number }) => {
    element.style.left = `${x * 100}%`;
    element.style.top = `${y * 100}%`;
    return element;
  };
  const pots = game.pots.map((pot) => at(el('div', { className: 'pot' }, el('div')), pot));
  const brood = game.brood.map((cell) => at(el('div', { className: 'brood' }), cell));
  const nozzle = el('div', { className: 'nozzle' });
  const arena = el('div', { className: 'arena', tabIndex: 0, role: 'application', ariaLabel: t('game.arena') }, ...brood, ...pots, nozzle);
  const time = el('p', { id: 'game-time' });
  const count = el('p', { id: 'game-pots' });
  const touches = el('p', { id: 'game-touches' });

  const finish = (made: HarvestResult) => {
    result = made;
    panels.close();
  };
  const collected = (): HarvestResult => ({ ml: emptyPots(game) * potMl(hive), grade: gradeOf(game), confirmed });
  const more = button(t('game.more'), () => {
    confirmed = true;
    warning.hidden = true;
    arena.focus();
  });
  const warning = el('div', { className: 'warning', role: 'alert', hidden: true },
    el('strong', {}, t('game.warnTitle')), el('p', {}, t('game.warn')), more);
  const skip = button(t('game.skip'), () => finish({ ml: safeHarvestMl(hive), grade: minigameRules.skipGrade, confirmed: false }));
  skip.disabled = safe === 0;

  const step = createFixedLoop((seconds) => {
    if (!confirmed && emptyPots(game) >= safe) {
      warning.hidden = false; // time stops while the player decides
      return;
    }
    const move = { x: 0, y: 0 };
    for (const code of held) {
      move.x += arrows[code]![0];
      move.y += arrows[code]![1];
    }
    if (held.size === 0 && pointer) {
      const stride = minigameRules.nozzleSpeed * seconds;
      move.x = (pointer.x - game.nozzle.x) / stride;
      move.y = (pointer.y - game.nozzle.y) / stride;
    }
    const length = Math.max(1, Math.hypot(move.x, move.y));
    stepMinigame(game, { x: move.x / length, y: move.y / length }, seconds);
  });

  const heard = { pots: 0, touches: 0 };
  function draw(): void {
    if (emptyPots(game) > heard.pots) play('pop');
    if (game.touches > heard.touches) play('touch');
    Object.assign(heard, { pots: emptyPots(game), touches: game.touches });
    at(nozzle, game.nozzle);
    game.pots.forEach((pot, i) => {
      (pots[i]!.firstElementChild as HTMLElement).style.height = `${pot.left * 100}%`;
      pots[i]!.classList.toggle('empty', pot.left === 0);
    });
    game.brood.forEach((cell, i) => brood[i]!.classList.toggle('touching', cell.touching));
    time.textContent = game.secondsLeft === undefined ? t('game.relaxed') : t('game.time', { seconds: Math.ceil(game.secondsLeft) });
    count.textContent = t('game.pots', { count: emptyPots(game), safe });
    touches.textContent = t('game.touches', { count: game.touches });
  }

  let last = performance.now();
  function tick(now: number): void {
    step((now - last) / 1000);
    last = now;
    draw();
    if (isTimeUp(game)) return finish(collected());
    frame = requestAnimationFrame(tick);
  }

  const onKey = (event: KeyboardEvent) => {
    if (!(event.code in arrows)) return;
    event.preventDefault();
    if (event.type === 'keydown') held.add(event.code);
    else held.delete(event.code);
    pointer = undefined;
  };
  const onPointer = (event: PointerEvent) => {
    const area = arena.getBoundingClientRect();
    const gap = event.pointerType === 'touch' ? fingerGap : 0;
    pointer = { x: (event.clientX - area.left) / area.width, y: (event.clientY - gap - area.top) / area.height };
  };
  const forgetKeys = () => held.clear();
  arena.addEventListener('pointerdown', (event) => {
    arena.setPointerCapture(event.pointerId);
    onPointer(event);
  });
  arena.addEventListener('pointermove', onPointer);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', forgetKeys);

  draw();
  panels.open(t('game.title'), [
    el('p', {}, t('game.help')),
    el('div', { className: 'game-status' }, time, count, touches),
    arena,
    warning,
    el('div', { className: 'actions' }, button(t('game.finish'), () => finish(collected()), 'primary'), skip),
  ], () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    window.removeEventListener('blur', forgetKeys);
    // Esc counts as finishing, so a bad try cannot be thrown away for a new one.
    onDone(result ?? collected());
  });
  arena.focus();
  frame = requestAnimationFrame(tick);
}
