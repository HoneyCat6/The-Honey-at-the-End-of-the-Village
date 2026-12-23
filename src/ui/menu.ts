import type { Lang, TextKey } from '../data/text.ts';
import { t } from '../data/text.ts';
import type { Save } from '../save/schema.ts';
import { readSaveFile } from '../save/schema.ts';
import type { Settings } from '../save/settings.ts';
import type { Slot } from '../save/slots.ts';
import { slotNumbers } from '../save/slots.ts';
import { button, el, money } from './dom.ts';
import type { Panels } from './panel.ts';
import { languageButtons } from './title.ts';

export interface MenuActions {
  settings: Settings;
  settingsChanged(): void;
  language(lang: Lang): void;
  slot: number;
  read(slot: number): Slot;
  play(slot: number): void;
  startNew(slot: number): void;
  useFile(save: Save): void;
  exportFile(): void;
  /** Extra pages, such as friends and the honey book. */
  pages: { id: string; label: string; open(back: () => void): void }[];
}

const actionRow = (...buttons: (HTMLElement | false)[]) => el('div', { className: 'actions' }, ...buttons);
const paragraphs = (...keys: TextKey[]) => keys.map((key) => el('p', {}, t(key)));

export function openMenu(panels: Panels, actions: MenuActions): void {
  const back = () => openMenu(panels, actions);
  const page = (id: string, label: string, open: () => void) => {
    const made = button(label, open, 'wide');
    made.dataset.page = id;
    return made;
  };
  const backRow = () => actionRow(button(t('panel.back'), back));
  panels.open(t('menu.title'), [
    el('div', { className: 'menu-list' },
      button(t('menu.resume'), panels.close, 'primary wide'),
      ...actions.pages.map(({ id, label, open }) => page(id, label, () => open(back))),
      page('settings', t('menu.settings'), () => openSettings(panels, actions, back)),
      page('saves', t('menu.saves'), () => openSaves(panels, actions, back)),
      page('help', t('menu.help'), () => panels.open(t('menu.help'), [
        ...paragraphs('help.move', 'help.act', 'help.tools', 'help.range', 'help.bees', 'help.leave'), backRow(),
      ])),
      page('about', t('menu.about'), () => panels.open(t('menu.about'), [
        ...paragraphs('about.made', 'about.inspired', 'about.invented', 'about.privacy', 'about.font'), backRow(),
      ])),
    ),
  ]);
}

function openSettings(panels: Panels, { settings, settingsChanged, language }: MenuActions, back: () => void): void {
  const slider = (name: 'music' | 'effects') => {
    const input = el('input', { type: 'range', min: '0', max: '1', step: '0.1', value: String(settings[name]), id: `set-${name}` });
    input.oninput = () => {
      settings[name] = Number(input.value);
      settingsChanged();
    };
    return el('label', { className: 'setting' }, t(`settings.${name}`), input);
  };
  const relaxed = el('input', { type: 'checkbox', checked: settings.relaxed, id: 'set-relaxed' });
  relaxed.onchange = () => {
    settings.relaxed = relaxed.checked;
    settingsChanged();
  };
  const sizes = ([[1, 'settings.size1'], [1.15, 'settings.size2'], [1.3, 'settings.size3']] as const).map(([scale, label]) => {
    const made = button(t(label), () => {
      settings.textScale = scale;
      settingsChanged();
      sizes.forEach((other) => { other.ariaPressed = String(other === made); });
    });
    made.ariaPressed = String(settings.textScale === scale);
    return made;
  });
  panels.open(t('menu.settings'), [
    el('h3', {}, t('settings.language')), languageButtons(language),
    el('h3', {}, t('settings.size')), el('div', { className: 'choices', role: 'group', ariaLabel: t('settings.size') }, ...sizes),
    slider('music'), slider('effects'),
    el('label', { className: 'check' }, relaxed, t('settings.relaxed')),
    actionRow(button(t('panel.back'), back)),
  ]);
}

/** Lets the player pick a file. Nothing changes until it has passed every check and they agree. */
export function pickSave(root: HTMLElement, onGood: (save: Save) => void, onBad: () => void): void {
  const file = el('input', { type: 'file', accept: '.json,application/json', id: 'file', hidden: true });
  root.querySelector('#file')?.remove();
  root.append(file);
  file.onchange = async () => {
    const [picked] = file.files ?? [];
    file.remove();
    if (!picked) return;
    const save = await readSaveFile(picked);
    if (save) onGood(save);
    else onBad();
  };
  file.click();
}

export function openSaves(panels: Panels, actions: MenuActions, back: () => void): void {
  const again = () => openSaves(panels, actions, back);
  const ask = (question: string, yes: () => void) => panels.open(t('menu.saves'), [
    el('p', {}, question),
    actionRow(button(t('menu.replace'), yes, 'primary'), button(t('panel.cancel'), again)),
  ]);

  const slots = slotNumbers.map((n) => {
    const slot = actions.read(n);
    const isCurrent = n === actions.slot;
    const values: Record<string, string | number> = slot.kind === 'saved' ? { n, day: slot.save.clock.day, money: money(slot.save.money) } : { n };
    const label = slot.kind === 'empty' ? 'menu.slotEmpty' : slot.kind === 'broken' ? 'menu.slotBroken'
      : isCurrent ? 'menu.slotCurrent' : 'menu.slot';
    const startNew = () => actions.startNew(n);
    return el('li', { className: 'row' }, t(label, values), el('span', { className: 'actions' },
      slot.kind === 'saved' && !isCurrent && button(t('menu.play'), () => actions.play(n)),
      button(t('menu.new'), slot.kind === 'empty' ? startNew : () => ask(t('menu.replaceNew', { n }), startNew)),
    ));
  });

  const problem = el('p', { id: 'file-problem', role: 'alert' });
  const content = el('div', {});
  const open = () => pickSave(
    content,
    (save) => ask(t('menu.replaceFile', { day: save.clock.day, money: money(save.money), n: actions.slot }), () => actions.useFile(save)),
    () => { problem.textContent = t('menu.badFile'); },
  );
  panels.open(t('menu.saves'), [
    el('ul', {}, ...slots),
    el('p', { className: 'note' }, t('menu.exportHint')),
    actionRow(button(t('menu.export'), actions.exportFile), button(t('menu.import'), open)),
    content, problem,
    actionRow(button(t('panel.back'), back)),
  ]);
}
