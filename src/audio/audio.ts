import type { Instrument, Note } from './tune.ts';
import { stepsPerBar, writeBar } from './tune.ts';

export type Effect =
  | 'step' | 'kick' | 'dig' | 'plant' | 'water' | 'coin' | 'pop' | 'touch' | 'place' | 'no' | 'page' | 'good' | 'morning' | 'talk' | 'build';

/** What can be heard around the player right now. All levels are 0 to 1. */
export interface Surroundings {
  night: boolean;
  /** How many families are back: one instrument each. */
  families: number;
  hum: number;
  river: number;
  rain: number;
}

export interface Sound {
  /** Browsers only allow sound after a tap or a key, so call this from one. */
  wake(): void;
  volumes(music: number, effects: number): void;
  surroundings(now: Surroundings): void;
  play(effect: Effect): void;
  pause(paused: boolean): void;
}

const secondsPerStep = 60 / 84 / 4;
const lowestC = 65.41;
const hertz = (semitones: number): number => lowestC * 2 ** (semitones / 12);

/** Everything is made live with Web Audio; there are no sound files (PRD 8). */
export function createSound(): Sound {
  let context: AudioContext | undefined;
  let music: GainNode;
  let effects: GainNode;
  let noise: AudioBuffer;
  let loops: { hum: GainNode; river: GainNode; rain: GainNode; crickets: GainNode };
  let levels = { music: 0, effects: 0 };
  let around: Surroundings = { night: false, families: 0, hum: 0, river: 0, rain: 0 };
  let nextBar = 0;
  let nextTime = 0;

  function start(): AudioContext {
    const audio = new AudioContext();
    const out = audio.createDynamicsCompressor();
    out.connect(audio.destination);
    const bus = () => {
      const gain = audio.createGain();
      gain.connect(out);
      return gain;
    };
    music = bus();
    effects = bus();

    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const samples = noise.getChannelData(0);
    let seed = 1;
    for (let i = 0; i < samples.length; i++) {
      seed = (seed * 16807) % 2147483647;
      samples[i] = (seed / 2147483647) * 2 - 1;
    }
    const wash = (frequency: number, type: BiquadFilterType) => {
      const source = new AudioBufferSourceNode(audio, { buffer: noise, loop: true });
      const filter = new BiquadFilterNode(audio, { type, frequency });
      const gain = new GainNode(audio, { gain: 0 });
      source.connect(filter).connect(gain).connect(effects);
      source.start();
      return gain;
    };
    const hum = new GainNode(audio, { gain: 0 });
    const soften = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 520 });
    for (const detune of [-9, 0, 11]) {
      const voice = new OscillatorNode(audio, { type: 'sawtooth', frequency: 196, detune });
      voice.connect(soften);
      voice.start();
    }
    soften.connect(hum).connect(effects);

    // Crickets: one high note, switched on and off quickly.
    const crickets = new GainNode(audio, { gain: 0 });
    const chirp = new OscillatorNode(audio, { frequency: 4300 });
    const pulse = new GainNode(audio, { gain: 0 });
    const beat = new OscillatorNode(audio, { type: 'square', frequency: 13 });
    const slow = new GainNode(audio, { gain: 0 });
    const breath = new OscillatorNode(audio, { frequency: 0.6 });
    beat.connect(new GainNode(audio, { gain: 0.5 })).connect(pulse.gain);
    breath.connect(slow.gain);
    chirp.connect(pulse).connect(slow).connect(crickets).connect(effects);
    for (const voice of [chirp, beat, breath]) voice.start();

    loops = { hum, river: wash(700, 'lowpass'), rain: wash(2600, 'highpass'), crickets };
    nextTime = audio.currentTime + 0.3;
    window.setInterval(schedule, 200);
    return audio;
  }

  /** One soft note with a quick start and a slower end. */
  function tone(bus: GainNode, type: OscillatorType, frequency: number, at: number, length: number, level: number, attack = 0.008, slideTo?: number): void {
    const gain = new GainNode(context!, { gain: 0 });
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + Math.max(length, attack + 0.03));
    const voice = new OscillatorNode(context!, { type, frequency });
    if (slideTo) voice.frequency.exponentialRampToValueAtTime(slideTo, at + length);
    voice.connect(gain).connect(bus);
    voice.start(at);
    voice.stop(at + length + 0.1);
  }

  function hiss(bus: GainNode, frequency: number, at: number, length: number, level: number, type: BiquadFilterType = 'bandpass'): void {
    const gain = new GainNode(context!, { gain: level });
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + length);
    const source = new AudioBufferSourceNode(context!, { buffer: noise });
    source.connect(new BiquadFilterNode(context!, { type, frequency })).connect(gain).connect(bus);
    source.start(at, 0, length + 0.05);
  }

  const voices: Record<Instrument, (note: Note, at: number, length: number) => void> = {
    gambus: ({ pitch }, at) => {
      tone(music, 'triangle', hertz(pitch), at, 0.7, 0.2);
      tone(music, 'sine', hertz(pitch + 12), at, 0.25, 0.06);
    },
    seruling: ({ pitch }, at, length) => tone(music, 'sine', hertz(pitch), at, length * 1.2, 0.075, 0.09),
    bass: ({ pitch }, at, length) => tone(music, 'triangle', hertz(pitch), at, length, 0.2, 0.02),
    kompang: ({ pitch }, at) => (pitch === 0 ? tone(music, 'sine', 120, at, 0.2, 0.22, 0.004, 62) : hiss(music, 900, at, 0.09, 0.1)),
    bonang: ({ pitch }, at) => {
      tone(music, 'sine', hertz(pitch), at, 0.9, 0.06);
      tone(music, 'sine', hertz(pitch) * 2.76, at, 0.3, 0.02);
    },
    strings: ({ pitch }, at, length) => tone(music, 'triangle', hertz(pitch), at, length * 1.1, 0.045, 0.7),
    rebab: ({ pitch }, at, length) => tone(music, 'sawtooth', hertz(pitch), at, length, 0.018, 0.25),
  };

  function schedule(): void {
    if (!context || context.state !== 'running') return;
    if (nextTime < context.currentTime) nextTime = context.currentTime + 0.1; // after a pause
    if (nextTime > context.currentTime + 0.5) return;
    // Every fifth phrase is silent, so the music never gets tiring.
    if (levels.music > 0 && Math.floor(nextBar / 8) % 5 !== 4) {
      for (const note of writeBar(nextBar, around.families, around.night)) {
        voices[note.instrument](note, nextTime + note.step * secondsPerStep, note.length * secondsPerStep);
      }
    }
    nextTime += stepsPerBar * secondsPerStep;
    nextBar += 1;
  }

  function ease(gain: GainNode, value: number): void {
    gain.gain.setTargetAtTime(value, context!.currentTime, 0.4);
  }

  const sounds: Record<Effect, (at: number) => void> = {
    step: (at) => hiss(effects, 420, at, 0.06, 0.1),
    kick: (at) => { tone(effects, 'triangle', 210, at, 0.09, 0.2, 0.003, 120); hiss(effects, 900, at, 0.04, 0.12); },
    dig: (at) => { hiss(effects, 300, at, 0.16, 0.5, 'lowpass'); hiss(effects, 1100, at + 0.05, 0.1, 0.12); },
    plant: (at) => { hiss(effects, 300, at, 0.14, 0.45, 'lowpass'); tone(effects, 'sine', 330, at + 0.12, 0.16, 0.14, 0.01, 520); },
    water: (at) => { for (let i = 0; i < 5; i++) tone(effects, 'sine', 700 + i * 130, at + i * 0.05, 0.09, 0.07, 0.005, 420 + i * 90); hiss(effects, 1800, at, 0.3, 0.1); },
    coin: (at) => { tone(effects, 'triangle', 988, at, 0.12, 0.16); tone(effects, 'triangle', 1319, at + 0.08, 0.35, 0.16); },
    pop: (at) => tone(effects, 'sine', 260, at, 0.12, 0.22, 0.005, 620),
    touch: (at) => tone(effects, 'sawtooth', 170, at, 0.22, 0.12, 0.01, 110),
    place: (at) => { tone(effects, 'triangle', 150, at, 0.16, 0.35, 0.004, 90); hiss(effects, 700, at, 0.07, 0.2); },
    no: (at) => { tone(effects, 'triangle', 220, at, 0.12, 0.12); tone(effects, 'triangle', 185, at + 0.1, 0.18, 0.12); },
    page: (at) => hiss(effects, 2400, at, 0.09, 0.07),
    good: (at) => [523, 659, 784, 1047].forEach((f, i) => tone(effects, 'triangle', f, at + i * 0.09, 0.4, 0.13)),
    morning: (at) => [392, 523, 659].forEach((f, i) => tone(effects, 'sine', f, at + i * 0.18, 0.7, 0.12, 0.03)),
    talk: (at) => tone(effects, 'triangle', 300, at, 0.07, 0.07, 0.005, 360),
    build: (at) => { for (let i = 0; i < 4; i++) { tone(effects, 'square', 190, at + i * 0.17, 0.06, 0.07, 0.003, 120); hiss(effects, 1500, at + i * 0.17, 0.05, 0.16); } },
  };

  return {
    wake() {
      context ??= start();
      if (context.state === 'suspended') void context.resume();
      music.gain.value = levels.music;
      effects.gain.value = levels.effects;
    },
    volumes(musicLevel, effectLevel) {
      levels = { music: musicLevel, effects: effectLevel };
      if (!context) return;
      ease(music, musicLevel);
      ease(effects, effectLevel);
    },
    surroundings(now) {
      around = now;
      if (!context) return;
      ease(loops.hum, now.hum * 0.05);
      ease(loops.river, now.river * 0.16);
      ease(loops.rain, now.rain * 0.09);
      ease(loops.crickets, now.night && now.rain === 0 ? 0.012 : 0);
    },
    play(effect) {
      if (context?.state === 'running' && levels.effects > 0) sounds[effect](context.currentTime);
    },
    pause(paused) {
      if (paused) void context?.suspend();
      else void context?.resume();
    },
  };
}
