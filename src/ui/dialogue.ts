import type { Look } from '../data/looks.ts';
import { beardColor, looks } from '../data/looks.ts';
import type { Line } from '../data/story-text.ts';
import { npcNames } from '../data/story-text.ts';
import { say, t } from '../data/text.ts';
import { lookColors, palette } from '../data/view.ts';
import type { GameState, PlayerLook } from '../sim/state.ts';
import { button, el } from './dom.ts';
import { portrait } from './icons.ts';
import type { Panels } from './panel.ts';

export const playerFigure = ({ hair, skin, shirt }: PlayerLook): Look => ({
  hair,
  skin: lookColors.skin[skin]!,
  shirt: lookColors.shirt[shirt]!,
  lower: palette.bark,
  hairColor: hair === 'tudung' ? palette.riceCream : hair === 'songkok' ? '#2A2A33' : palette.bark,
});

/** Shows lines one at a time, then calls `onEnd`. Closing the panel early also counts as the end. */
export function playLines(panels: Panels, state: GameState, lines: readonly Line[], onEnd: () => void, onLine: () => void, extra?: Node): void {
  let at = 0;
  const show = () => {
    const line = lines[at];
    if (!line) return panels.close();
    const [who, ms, en] = line;
    const last = at === lines.length - 1;
    const words = el('p', { className: 'words' }, say([ms, en], { name: state.player.name }));
    const name = who === 'player' ? state.player.name : who === 'story' ? t('game.name') : say(npcNames[who]);
    const picture = who === 'story' ? undefined
      : who === 'player' ? portrait(playerFigure(state.player.look)) : portrait(looks[who], beardColor[who]);
    const next = button(last ? t('panel.close') : t('talk.next'), () => {
      at += 1;
      show();
    }, 'primary next');
    onLine();
    panels.open(name, [
      last && extra ? extra : false,
      el('div', { className: who === 'story' ? 'speech story' : 'speech' }, picture, words),
      el('div', { className: 'actions' }, next),
    ], onEnd, 'talk');
    next.focus();
  };
  show();
}
