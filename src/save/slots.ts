import { saveRules } from '../data/rules.ts';
import type { Save } from './schema.ts';
import { parseSave } from './schema.ts';

const slotKey = (slot: number): string => `madu.save.${slot}`;
const currentKey = 'madu.slot';

export const slotNumbers: readonly number[] = Array.from({ length: saveRules.slots }, (_, i) => i + 1);

export type Slot = { kind: 'empty' } | { kind: 'broken' } | { kind: 'saved'; save: Save };

/** Browser storage can be missing or full, so nothing here throws. */
function attempt<T>(action: () => T, otherwise: T): T {
  try {
    return action();
  } catch (error) {
    console.warn(error);
    return otherwise;
  }
}

export function readSlot(storage: Storage, slot: number): Slot {
  const json = attempt(() => storage.getItem(slotKey(slot)), null);
  if (json === null) return { kind: 'empty' };
  const save = parseSave(json);
  return save ? { kind: 'saved', save } : { kind: 'broken' };
}

/** The previous save is kept as it was before the first write in a newer format (PRD 9.3). */
function isOlder(json: string | null): boolean {
  return json !== null && attempt(() => (JSON.parse(json) as { version?: unknown }).version === 1, false);
}

/** Returns false when the browser refused to save. A save that cannot be read is kept as a copy. */
export function writeSlot(storage: Storage, slot: number, json: string): boolean {
  return attempt(() => {
    if (readSlot(storage, slot).kind === 'broken') {
      storage.setItem(`${slotKey(slot)}.broken`, storage.getItem(slotKey(slot))!);
    }
    if (isOlder(storage.getItem(slotKey(slot)))) storage.setItem(`${slotKey(slot)}.old`, storage.getItem(slotKey(slot))!);
    storage.setItem(slotKey(slot), json);
    storage.setItem(currentKey, String(slot));
    return true;
  }, false);
}

/** The slot played last, or the first one. */
export function currentSlot(storage: Storage): number {
  const saved = Number(attempt(() => storage.getItem(currentKey), null));
  return slotNumbers.includes(saved) ? saved : 1;
}
