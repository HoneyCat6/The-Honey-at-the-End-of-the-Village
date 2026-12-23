type Child = Node | string | false | undefined;

/** Makes an element. Text always goes in as text, never as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, props: Partial<Omit<HTMLElementTagNameMap[K], 'dataset' | 'style'>> = {}, ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children.filter((child): child is Node | string => Boolean(child)));
  return element;
}

export const button = (label: string, onclick: () => void, className = ''): HTMLButtonElement =>
  el('button', { type: 'button', onclick, className }, label);

/** RM without needless zeros: 28, 32.20. */
export const money = (rm: number): string => (Number.isInteger(rm) ? String(rm) : rm.toFixed(2));
export const whole = (value: number): number => Math.round(value);
/** One decimal at most: 7.2, 8. */
export const short = (value: number): string => String(Math.round(value * 10) / 10);
