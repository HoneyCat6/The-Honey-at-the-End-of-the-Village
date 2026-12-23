import { t } from '../data/text.ts';
import { button, el } from './dom.ts';

export interface Panels {
  isOpen(): boolean;
  /** Shows one panel, replacing any other. `onClose` runs when the player closes it, also with Esc. */
  open(title: string, content: (Node | string | false)[], onClose?: () => void): void;
  close(): void;
}

/** One dialog element for every panel. The browser handles focus, Esc and the background. */
export function createPanels(root: HTMLElement, onOpen: () => void = () => {}): Panels {
  const dialog = el('dialog', { className: 'panel' });
  root.append(dialog);
  let closed: (() => void) | undefined;

  const finish = () => {
    const done = closed;
    closed = undefined;
    done?.();
  };
  // The browser sends this a moment late. If another panel has opened by then, it is not for us.
  dialog.addEventListener('close', () => {
    if (!dialog.open) finish();
  });

  return {
    isOpen: () => dialog.open,
    open(title, content, onClose) {
      closed = onClose;
      const heading = el('h2', { id: 'panel-title', tabIndex: -1 }, title);
      dialog.setAttribute('aria-labelledby', 'panel-title');
      dialog.replaceChildren(heading, ...content.filter((item) => item !== false));
      if (!dialog.open) dialog.showModal();
      heading.focus();
      onOpen();
    },
    close() {
      dialog.close();
      finish();
    },
  };
}

export const closeButton = (panels: Panels): HTMLButtonElement => button(t('panel.close'), panels.close);
