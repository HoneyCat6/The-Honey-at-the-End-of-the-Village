import type { PlantKind } from '../data/rules.ts';
import { hiveRules } from '../data/rules.ts';
import { t } from '../data/text.ts';
import { storageLimitMl } from '../sim/hives.ts';
import { bottlePrice, honeyType, putInBox, safeHarvestMl } from '../sim/honey.ts';
import type { GameState, Hive } from '../sim/state.ts';
import type { Today } from '../sim/time.ts';
import { button, el, money, whole } from './dom.ts';
import { honeyIcon } from './icons.ts';
import type { Panels } from './panel.ts';
import { closeButton } from './panel.ts';

const actions = (...buttons: HTMLElement[]) => el('div', { className: 'actions' }, ...buttons);

export function openHivePanel(panels: Panels, hive: Hive, onHarvest: () => void): void {
  const sources = (Object.entries(hive.sources) as [PlantKind, number][]).sort((a, b) => b[1] - a[1]);
  const total = sources.reduce((sum, [, ml]) => sum + ml, 0);
  panels.open(t('hive.title', { n: hive.id }), [
    el('p', {}, t('hive.strength', { strength: hive.strength, max: hiveRules.maxStrength })),
    el('p', { id: 'hive-stored' }, t('hive.stored', { ml: whole(hive.storedMl), limit: storageLimitMl(hive) })),
    el('p', {}, t('hive.safe', { ml: whole(safeHarvestMl(hive)) })),
    el('p', { id: 'hive-type' }, honeyIcon(honeyType(hive.sources)), ' ', t('hive.type', { type: t(`honey.${honeyType(hive.sources)}`) })),
    el('h3', {}, t('hive.sources')),
    total > 0
      ? el('ul', {}, ...sources.map(([kind, ml]) => el('li', {}, `${t(`plant.${kind}`)}: ${whole((ml / total) * 100)}%`)))
      : el('p', {}, t('hive.noSources')),
    actions(button(t('act.harvest'), onHarvest, 'primary'), closeButton(panels)),
  ]);
}

export function openBoxPanel(panels: Panels, state: GameState, today: Today, onPut: () => void): void {
  const row = ({ type, grade, count }: GameState['box'][number]) =>
    t('box.row', { type: t(`honey.${type}`), grade, count, price: money(bottlePrice(type, grade, today.season)) });
  const again = () => openBoxPanel(panels, state, today, onPut);
  const putAll = () => {
    for (const { type, grade, count } of [...state.bottles]) putInBox(state, type, grade, count);
    onPut();
    again();
  };
  panels.open(t('box.title'), [
    el('p', {}, t('box.help')),
    el('h3', {}, t('box.yours')),
    state.bottles.length + state.box.length === 0 && el('p', {}, t('box.empty')),
    el('ul', {}, ...state.bottles.map((bottles) => el('li', { className: 'row' }, el('span', {}, honeyIcon(bottles.type), ' ', row(bottles)), button(t('box.one'), () => {
      putInBox(state, bottles.type, bottles.grade, 1);
      onPut();
      again();
    })))),
    ...state.leftovers.map(({ type, grade, ml }) =>
      el('p', { className: 'note' }, t('box.leftover', { type: t(`honey.${type}`), grade, ml: Math.floor(ml) }))),
    state.box.length > 0 && el('h3', {}, t('box.inside')),
    el('ul', { id: 'box-inside' }, ...state.box.map((bottles) => el('li', {}, honeyIcon(bottles.type), ' ', row(bottles)))),
    actions(...(state.bottles.length > 0 ? [button(t('box.all'), putAll, 'primary')] : []), closeButton(panels)),
  ]);
}

export function openSleepPanel(panels: Panels, state: GameState, onSleep: () => void): void {
  const unsold = state.bottles.reduce((sum, { count }) => sum + count, 0);
  panels.open(t('sleep.title'), [
    unsold > 0 && el('p', {}, t('sleep.unsold', { count: unsold })),
    actions(button(t('sleep.yes'), onSleep, 'primary'), button(t('panel.cancel'), panels.close)),
  ]);
}
