import { t } from '../data/text.ts';
import type { Save, Settings } from '../save/schema.ts';
import { readSaveFile } from '../save/schema.ts';
import type { Slot } from '../save/slots.ts';
import { slotNumbers } from '../save/slots.ts';
import { button, el, money } from './dom.ts';
import type { Panels } from './panel.ts';

export interface MenuActions {
  settings: Settings;
  slot: number;
  read(slot: number): Slot;
  play(slot: number): void;
  startNew(slot: number): void;
  useFile(save: Save): void;
  exportFile(): void;
}

export function openMenu(panels: Panels, actions: MenuActions): void {
  const again = () => openMenu(panels, actions);
  const actionRow = (...buttons: HTMLElement[]) => el('div', { className: 'actions' }, ...buttons);
  const ask = (question: string, yes: () => void) => panels.open(t('menu.title'), [
    el('p', {}, question),
    actionRow(button(t('menu.replace'), yes, 'primary'), button(t('panel.cancel'), again)),
  ]);

  const relaxed = el('input', { type: 'checkbox', checked: actions.settings.relaxed });
  relaxed.onchange = () => { actions.settings.relaxed = relaxed.checked; };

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
  const file = el('input', { type: 'file', accept: '.json,application/json', id: 'file', hidden: true });
  file.onchange = async () => {
    const [picked] = file.files ?? [];
    file.value = '';
    if (!picked) return;
    // Nothing is changed until the whole file has passed the check and the player agrees.
    const save = await readSaveFile(picked);
    if (!save) {
      problem.textContent = t('menu.badFile');
      return;
    }
    ask(t('menu.replaceFile', { day: save.clock.day, money: money(save.money), n: actions.slot }), () => actions.useFile(save));
  };

  panels.open(t('menu.title'), [
    actionRow(button(t('menu.resume'), panels.close, 'primary')),
    el('label', { className: 'check' }, relaxed, t('menu.relaxed')),
    el('h3', {}, t('menu.slots')),
    el('ul', {}, ...slots),
    actionRow(button(t('menu.export'), actions.exportFile), button(t('menu.import'), () => file.click()), file),
    problem,
  ]);
}
