import { beardColor, looks } from '../data/looks.ts';
import { friendRules, nameRules } from '../data/rules.ts';
import { honeyFacts, npcNames, photoText } from '../data/story-text.ts';
import { say, t } from '../data/text.ts';
import type { NpcId } from '../data/village.ts';
import { npcIds, npcs } from '../data/village.ts';
import { lookColors } from '../data/view.ts';
import { friendLevel, isHere } from '../sim/friends.ts';
import type { GameState, HoneyType, PlayerLook } from '../sim/state.ts';
import { hairStyles } from '../sim/state.ts';
import { playerFigure } from './dialogue.ts';
import { button, el, money } from './dom.ts';
import { honeyIcon, photoPicture, portrait } from './icons.ts';
import type { Panels } from './panel.ts';

type Back = () => void;
const backRow = (back: Back) => el('div', { className: 'actions' }, button(t('panel.back'), back));

export const photoCard = (id: NpcId): HTMLElement => el('figure', { className: 'polaroid' },
  photoPicture(id),
  el('figcaption', {}, el('strong', {}, say(photoText[id].title)), el('span', {}, say(photoText[id].about)), el('small', {}, t('photo.from', { name: say(npcNames[id]) }))));

export function openPhotos(panels: Panels, state: GameState, back: Back): void {
  const { photos } = state.story;
  panels.open(t('photo.title'), [
    photos.length === 0 && el('p', {}, t('photo.none')),
    el('div', { className: 'photos' }, ...photos.map(photoCard)),
    backRow(back),
  ]);
}

export function openFriends(panels: Panels, state: GameState, back: Back): void {
  panels.open(t('friends.title'), [
    el('ul', {}, ...npcIds.filter((id) => isHere(state, id)).map((id) => {
      const level = friendLevel(state, id);
      return el('li', { className: 'row friend' },
        portrait(looks[id], beardColor[id]),
        el('span', {},
          el('strong', {}, say(npcNames[id])), ` ${'♥'.repeat(level)}${'♡'.repeat(friendRules.levels.length - level)}`,
          el('small', {}, t('talk.friend', { level })),
          el('small', {}, t('friends.likes', { type: t(`honey.${npcs[id].favourite}`) })),
          el('small', {}, t('friends.perkAt', { level: friendRules.perkLevel, perk: t(`perk.${id}`) }))));
    })),
    backRow(back),
  ]);
}

export function openBook(panels: Panels, state: GameState, back: Back): void {
  const types: HoneyType[] = ['airMata', 'belimbing', 'rambutan', 'gelam', 'senduduk', 'rimba', 'campur'];
  panels.open(t('book.title'), [
    el('p', {}, t('book.sold', { count: state.stats.sold, money: money(state.stats.earned) })),
    el('h3', {}, t('book.made')),
    el('ul', {}, ...types.map((type) => (state.stats.types.includes(type)
      ? el('li', { className: 'row' }, el('span', {}, honeyIcon(type), ' ', t(`honey.${type}`)))
      : el('li', { className: 'row unknown' }, t('book.unknown'))))),
    el('h3', {}, t('book.facts')),
    el('ul', {}, ...honeyFacts.map(({ fact, source, link }) => el('li', { className: 'fact' },
      say(fact), el('small', {}, el('a', { href: link, target: '_blank', rel: 'noopener noreferrer' }, source))))),
    backRow(back),
  ]);
}

/** Name and look, before a new game starts. */
export function openNewGame(panels: Panels, onStart: (name: string, look: PlayerLook) => void): void {
  const look: PlayerLook = { hair: 'short', skin: 1, shirt: 0 };
  const picture = el('div', { className: 'preview-look' });
  const input = el('input', { type: 'text', id: 'name', maxLength: nameRules.most, autocomplete: 'off', placeholder: t('new.nameDefault') });
  const draw = () => picture.replaceChildren(portrait(playerFigure(look)));

  /** A row of buttons where one is chosen. */
  function choice<K extends keyof PlayerLook>(key: K, title: string, options: readonly { value: PlayerLook[K]; label: string; color?: string }[]): HTMLElement {
    const made = options.map(({ value, label, color }) => {
      const option = button(color ? '' : label, () => {
        look[key] = value;
        made.forEach((other) => { other.ariaPressed = String(other === option); });
        draw();
      }, color ? 'swatch' : '');
      if (color) {
        option.ariaLabel = label;
        option.style.background = color;
      }
      option.ariaPressed = String(look[key] === value);
      return option;
    });
    return el('div', { className: 'pick', role: 'group', ariaLabel: title }, el('h3', {}, title), el('div', { className: 'choices' }, ...made));
  }
  const colors = (list: readonly string[]) => list.map((color, i) => ({ value: i, label: t('look.color', { n: i + 1 }), color }));

  draw();
  const start = button(t('new.start'), () => {
    // Only the characters a save allows; anything else is dropped.
    const name = input.value.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'’@-]/gu, '').trim().slice(0, nameRules.most);
    onStart(name || t('new.nameDefault'), look);
  }, 'primary big');
  start.id = 'start';
  input.onkeydown = (event) => {
    if (event.key === 'Enter') start.click();
  };
  panels.open(t('new.title'), [
    el('div', { className: 'new-game' }, picture, el('label', {}, t('new.name'), input)),
    choice('hair', t('new.hair'), hairStyles.map((value) => ({ value, label: t(`hair.${value}`) }))),
    choice('shirt', t('new.shirt'), colors(lookColors.shirt)),
    choice('skin', t('new.skin'), colors(lookColors.skin)),
    el('div', { className: 'actions' }, start, button(t('panel.cancel'), panels.close)),
  ]);
}
