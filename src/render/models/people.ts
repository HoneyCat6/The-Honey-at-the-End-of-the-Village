import { palette as c } from '../../data/view.ts';
import type { Kit } from '../kit.ts';

export interface Look {
  skin?: string;
  shirt: string;
  /** Trousers, sarong or skirt. */
  lower: string;
  hair: 'short' | 'long' | 'bun' | 'tudung' | 'songkok' | 'cap' | 'none';
  hairColor: string;
  /** A long baju or sarong hides the legs. */
  robe?: boolean;
  beard?: boolean;
  glasses?: boolean;
  apron?: string;
  /** Height, 1 is an adult. */
  size?: number;
}

/** A rounded little person, facing +z. */
export function person(kit: Kit, look: Look): void {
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
    if (look.beard) kit.ball(look.hairColor, 0.15, [0, 0.96, 0.17], { stretch: [1, 0.7, 0.7], line: false });
    hair(kit, look);
  }, 0, look.size ?? 1);
}

function hair(kit: Kit, { hair: style, hairColor: color }: Look): void {
  if (style === 'none') return;
  if (style === 'tudung') {
    kit.ball(color, 0.32, [0, 1.13, -0.05], { detail: 2 });
    kit.cone(color, 0.33, 0.4, [0, 0.9, 0.0], { sides: 10 });
    kit.ball(c.skin, 0.225, [0, 1.1, 0.085], { detail: 2, line: false });
    for (const x of [-0.09, 0.09]) kit.ball(c.bark, 0.035, [x, 1.12, 0.3], { detail: 0, line: false });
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
