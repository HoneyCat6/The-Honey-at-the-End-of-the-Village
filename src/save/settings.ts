import * as v from 'valibot';

/** Choices that belong to this device, not to one game. */
export interface Settings {
  lang: 'ms' | 'en';
  relaxed: boolean;
  textScale: 1 | 1.15 | 1.3;
  /** 0 to 1. */
  music: number;
  effects: number;
}

const key = 'madu.settings';
export const defaultSettings: Settings = { lang: 'ms', relaxed: false, textScale: 1, music: 0.6, effects: 0.8 };

const volume = (fallback: number) => v.fallback(v.pipe(v.number(), v.minValue(0), v.maxValue(1)), fallback);
const schema = v.object({
  lang: v.fallback(v.picklist(['ms', 'en']), defaultSettings.lang),
  relaxed: v.fallback(v.boolean(), defaultSettings.relaxed),
  textScale: v.fallback(v.picklist([1, 1.15, 1.3]), defaultSettings.textScale),
  music: volume(defaultSettings.music),
  effects: volume(defaultSettings.effects),
});

/** A damaged or missing value falls back to its default. */
export function readSettings(storage: Storage): Settings {
  try {
    const result = v.safeParse(schema, JSON.parse(storage.getItem(key) ?? '{}'));
    return result.success ? result.output : { ...defaultSettings };
  } catch {
    return { ...defaultSettings };
  }
}

export function writeSettings(storage: Storage, settings: Settings): void {
  try {
    storage.setItem(key, JSON.stringify(settings));
  } catch (error) {
    console.warn(error); // storage is full or blocked; the choice still works until the tab closes
  }
}
