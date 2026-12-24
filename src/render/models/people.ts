import type { Group } from 'three';
import type { Look } from '../../data/looks.ts';
import { palette as c } from '../../data/view.ts';
import type { Joint, Kit } from '../kit.ts';
import { createKit } from '../kit.ts';

/** The moving parts of a person. Left and right are the person's own, so left is +x. */
export const part = { body: 0, head: 1, leftArm: 2, rightArm: 3, leftLeg: 4, rightLeg: 5, eyes: 6, hand: 7 } as const;
const personJoints: readonly Joint[] = [
  { at: [0, 0.44, 0] },
  { at: [0, 0.92, 0], parent: part.body },
  { at: [0.21, 0.84, 0.01], parent: part.body },
  { at: [-0.21, 0.84, 0.01], parent: part.body },
  { at: [0.1, 0.44, 0] },
  { at: [-0.1, 0.44, 0] },
  { at: [0, 1.2, 0.2], parent: part.head },
  { at: [-0.32, 0.47, 0.03], parent: part.rightArm },
];

/** What the player carries, to match the chosen tool. */
export type Held = 'plant' | 'water' | 'harvest' | 'hive';

/** A rounded little person, facing +z, whose arms, legs and head can move. */
export function person(look: Look, beard = look.hairColor, held?: Held): Group {
  const kit = createKit({ smooth: true });
  const skin = look.skin ?? c.skin;
  for (const [joint, x] of [[part.leftLeg, 0.1], [part.rightLeg, -0.1]] as const) {
    kit.joint(joint, () => {
      if (!look.robe) kit.tube(look.lower, 0.09, 0.1, 0.42, [x, 0.23, 0], { sides: 10 });
      kit.ball(c.bark, 0.1, [x, 0.06, 0.05], { stretch: [0.85, 0.6, 1.3] });
    });
  }
  if (look.robe) {
    kit.tube(look.lower, 0.2, 0.3, 0.5, [0, 0.27, 0], { sides: 14 });
    // A lighter woven band near the hem, and the end of the long baju.
    kit.tube(look.shirt, 0.283, 0.293, 0.05, [0, 0.14, 0], { sides: 14, line: false });
    kit.tube(look.shirt, 0.23, 0.275, 0.14, [0, 0.41, 0], { sides: 14 });
  } else kit.tube(c.bark, 0.235, 0.24, 0.05, [0, 0.46, 0], { sides: 14, line: false });
  kit.tube(look.shirt, 0.17, 0.25, 0.46, [0, 0.66, 0], { sides: 14 });
  if (!look.apron) for (const y of [0.56, 0.68, 0.8]) kit.ball(c.riceCream, 0.02, [0, y, 0.265 - (y - 0.43) * 0.17], { detail: 1, line: false });
  if (look.apron) kit.box(look.apron, [0.3, 0.42, 0.06], [0, 0.56, 0.22], { line: false });
  for (const [joint, side] of [[part.leftArm, 1], [part.rightArm, -1]] as const) {
    kit.joint(joint, () => {
      kit.tube(look.shirt, 0.065, 0.075, 0.36, [side * 0.26, 0.68, 0.02], { turn: [0, 0, side * 0.3], sides: 10 });
      kit.ball(skin, 0.085, [side * 0.32, 0.48, 0.03], { detail: 2 });
    });
  }
  if (held) kit.joint(part.hand, () => kit.at(-0.32, 0.47, 0.03, () => tools[held](kit)));
  // A big head on a small body. It grows from the neck, so hats and hair keep fitting.
  kit.joint(part.head, () => kit.at(0, -0.17, 0, () => {
    kit.ball(skin, 0.27, [0, 1.1, 0], { detail: 3 });
    face(kit, look, beard);
    hair(kit, look);
  }, 0, 1.2));
  const made = kit.finish({ joints: personJoints });
  made.scale.setScalar(look.size ?? 1);
  return made;
}

/** Eyes, brows, nose, cheeks and a smile. The eyes are their own joint, so they can blink. */
function face(kit: Kit, look: Look, beard: string): void {
  // In a tudung the face sits a little further forward.
  const front = look.hair === 'tudung' ? 0.055 : 0;
  /** A point on the round face, a little above the skin. */
  const on = (x: number, y: number, over = 0): [number, number, number] =>
    [x, y, front + over + Math.sqrt(Math.max(0, 0.27 ** 2 - x * x - (y - 1.1) ** 2))];
  const detail = { detail: 2, line: false } as const;
  for (const side of [-1, 1]) {
    const x = side * 0.105;
    kit.joint(part.eyes, () => {
      kit.ball(c.white, 0.056, on(x, 1.12, -0.012), { ...detail, stretch: [0.85, 1.1, 0.5], turn: [0, side * 0.4, 0] });
      kit.ball(c.bark, 0.04, on(x * 0.96, 1.117, 0.01), { ...detail, stretch: [0.85, 1.1, 0.4], turn: [0, side * 0.4, 0] });
      kit.ball(c.white, 0.012, on(x * 0.96 + 0.012, 1.137, 0.028), { detail: 1, line: false });
    });
    kit.box(look.hair === 'tudung' ? c.bark : look.hairColor, [0.085, 0.017, 0.02], on(x, 1.205, 0.004), { turn: [-0.35, side * 0.4, side * -0.14], line: false });
    kit.ball(c.hibiscus, 0.032, on(side * 0.165, 1.045, -0.024), { ...detail, stretch: [1.2, 0.6, 0.9], turn: [0, side * 0.7, 0] });
    if (look.glasses) kit.ring(c.bark, 0.072, 0.011, on(x, 1.12, 0.03), { turn: [0, side * 0.3, 0], line: false });
  }
  kit.ball(look.skin ?? c.skin, 0.026, on(0, 1.075, 0.004), detail);
  if (look.beard) kit.ball(beard, 0.15, [0, 0.95, front + 0.12], { detail: 2, stretch: [1.15, 0.62, 0.8], line: false });
  // The smile: three short pieces.
  for (const x of [-0.034, 0, 0.034]) kit.box('#8C3B34', [0.037, 0.014, 0.014], on(x, x === 0 ? 1.005 : 1.013, look.beard ? 0.035 : 0.004), { turn: [0.3, 0, Math.sign(x) * 0.45], line: false });
}

function hair(kit: Kit, { hair: style, hairColor: color, skin = c.skin }: Look): void {
  const round = { detail: 3 } as const;
  if (style === 'tudung') {
    kit.ball(color, 0.32, [0, 1.13, -0.05], round);
    kit.cone(color, 0.33, 0.42, [0, 0.9, 0.0], { sides: 18 });
    kit.ball(skin, 0.235, [0, 1.1, 0.075], { ...round, line: false });
    kit.ball(c.amber, 0.028, [0, 0.86, 0.17], { detail: 1, line: false }); // a small brooch
    return;
  }
  for (const x of [-0.27, 0.27]) kit.ball(skin, 0.055, [x, 1.08, 0], { detail: 2 });
  if (style === 'songkok') {
    kit.tube(color, 0.22, 0.262, 0.2, [0, 1.35, -0.02], { sides: 18 });
    return;
  }
  if (style === 'cap') {
    kit.ball(color, 0.285, [0, 1.19, -0.02], { ...round, stretch: [1, 0.8, 1] });
    kit.tube(color, 0.17, 0.17, 0.035, [0, 1.24, 0.24], { sides: 14, stretch: [1.1, 1, 1] });
    return;
  }
  kit.ball(color, 0.29, [0, 1.18, -0.07], { ...round, stretch: [1, 0.9, 0.95] });
  // Uneven tufts over the forehead.
  for (const [x, y, lean] of [[-0.17, 1.26, 0.5], [-0.06, 1.3, 0.2], [0.06, 1.3, -0.15], [0.17, 1.26, -0.5]] as const) {
    kit.ball(color, 0.085, [x, y, 0.17 - Math.abs(x) * 0.35], { detail: 2, stretch: [0.95, 0.75, 0.8], turn: [0, 0, lean], line: false });
  }
  if (style === 'long') kit.ball(color, 0.25, [0, 0.96, -0.16], { detail: 2, stretch: [1, 1.15, 0.5] });
  if (style === 'bun') kit.ball(color, 0.14, [0, 1.44, -0.12], { detail: 2 });
}

/** Drawn around the hand. */
const tools: Record<Held, (kit: Kit) => void> = {
  plant(kit) {
    kit.tube(c.roof, 0.11, 0.08, 0.14, [0, 0.02, 0.06], { sides: 7 });
    for (const side of [-1, 1]) kit.ball(c.leafLight, 0.09, [side * 0.06, 0.17, 0.06], { detail: 0, stretch: [1, 0.6, 0.7] });
  },
  water(kit) {
    kit.tube(c.water, 0.12, 0.14, 0.2, [0, -0.1, 0.08]);
    kit.ring(c.forestTeal, 0.09, 0.018, [0, 0.03, 0.08], { turn: [0, Math.PI / 2, 0], line: false });
    kit.tube(c.water, 0.03, 0.04, 0.24, [0, -0.04, 0.27], { turn: [0.9, 0, 0], sides: 6 });
  },
  harvest(kit) {
    kit.tube(c.amber, 0.085, 0.085, 0.17, [0, 0, 0.07]);
    kit.tube(c.riceCream, 0.095, 0.095, 0.05, [0, 0.11, 0.07]);
  },
  hive(kit) {
    kit.box(c.woodLight, [0.26, 0.2, 0.22], [0, 0, 0.1]);
    kit.box(c.roof, [0.32, 0.05, 0.28], [0, 0.13, 0.1]);
  },
};

export const bearPart = { body: 0, head: 1 } as const;
/** Si Bulan, a small sun bear sitting up, with a crescent on the chest. Faces +z. */
export function bear(): Group {
  const kit = createKit({ smooth: true });
  kit.ball(c.bear, 0.46, [0, 0.45, 0], { detail: 2, stretch: [1, 1.05, 0.95] });
  kit.joint(bearPart.head, () => {
    kit.ball(c.bear, 0.31, [0, 1.02, 0.12], { detail: 2 });
    for (const x of [-0.22, 0.22]) kit.ball(c.bear, 0.1, [x, 1.27, 0.05], { detail: 0 });
    kit.ball(c.woodPale, 0.16, [0, 0.95, 0.36], { stretch: [1, 0.8, 1], line: false });
    kit.ball(c.bark, 0.05, [0, 1.0, 0.5], { detail: 0, line: false });
    for (const x of [-0.12, 0.12]) kit.ball(c.white, 0.035, [x, 1.1, 0.39], { detail: 0, line: false });
  });
  // The crescent: a row of small dots along a curve.
  for (let i = -3; i <= 3; i++) kit.ball(c.amber, 0.055, [i * 0.075, 0.6 + i * i * 0.017, 0.44 - Math.abs(i) * 0.025], { detail: 0, line: false });
  for (const x of [-0.36, 0.36]) kit.ball(c.bear, 0.16, [x, 0.5, 0.22], { stretch: [0.8, 1.4, 0.9] });
  for (const x of [-0.24, 0.24]) kit.ball(c.bear, 0.17, [x, 0.14, 0.34]);
  return kit.finish({ joints: [{ at: [0, 0, 0] }, { at: [0, 0.85, 0.05], parent: 0 }] });
}

export function gecko(kit: Kit): void {
  kit.ball(c.lime, 0.13, [0, 0.1, 0], { stretch: [0.8, 0.6, 1.7] });
  kit.ball(c.lime, 0.1, [0, 0.13, 0.24], { detail: 0 });
  kit.cone(c.lime, 0.06, 0.4, [0, 0.08, -0.34], { turn: [-Math.PI / 2, 0, 0], sides: 5 });
  for (const [x, z] of [[-0.14, 0.1], [0.14, 0.1], [-0.14, -0.1], [0.14, -0.1]] as const) kit.box(c.lime, [0.14, 0.03, 0.04], [x, 0.03, z], { line: false });
}

export const henPart = { body: 0, neck: 1 } as const;
/** One of Nek Jah's hens. Faces +z. */
export function hen(feathers: string): Group {
  const kit = createKit({ smooth: true });
  for (const x of [-0.06, 0.06]) kit.tube(c.amber, 0.015, 0.015, 0.14, [x, 0.07, 0], { sides: 4, line: false });
  kit.ball(feathers, 0.18, [0, 0.27, 0], { stretch: [0.85, 0.85, 1.15] });
  kit.cone(feathers, 0.1, 0.24, [0, 0.4, -0.2], { turn: [-0.7, 0, 0], sides: 5 });
  for (const x of [-0.14, 0.14]) kit.ball(c.woodLight, 0.1, [x, 0.28, -0.02], { detail: 0, stretch: [0.4, 0.7, 1.2], line: false });
  kit.joint(henPart.neck, () => {
    kit.tube(feathers, 0.06, 0.09, 0.2, [0, 0.43, 0.14], { sides: 6 });
    kit.ball(feathers, 0.085, [0, 0.55, 0.16], { detail: 1 });
    kit.cone(c.amber, 0.03, 0.08, [0, 0.54, 0.27], { turn: [Math.PI / 2, 0, 0], sides: 4, line: false });
    for (const z of [0.11, 0.18]) kit.ball(c.berry, 0.035, [0, 0.64, z], { detail: 0, line: false });
    for (const x of [-0.06, 0.06]) kit.ball(c.bark, 0.016, [x, 0.57, 0.22], { detail: 0, line: false });
  });
  return kit.finish({ joints: [{ at: [0, 0.2, 0] }, { at: [0, 0.36, 0.1], parent: 0 }] });
}

/** A woven rattan ball. Its centre is the origin, so it can roll. */
export function rattanBall(kit: Kit, size: number): void {
  kit.ball(c.woodPale, size, [0, 0, 0], { detail: 1 });
  for (const turn of [[0, 0, 0], [Math.PI / 2, 0, 0], [0, Math.PI / 2, 0]] as const) kit.ring(c.wood, size, 0.014, [0, 0, 0], { turn, line: false });
}
