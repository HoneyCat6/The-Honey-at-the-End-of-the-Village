import { view } from '../data/view.ts';
import type { Direction } from './keyboard.ts';

export interface Touch {
  direction(): Direction;
  /** Where a finger or mouse button is being held still, for showing a hive's range. */
  heldAt(): { x: number; y: number } | undefined;
}

const dragStart = 10;

/** A floating joystick on the left half of the screen, and hold-to-look anywhere (PRD 7). */
export function createTouch(canvas: HTMLCanvasElement, stick: HTMLElement, knob: HTMLElement): Touch {
  let joystick: { id: number; startX: number; startY: number; x: number; y: number } | undefined;
  let hold: { id: number; x: number; y: number; since: number } | undefined;

  function place(): void {
    stick.hidden = !joystick || (joystick.x === 0 && joystick.y === 0);
    if (!joystick) return;
    stick.style.left = `${joystick.startX}px`;
    stick.style.top = `${joystick.startY}px`;
    knob.style.translate = `${joystick.x * view.joystickRadius}px ${joystick.y * view.joystickRadius}px`;
  }

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    hold ??= { id: event.pointerId, x: event.clientX, y: event.clientY, since: event.timeStamp };
    const leftHalf = event.clientX < window.innerWidth / 2;
    if (event.pointerType === 'mouse' || joystick || !leftHalf) return;
    joystick = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: 0, y: 0 };
  });

  canvas.addEventListener('pointermove', (event) => {
    if (hold?.id === event.pointerId && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > dragStart) hold = undefined;
    if (joystick?.id !== event.pointerId) return;
    const x = event.clientX - joystick.startX;
    const y = event.clientY - joystick.startY;
    const length = Math.hypot(x, y);
    const moving = length > dragStart;
    joystick.x = moving ? x / Math.max(length, view.joystickRadius) : 0;
    joystick.y = moving ? y / Math.max(length, view.joystickRadius) : 0;
    place();
  });

  const release = (event: PointerEvent) => {
    if (hold?.id === event.pointerId) hold = undefined;
    if (joystick?.id === event.pointerId) joystick = undefined;
    place();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);

  return {
    direction: () => ({ x: joystick?.x ?? 0, z: joystick?.y ?? 0 }),
    heldAt: () => (hold && performance.now() - hold.since >= view.holdMs ? { x: hold.x, y: hold.y } : undefined),
  };
}
