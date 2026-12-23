import type { PlantKind, SeasonId } from '../data/rules.ts';
import { energyRules, hiveRules, plantRules } from '../data/rules.ts';
import { chapterNames, freePlayTask, scenes } from '../data/story-text.ts';
import type { TextKey } from '../data/text.ts';
import { say, t } from '../data/text.ts';
import { view } from '../data/view.ts';
import { hiveCost } from '../sim/hives.ts';
import type { Placement, Preview } from '../sim/preview.ts';
import type { GameState } from '../sim/state.ts';
import { currentStep, progress } from '../sim/story.ts';
import { isNight } from '../sim/world.ts';
import { button, el, money, short, whole } from './dom.ts';
import type { IconName } from './icons.ts';
import { icon } from './icons.ts';

export const tools = ['hand', 'plant', 'water', 'harvest', 'hive'] as const;
export type Tool = (typeof tools)[number];

export interface HudActions {
  act(): void;
  menu(): void;
  tool(tool: Tool): void;
  plant(kind: PlantKind): void;
}

export interface HudState {
  state: GameState;
  tool: Tool;
  plantKind: PlantKind;
  actLabel: TextKey;
  canAct: boolean;
  placement: Placement | undefined;
  preview: Preview | undefined;
  raining: boolean;
  season: SeasonId;
  /** Which way the story's next place is, and how many tiles away. */
  way: { x: number; z: number; distance: number } | undefined;
}

export interface Hud {
  show(visible: boolean): void;
  update(hud: HudState): void;
  toast(message: string): void;
}

export const unlockedPlants = (state: GameState): PlantKind[] =>
  (Object.keys(plantRules) as PlantKind[]).filter((kind) => plantRules[kind].fromChapter <= state.story.chapter);

/** "6:40 pagi", in steps of ten minutes. */
export function clockText(minute: number): string {
  const steps = Math.floor(minute / 10) * 10;
  const hour = Math.floor(steps / 60) % 24;
  const part = hour < 12 ? 'time.morning' : hour < 14 ? 'time.noon' : hour < 19 ? 'time.evening' : 'time.night';
  return `${hour % 12 || 12}:${String(steps % 60).padStart(2, '0')} ${t(part)}`;
}

/** Changes the page only when the text is new, so screen readers and layout stay calm. */
function setText(element: HTMLElement, value: string): void {
  if (element.textContent !== value) element.textContent = value;
}

function previewLines(state: GameState, placement: Placement, preview: Preview): string[] {
  const lines: string[] = [];
  if (placement.what === 'plant') {
    const { cost, nectar, daysToBloom } = plantRules[placement.kind];
    lines.push(t('preview.plant', { name: t(`plant.${placement.kind}`), cost, nectar, days: daysToBloom }));
  } else {
    lines.push(t('preview.hive', { cost: hiveCost(state), loss: hiveRules.splitLoss }));
  }
  if (preview.refusal) lines.push(`✕ ${t(`refuse.${preview.refusal}`)}`);
  if (preview.refusal === 'occupied' || preview.refusal === 'limit' || preview.refusal === 'locked') return lines;

  if (placement.what === 'hive') {
    lines.push(preview.nectarInBloom === 0
      ? t('preview.nectarNone')
      : t('preview.nectar', { tonight: short(preview.nectarTonight), bloom: short(preview.nectarInBloom) }));
  } else if (preview.hives.length === 0) {
    lines.push(t('preview.none'));
  }
  const shown = preview.hives.slice(0, 2);
  for (const hive of shown) {
    if (!hive.isNew) lines.push(t('preview.hiveName', { n: hive.hiveId }));
    if (hive.tomorrowMl > 0) lines.push(t('preview.tomorrow', { ml: whole(hive.tomorrowMl), type: t(`honey.${hive.tomorrowType}`) }));
    if (hive.bloomMl > 0) lines.push(t('preview.bloom', { ml: whole(hive.bloomMl), type: t(`honey.${hive.bloomType}`) }));
  }
  if (preview.hives.length > shown.length) lines.push(t('preview.more', { n: preview.hives.length - shown.length }));
  return lines;
}

export function createHud(root: HTMLElement, actions: HudActions): Hud {
  const day = el('span', { id: 'day' });
  const weather = el('span', {});
  const season = el('span', { className: 'wide-only' });
  const cash = el('span', { id: 'money' });
  const energyFill = el('div');
  const energyBar = el('span', { className: 'bar' }, energyFill);
  const energyNumber = el('span');
  const energyText = el('span', { id: 'energy-text' }, el('span', { className: 'wide-only' }, `${t('hud.energy')} `), energyNumber);
  const menu = button('', actions.menu);
  menu.append(icon('menu'));
  menu.ariaLabel = t('hud.menu');
  menu.id = 'menu';
  const pill = (...parts: Node[]) => el('span', { className: 'pill' }, ...parts);
  const top = el('div', { className: 'hud-top' },
    pill(weather, day, season), pill(icon('coin'), cash), pill(icon('energy'), energyBar, energyText), menu);

  const chapter = el('strong');
  const taskText = el('span');
  const arrow = el('span', { className: 'arrow', ariaHidden: 'true' }, '➤');
  const distance = el('span', { className: 'distance' }, arrow, el('span'));
  const task = el('p', { id: 'task', className: 'card' }, chapter, taskText, distance);
  const preview = el('div', { id: 'preview', className: 'card', hidden: true });
  const message = el('p', { id: 'toast', className: 'card', role: 'status' });

  const toolButtons = tools.map((tool, i) => {
    const made = button(t(`tool.${tool}`), () => actions.tool(tool));
    made.dataset.tool = tool;
    made.prepend(el('kbd', {}, String(i + 1)), icon(tool));
    return made;
  });
  const toolBar = el('div', { className: 'tools', role: 'toolbar', ariaLabel: t('hud.tools') }, ...toolButtons);
  const seeds = el('div', { className: 'seeds', role: 'toolbar', ariaLabel: t('hud.plants'), hidden: true });
  const act = button('', actions.act);
  act.id = 'act';
  root.append(el('div', { className: 'hud-head' }, top, el('div', { className: 'hud-info' }, task, preview, message)), act, el('div', { className: 'hud-bottom' }, seeds, toolBar));

  // After a click or tap, give the keyboard back to the game.
  root.addEventListener('click', (event) => {
    if (event.detail > 0 && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  });

  let weatherShown: IconName | undefined;
  let seedsShown = '';
  let previewShown = '';
  let toastTimer = 0;
  return {
    show: (visible) => { root.hidden = !visible; },
    update(hud) {
      const { state } = hud;
      setText(day, `${t('hud.day', { day: state.clock.day })} · ${clockText(state.clock.minute)}`);
      setText(season, `· ${t(`season.${hud.season}`)}`);
      setText(cash, `RM${money(state.money)}`);
      energyFill.style.width = `${(state.player.energy / energyRules.max) * 100}%`;
      energyBar.classList.toggle('low', state.player.energy < 20);
      const sky: IconName = hud.raining ? 'rain' : isNight(state) ? 'moon' : 'sun';
      if (sky !== weatherShown) weather.replaceChildren(icon(weatherShown = sky));
      setText(energyNumber, String(whole(state.player.energy)));
      toolButtons.forEach((made, i) => { made.ariaPressed = String(tools[i] === hud.tool); });

      const step = currentStep(state);
      const [have, need] = step ? progress(state, step) : [0, 1];
      setText(chapter, say(chapterNames[state.story.chapter]!));
      setText(taskText, say(step ? scenes[step.id].task : freePlayTask) + (need > 1 ? ` (${have}/${need})` : ''));
      distance.hidden = !hud.way;
      if (hud.way) {
        arrow.style.rotate = `${Math.atan2(hud.way.z, hud.way.x)}rad`;
        setText(distance.lastElementChild as HTMLElement, t('hud.tiles', { count: whole(hud.way.distance) }));
      }

      seeds.hidden = hud.tool !== 'plant';
      const kinds = unlockedPlants(state).join();
      if (kinds !== seedsShown) {
        seedsShown = kinds;
        seeds.replaceChildren(...unlockedPlants(state).map((kind) => {
          const made = button(`${t(`plant.${kind}`)} RM${plantRules[kind].cost}`, () => actions.plant(kind));
          made.dataset.plant = kind;
          return made;
        }));
      }
      for (const made of seeds.children as HTMLCollectionOf<HTMLButtonElement>) {
        made.ariaPressed = String(made.dataset.plant === hud.plantKind);
      }

      setText(act, t(hud.actLabel));
      act.classList.toggle('idle', !hud.canAct);
      const lines = hud.placement && hud.preview ? previewLines(state, hud.placement, hud.preview) : [];
      preview.hidden = lines.length === 0;
      if (lines.join() !== previewShown) {
        previewShown = lines.join();
        preview.replaceChildren(...lines.map((line) => el('p', {}, line)));
      }
    },
    toast(text) {
      message.textContent = text;
      clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => { message.textContent = ''; }, (view.toastSeconds + text.length / view.lettersPerSecond) * 1000);
    },
  };
}
