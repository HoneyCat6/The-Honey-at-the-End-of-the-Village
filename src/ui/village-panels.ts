import type { Effect } from '../audio/audio.ts';
import { beardColor, looks } from '../data/looks.ts';
import type { DecorId } from '../data/rules.ts';
import { friendRules, shopRules } from '../data/rules.ts';
import type { Pair } from '../data/story-text.ts';
import { buildingNames, caseQuestions, endingText, npcNames, smallTalk, zulBefore } from '../data/story-text.ts';
import { say, t } from '../data/text.ts';
import type { BuildingId, NpcId } from '../data/village.ts';
import { npcs } from '../data/village.ts';
import { friendLevel, giveBottle } from '../sim/friends.ts';
import { bottlePrice } from '../sim/honey.ts';
import { deliver, readyFor } from '../sim/orders.ts';
import { buildingCost, buyCan, buyDecor, buyFruit, buyRoomy, eat, fruitCost, mealEnergy, nextCan, startBuilding } from '../sim/shop.ts';
import type { GameState, Order, Result } from '../sim/state.ts';
import { hasFlag, setFlag } from '../sim/state.ts';
import { currentStep } from '../sim/story.ts';
import type { Today } from '../sim/time.ts';
import { button, el, money } from './dom.ts';
import { honeyIcon, portrait } from './icons.ts';
import type { Panels } from './panel.ts';
import { closeButton } from './panel.ts';

/** What every village panel needs. */
export interface Shop {
  panels: Panels;
  state: GameState;
  today: Today;
  /** Plays a sound when it worked, and explains when it did not. */
  report(result: Result, effect: Effect): void;
  toast(message: string): void;
  play(effect: Effect): void;
}

const actions = (...items: (HTMLElement | false)[]) => el('div', { className: 'actions' }, ...items);

/** Where a refusal or good news is shown, because the usual message is behind the panel. */
const news = (text = '') => el('p', { className: 'news', role: 'status' }, text);

const speech = (id: NpcId, words: string) =>
  el('div', { className: 'speech' }, portrait(looks[id], beardColor[id]), el('p', { className: 'words' }, words));

function hearts(level: number): HTMLElement {
  return el('p', { className: 'hearts', role: 'img', ariaLabel: t('talk.friend', { level }) }, '♥'.repeat(level) + '♡'.repeat(friendRules.levels.length - level));
}

function smallTalkFor(state: GameState, id: NpcId): Pair {
  if (id === 'zul' && !hasFlag(state, 'solved')) return zulBefore;
  const known = smallTalk[id].slice(0, friendLevel(state, id) + 1);
  return known[state.clock.day % known.length]!;
}

/** Small talk, a gift, and whatever this person sells. */
export function openTalk(shop: Shop, id: NpcId, words = say(smallTalkFor(shop.state, id)), message = ''): void {
  const { panels, state } = shop;
  const again = (result: Result, effect: Effect, good = '') => {
    if (result.ok) shop.play(effect);
    else shop.play('no');
    openTalk(shop, id, words, result.ok ? good : t(`refuse.${result.reason}`));
  };
  const extras: HTMLElement[] = [];
  if (id === 'kakyam' && state.buildings.includes('hall')) {
    extras.push(button(t('shop.meal', { cost: shopRules.meal.cost, energy: mealEnergy(state) }), () => again(eat(state), 'good', t('shop.ate'))));
  }
  if (id === 'kakyam' && state.story.chapter >= 4) {
    extras.push(button(t('shop.fruit', { cost: fruitCost(state), count: state.fruit }), () => again(buyFruit(state), 'coin')));
  }
  if (id === 'ravi' && state.buildings.includes('workshop')) extras.push(button(t('shop.workshop'), () => openWorkshop(shop)));
  if (id === 'meiling' && currentStep(state)?.id === 'solve') extras.push(button(t('talk.solve'), () => openCase(shop), 'primary'));

  panels.open(say(npcNames[id]), [
    speech(id, words),
    hearts(friendLevel(state, id)),
    news(message),
    actions(...extras, state.bottles.length > 0 && button(t('talk.gift'), () => openGift(shop, id)), button(t('talk.bye'), panels.close)),
  ], undefined, 'talk');
}

function openGift(shop: Shop, id: NpcId): void {
  const { panels, state } = shop;
  const back = () => openTalk(shop, id);
  panels.open(t('talk.giftPick'), [
    el('ul', {}, ...state.bottles.map(({ type, grade, count }) => el('li', { className: 'row' },
      el('span', {}, honeyIcon(type), ` ${t(`honey.${type}`)}, ${grade} (${count})`),
      button(t('talk.gift'), () => {
        const before = friendLevel(state, id);
        const result = giveBottle(state, id, type, grade);
        if (!result.ok) {
          shop.play('no');
          return openTalk(shop, id, undefined, t(`refuse.${result.reason}`));
        }
        shop.play('good');
        const level = friendLevel(state, id) > before ? t('talk.newLevel', { name: say(npcNames[id]) }) : '';
        openTalk(shop, id, t(type === npcs[id].favourite ? 'talk.giftLoved' : 'talk.giftThanks'), level);
      }),
    ))),
    actions(button(t('panel.back'), back)),
  ]);
}

function openWorkshop(shop: Shop, message = ''): void {
  const { panels, state } = shop;
  const buy = (result: Result, effect: Effect = 'coin') => {
    shop.play(result.ok ? effect : 'no');
    openWorkshop(shop, result.ok ? '' : t(`refuse.${result.reason}`));
  };
  const can = nextCan(state);
  const row = (label: string, action?: () => void) => el('li', { className: 'row' }, label, action && button(t('shop.buy'), action));
  panels.open(t('shop.title'), [
    news(message),
    el('ul', {},
      can ? row(t(state.can === 0 ? 'shop.can1' : 'shop.can2', { cost: can.cost }), () => buy(buyCan(state))) : row(t('shop.canDone')),
      ...state.hives.filter((hive) => !hive.roomy).map((hive) =>
        row(t('shop.roomy', { n: hive.id, cost: shopRules.roomy.cost }), () => buy(buyRoomy(state, hive.id), 'build'))),
    ),
    el('h3', {}, t('shop.decor')),
    el('ul', {}, ...(Object.entries(shopRules.decor) as [DecorId, number][]).map(([id, cost]) => (state.decor.includes(id)
      ? row(t('shop.owned', { name: t(`decor.${id}`) }))
      : row(t('shop.row', { name: t(`decor.${id}`), cost }), () => buy(buyDecor(state, id), 'build'))))),
    actions(button(t('panel.back'), () => openTalk(shop, 'ravi'))),
  ]);
}

/** The order board, or the packing shed for parcels. */
export function openOrders(shop: Shop, parcels: boolean, message = ''): void {
  const { panels, state, today } = shop;
  const row = (order: Order) => {
    const { id, who, type, grade, count, days } = order;
    const have = readyFor(state, order);
    const send = button(t('order.deliver'), () => {
      const result = deliver(state, id, today);
      shop.play(result.ok ? 'coin' : 'no');
      openOrders(shop, parcels, result.ok ? t(parcels ? 'shed.sent' : 'order.paid', { money: money(result.earned!) }) : t(`refuse.${result.reason}`));
    }, 'primary');
    send.disabled = have < count;
    return el('li', { className: 'row' },
      el('span', {}, honeyIcon(type), ' ', t('order.row', { who: say(npcNames[who]), count, type: t(`honey.${type}`), grade }),
        el('small', {}, t('order.state', { have, days, price: money(count * bottlePrice(type, grade, today.season, { order: true })) }))),
      send);
  };
  const open = state.orders.filter((order) => order.parcel === parcels);
  panels.open(t(parcels ? 'shed.title' : 'order.title'), [
    el('p', {}, t(parcels ? 'shed.help' : 'order.help')),
    news(message),
    open.length > 0 ? el('ul', {}, ...open.map(row)) : el('p', {}, t('order.none')),
    actions(closeButton(panels)),
  ]);
}

export function openSite(shop: Shop, id: BuildingId): void {
  const { panels, state } = shop;
  const cost = buildingCost(id);
  const pay = button(t('site.pay', { cost }), () => {
    const result = startBuilding(state, id);
    if (result.ok) openSite(shop, id);
    shop.report(result, 'build');
  }, 'primary');
  pay.disabled = state.money < cost;
  panels.open(say(buildingNames[id]), state.building ? [el('p', {}, t('site.working')), actions(closeButton(panels))] : [
    el('p', {}, t('site.cost', { cost, money: money(state.money) })),
    el('p', {}, t('site.night')),
    actions(pay, closeButton(panels)),
  ]);
}

/** The fake honey case: three questions, with as many tries as it takes (F18). */
function openCase(shop: Shop, at = 0, reply?: Pair): void {
  const { panels, state } = shop;
  const question = caseQuestions[at];
  if (!question) {
    setFlag(state, 'solved'); // the story notices and plays the next scene
    shop.play('good');
    return panels.close();
  }
  panels.open(t('talk.solve'), [
    reply && speech('meiling', say(reply)) || false,
    el('h3', {}, say(question.ask)),
    el('div', { className: 'answers' }, ...question.answers.map((answer) => button(say(answer.say), () => {
      shop.play(answer.right ? 'good' : 'no');
      openCase(shop, answer.right ? at + 1 : at, answer.reply);
    }))),
  ], undefined, 'talk');
}

export function openEnding(shop: Shop, onChoose: (ending: 'factory' | 'coop') => void): void {
  const { panels } = shop;
  const option = (id: 'factory' | 'coop') => el('div', { className: 'card' },
    el('p', {}, say(endingText[id].about)), button(say(endingText[id].choose), () => onChoose(id), 'primary'));
  panels.open(t('ending.title'), [
    speech('zul', say(endingText.ask)),
    el('div', { className: 'answers' }, option('factory'), option('coop')),
    actions(button(t('ending.later'), panels.close)),
  ], undefined, 'talk');
}
