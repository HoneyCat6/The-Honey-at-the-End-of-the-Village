import { nextRandom } from '../sim/rng.ts';

export const instruments = ['gambus', 'seruling', 'bass', 'kompang', 'bonang', 'strings', 'rebab'] as const;
export type Instrument = (typeof instruments)[number];

export interface Note {
  instrument: Instrument;
  /** Sixteenth steps from the start of the bar, 0 to 15. */
  step: number;
  /** Semitones above the lowest C. Drums ignore it. */
  pitch: number;
  /** In steps. */
  length: number;
}

export const stepsPerBar = 16;
/** Five notes that always sound good together: C D E G A. */
const scale = [0, 2, 4, 7, 9];
const chords = [0, 3, 1, 4]; // places in the scale, one a bar
const pitchOf = (place: number, octave: number): number =>
  scale[((place % 5) + 5) % 5]! + 12 * (octave + Math.floor(place / 5));

/**
 * Writes one bar of music. The Prologue has a few plucked notes; every family that returns adds one
 * instrument (PRD 8). The same bar number always gives the same notes.
 */
export function writeBar(bar: number, families: number, night: boolean): Note[] {
  // Two bars of melody come back later in the phrase, so it feels like a song.
  let rng = [11, 23, 11, 37][bar % 4]! * 7919 + Math.floor(bar / 16) * 104729;
  const roll = () => {
    const next = nextRandom(rng);
    rng = next.rng;
    return next.value;
  };
  const root = chords[bar % 4]!;
  const playing = new Set(instruments.slice(0, Math.min(families, instruments.length - 1) + 1));
  const notes: Note[] = [];
  const add = (instrument: Instrument, step: number, pitch: number, length: number) => {
    if (playing.has(instrument)) notes.push({ instrument, step, pitch, length });
  };

  let place = root;
  for (let step = 0; step < stepsPerBar; step += 2) {
    const chance = step % 8 === 0 ? 0.95 : step % 4 === 0 ? 0.6 : 0.3;
    const move = Math.floor(roll() * 5) - 2;
    if (roll() > (night ? chance * 0.6 : chance)) continue;
    place = Math.max(-1, Math.min(6, place + move));
    add('gambus', step, pitchOf(place, 2), 3);
  }
  const long = Math.floor(roll() * 3);
  add('seruling', 0, pitchOf(root + long, 3), 6);
  if (roll() > 0.4) add('seruling', 8, pitchOf(root + long + 1, 3), 5);
  add('bass', 0, pitchOf(root, 0), 7);
  add('bass', 10, pitchOf(root + 2, 0), 4);
  if (!night) for (const [step, pitch] of [[0, 0], [6, 1], [8, 0], [11, 1], [14, 1]] as const) add('kompang', step, pitch, 1);
  for (const step of [2, 7, 10, 15]) if (roll() > 0.35) add('bonang', step, pitchOf(root + Math.floor(roll() * 5), 3), 2);
  for (const over of [0, 2]) add('strings', 0, pitchOf(root + over, 1), 16);
  if (bar % 2 === 1) add('rebab', 4, pitchOf(root + 2, 2), 10);
  return notes;
}
