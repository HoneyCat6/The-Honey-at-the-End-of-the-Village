import type { Lang } from '../data/text.ts';
import { getLang, t } from '../data/text.ts';
import { button, el, money } from './dom.ts';

/** Chrome and Android send this when the game can be installed. */
interface InstallEvent extends Event {
  prompt(): Promise<void>;
}
let installer: InstallEvent | undefined;
let installReady: (() => void) | undefined;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installer = event as InstallEvent;
  installReady?.();
});

export interface TitleActions {
  /** The game that Continue opens, if there is one. */
  current: { day: number; money: number } | undefined;
  resume(): void;
  startNew(): void;
  openFile(): void;
  language(lang: Lang): void;
}

export interface Title {
  hide(): void;
  say(message: string): void;
}

export const languageButtons = (choose: (lang: Lang) => void): HTMLElement =>
  el('div', { className: 'choices', role: 'group', ariaLabel: t('settings.language') }, ...(['ms', 'en'] as const).map((lang) => {
    const made = button(lang === 'ms' ? 'Bahasa Melayu' : 'English', () => choose(lang));
    made.lang = lang;
    made.ariaPressed = String(getLang() === lang);
    return made;
  }));

export function showTitle(root: HTMLElement, actions: TitleActions): Title {
  const { current } = actions;
  const install = button(t('title.install'), () => void installer?.prompt());
  install.hidden = !installer;
  installReady = () => { install.hidden = false; };
  const onIphone = /iPhone|iPad/.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches;
  const message = el('p', { className: 'title-message', role: 'status' });

  const start = current && button('', actions.resume, 'primary big');
  start?.append(t('title.continue'), el('small', {}, t('title.continueInfo', { day: current!.day, money: money(current!.money) })));
  const fresh = button(t('title.new'), actions.startNew, current ? 'big' : 'primary big');
  const screen = el('main', { className: 'title' },
    el('div', { className: 'title-card' },
      el('h1', {}, t('game.name')),
      el('p', { className: 'tagline' }, t('title.tagline')),
      start, fresh,
      button(t('title.file'), actions.openFile),
      install,
      onIphone && el('p', { className: 'note' }, t('title.installIos')),
      languageButtons(actions.language),
      message,
    ),
  );
  root.append(screen);
  (start ?? fresh).focus();
  return {
    hide: () => screen.remove(),
    say: (text) => { message.textContent = text; },
  };
}
