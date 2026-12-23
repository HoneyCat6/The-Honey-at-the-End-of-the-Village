const directions: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export interface Direction {
  x: number;
  z: number;
}

export interface Keyboard {
  direction(): Direction;
  /** Q is held, to show the foraging range. */
  showRange(): boolean;
}

export interface KeyActions {
  act(): void;
  tool(number: number): void;
  menu(): void;
  /** False while a panel is open, so its own keys keep working. */
  enabled(): boolean;
}

export function createKeyboard(actions: KeyActions): Keyboard {
  const held = new Set<string>();

  window.addEventListener('keydown', (event) => {
    if (!actions.enabled() || event.ctrlKey || event.metaKey || event.altKey) return;
    held.add(event.code);
    if (event.code in directions) event.preventDefault();
    if (event.repeat) return;
    // Space on a focused button should press that button, as it does everywhere else.
    const onButton = event.target instanceof HTMLButtonElement;
    if (event.code === 'KeyE' || (event.code === 'Space' && !onButton)) {
      event.preventDefault();
      actions.act();
    } else if (event.code === 'Escape') {
      event.preventDefault();
      actions.menu();
    } else if (/^Digit[1-5]$/.test(event.code)) {
      actions.tool(Number(event.code.slice(-1)));
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  return {
    direction() {
      if (!actions.enabled()) held.clear();
      const sum = { x: 0, z: 0 };
      for (const code of held) {
        const [x, z] = directions[code] ?? [0, 0];
        sum.x += x;
        sum.z += z;
      }
      return { x: Math.sign(sum.x), z: Math.sign(sum.z) };
    },
    showRange: () => held.has('KeyQ'),
  };
}
