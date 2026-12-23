import type { Look } from '../../data/looks.ts';
import { palette as c } from '../../data/view.ts';
import type { Kit } from '../kit.ts';

/** A rounded little person, facing +z. */
export function person(kit: Kit, look: Look, beard = look.hairColor): void {
  const skin = look.skin ?? c.skin;
  kit.at(0, 0, 0, () => {
    if (look.robe) kit.tube(look.lower, 0.2, 0.3, 0.5, [0, 0.27, 0]);
    else for (const x of [-0.1, 0.1]) kit.tube(look.lower, 0.09, 0.1, 0.42, [x, 0.23, 0], { sides: 6 });
    for (const x of [-0.1, 0.1]) kit.box(c.bark, [0.14, 0.08, 0.22], [x, 0.04, 0.04], { line: false });
    kit.tube(look.shirt, 0.17, 0.25, 0.46, [0, 0.66, 0]);
    if (look.apron) kit.box(look.apron, [0.3, 0.42, 0.06], [0, 0.56, 0.22], { line: false });
    for (const side of [-1, 1]) {
      kit.tube(look.shirt, 0.065, 0.075, 0.36, [side * 0.26, 0.68, 0.02], { turn: [0, 0, side * 0.3], sides: 6 });
      kit.ball(skin, 0.075, [side * 0.32, 0.49, 0.03], { detail: 0 });
    }
    kit.ball(skin, 0.27, [0, 1.1, 0], { detail: 2 });
    for (const x of [-0.1, 0.1]) kit.ball(c.bark, 0.035, [x, 1.12, 0.25], { detail: 0, line: false });
    if (look.glasses) for (const x of [-0.1, 0.1]) kit.ring(c.bark, 0.07, 0.012, [x, 1.12, 0.265], { line: false });
    if (look.beard) kit.ball(beard, 0.15, [0, 0.96, 0.17], { stretch: [1, 0.7, 0.7], line: false });
    hair(kit, look);
  }, 0, look.size ?? 1);
}

function hair(kit: Kit, { hair: style, hairColor: color, skin = c.skin, glasses }: Look): void {
  if (style === 'tudung') {
    kit.ball(color, 0.32, [0, 1.13, -0.05], { detail: 2 });
    kit.cone(color, 0.33, 0.4, [0, 0.9, 0.0], { sides: 10 });
    kit.ball(skin, 0.225, [0, 1.1, 0.085], { detail: 2, line: false });
    for (const x of [-0.09, 0.09]) kit.ball(c.bark, 0.035, [x, 1.12, 0.3], { detail: 0, line: false });
    if (glasses) for (const x of [-0.09, 0.09]) kit.ring(c.bark, 0.07, 0.013, [x, 1.12, 0.32], { line: false });
    return;
  }
  if (style === 'songkok') {
    kit.tube(color, 0.21, 0.24, 0.2, [0, 1.36, 0], { sides: 10 });
    return;
  }
  if (style === 'cap') {
    kit.ball(color, 0.285, [0, 1.17, -0.02], { stretch: [1, 0.8, 1] });
    kit.box(color, [0.3, 0.04, 0.2], [0, 1.22, 0.3]);
    return;
  }
  kit.ball(color, 0.29, [0, 1.17, -0.06], { stretch: [1, 0.9, 0.95] });
  if (style === 'long') kit.box(color, [0.4, 0.46, 0.12], [0, 0.95, -0.22]);
  if (style === 'bun') kit.ball(color, 0.14, [0, 1.42, -0.12]);
}

/** Si Bulan, a small sun bear sitting up, with a crescent on the chest. Faces +z. */
export function bear(kit: Kit): void {
  kit.ball(c.bear, 0.46, [0, 0.45, 0], { stretch: [1, 1.05, 0.95] });
  kit.ball(c.bear, 0.31, [0, 1.02, 0.12]);
  for (const x of [-0.22, 0.22]) kit.ball(c.bear, 0.1, [x, 1.27, 0.05], { detail: 0 });
  kit.ball(c.woodPale, 0.16, [0, 0.95, 0.36], { stretch: [1, 0.8, 1], line: false });
  kit.ball(c.bark, 0.05, [0, 1.0, 0.5], { detail: 0, line: false });
  for (const x of [-0.12, 0.12]) kit.ball(c.white, 0.035, [x, 1.1, 0.39], { detail: 0, line: false });
  // The crescent: a row of small dots along a curve.
  for (let i = -3; i <= 3; i++) kit.ball(c.amber, 0.055, [i * 0.075, 0.6 + i * i * 0.017, 0.44 - Math.abs(i) * 0.025], { detail: 0, line: false });
  for (const x of [-0.36, 0.36]) kit.ball(c.bear, 0.16, [x, 0.5, 0.22], { stretch: [0.8, 1.4, 0.9] });
  for (const x of [-0.24, 0.24]) kit.ball(c.bear, 0.17, [x, 0.14, 0.34]);
}

export function gecko(kit: Kit): void {
  kit.ball(c.lime, 0.13, [0, 0.1, 0], { stretch: [0.8, 0.6, 1.7] });
  kit.ball(c.lime, 0.1, [0, 0.13, 0.24], { detail: 0 });
  kit.cone(c.lime, 0.06, 0.4, [0, 0.08, -0.34], { turn: [-Math.PI / 2, 0, 0], sides: 5 });
  for (const [x, z] of [[-0.14, 0.1], [0.14, 0.1], [-0.14, -0.1], [0.14, -0.1]] as const) kit.box(c.lime, [0.14, 0.03, 0.04], [x, 0.03, z], { line: false });
}
