import type { DecorId } from '../../data/rules.ts';
import { palette as c } from '../../data/view.ts';
import type { Kit } from '../kit.ts';

/** A gabled roof along x, made of two slopes. */
export function gable(kit: Kit, color: string, width: number, depth: number, rise: number, y: number): void {
  const slope = Math.hypot(depth / 2, rise);
  const tilt = Math.atan2(rise, depth / 2);
  for (const side of [1, -1]) {
    kit.box(color, [width, 0.16, slope + 0.2], [0, y + rise / 2, (side * depth) / 4], { turn: [side * tilt, 0, 0] });
    // Ribs, as on a zinc roof. Small roofs stay plain.
    const ribs = width > 3 ? Math.round(width / 0.55) : 0;
    for (let i = 1; i < ribs; i++) {
      kit.box(color, [0.07, 0.07, slope + 0.2], [-width / 2 + (i * width) / ribs, y + rise / 2 + 0.1, (side * depth) / 4 + side * 0.04], { turn: [side * tilt, 0, 0], line: false });
    }
  }
  kit.box(c.woodPale, [width + 0.1, 0.14, 0.22], [0, y + rise + 0.06, 0]);
}

export function windowPane(kit: Kit, x: number, y: number, z: number): void {
  kit.box(c.wood, [0.95, 0.95, 0.08], [x, y, z]);
  kit.box(c.lamp, [0.7, 0.7, 0.06], [x, y, z + 0.04], { glow: true });
  kit.box(c.wood, [0.07, 0.75, 0.05], [x, y, z + 0.08], { line: false });
  kit.box(c.wood, [0.75, 0.07, 0.05], [x, y, z + 0.08], { line: false });
}

/** Nek Jah's timber house on short stilts. The centre of the footprint is the origin; the front is +z. */
export function kampungHouse(kit: Kit): void {
  for (const x of [-3.6, -1.8, 1.8, 3.6]) for (const z of [-1.6, 1.6]) kit.tube(c.stone, 0.16, 0.2, 0.5, [x, 0.25, z]);
  kit.box(c.wood, [8, 0.2, 4], [0, 0.55, 0]);
  kit.box(c.woodLight, [7.6, 2.1, 3.3], [0, 1.7, -0.25]);
  for (let i = -3; i <= 3; i++) kit.box(c.wood, [0.06, 2.1, 0.04], [i * 1.2, 1.7, 1.42], { line: false });
  kit.box(c.forestTeal, [1.15, 1.7, 0.1], [0, 1.5, 1.44]);
  kit.ball(c.amber, 0.07, [0.38, 1.45, 1.52], { detail: 0, line: false });
  for (const x of [-2.5, 2.5]) windowPane(kit, x, 1.75, 1.42);
  for (const x of [-3.8, -1, 1, 3.8]) kit.box(c.woodPale, [0.14, 1.9, 0.14], [x, 1.6, 1.85]);
  for (const x of [-2.4, 2.4]) {
    kit.box(c.woodPale, [2.7, 0.1, 0.1], [x, 1.15, 1.85]);
    for (let i = -3; i <= 3; i++) kit.box(c.woodPale, [0.07, 0.46, 0.05], [x + i * 0.38, 0.88, 1.85], { line: false });
  }
  gable(kit, c.roof, 8.8, 5, 1.5, 2.7);
  for (let i = 0; i < 2; i++) kit.box(c.woodPale, [1.5, 0.2, 0.35], [0, 0.42 - i * 0.22, 2.1 + i * 0.3]);
  kit.ball(c.lamp, 0.13, [1, 2.35, 1.95], { glow: true });
}

export function collectionBox(kit: Kit): void {
  kit.tube(c.wood, 0.09, 0.11, 0.5, [0, 0.25, 0]);
  kit.box(c.hibiscus, [0.85, 0.65, 0.65], [0, 0.78, 0]);
  gable(kit, c.riceCream, 1, 0.85, 0.22, 1.08);
  kit.box(c.bark, [0.5, 0.07, 0.04], [0, 0.88, 0.33], { line: false });
  kit.tube(c.amber, 0.11, 0.09, 0.18, [0, 0.66, 0.34], { line: false });
}

export function fence(kit: Kit, length: number): void {
  for (let x = 0; x <= length; x += 1.5) kit.box(c.woodPale, [0.12, 0.7, 0.12], [x, 0.35, 0]);
  for (const y of [0.28, 0.52]) kit.box(c.woodPale, [length, 0.08, 0.06], [length / 2, y, 0]);
}

export function doorMat(kit: Kit): void {
  kit.box(c.amber, [1.3, 0.05, 0.7], [0, 0.025, 0]);
}

interface House {
  width: number;
  depth: number;
  wall: string;
  roof: string;
  door?: string;
  rise?: number;
}

/** One village house. Closed, it is grey and boarded up with half its roof gone. */
export function house(kit: Kit, { width, depth, wall, roof, door = c.forestTeal, rise = 1.2 }: House, open: boolean): void {
  const top = 2.3;
  const front = depth / 2 - 0.35;
  kit.box(open ? c.stone : c.ashDark, [width, 0.24, depth], [0, 0.12, 0]);
  kit.box(open ? wall : c.ash, [width - 0.5, top - 0.2, depth - 0.7], [0, top / 2 + 0.1, 0]);
  kit.box(open ? door : c.ashDark, [1.1, 1.6, 0.1], [0, 1.02, front + 0.02]);
  for (const x of [-width / 3.2, width / 3.2]) {
    if (open) windowPane(kit, x, 1.4, front);
    else {
      kit.box(c.bark, [0.9, 0.9, 0.06], [x, 1.4, front]);
      for (const turn of [0.5, -0.45]) kit.box(c.woodPale, [1.3, 0.14, 0.06], [x, 1.4, front + 0.06], { turn: [0, 0, turn] });
    }
  }
  if (open) return gable(kit, roof, width + 0.5, depth + 0.6, rise, top);
  // Only the back slope is left, with bare beams in front.
  const slope = Math.hypot(depth / 2, rise);
  const tilt = Math.atan2(rise, depth / 2);
  kit.box(c.ashDark, [width * 0.7, 0.14, slope], [-width * 0.1, top + rise / 2, -depth / 4], { turn: [-tilt, 0, 0] });
  for (let i = 0; i < 4; i++) kit.box(c.ash, [0.12, 0.12, slope + 0.2], [-width / 2 + 0.6 + (i * (width - 1.2)) / 3, top + rise / 2, depth / 4], { turn: [tilt, 0, 0] });
}

/** Tables, stools and a striped shade in front of the warung. */
export function warungFront(kit: Kit): void {
  for (let i = 0; i < 5; i++) kit.box(i % 2 ? c.riceCream : c.hibiscus, [0.98, 0.08, 1.3], [-2 + i, 2.15, 2.4], { turn: [0.22, 0, 0] });
  for (const x of [-2, 2]) {
    kit.tube(c.woodLight, 0.45, 0.45, 0.07, [x, 0.7, 3.1], { sides: 10 });
    kit.tube(c.wood, 0.06, 0.1, 0.7, [x, 0.35, 3.1]);
    for (const side of [-0.65, 0.65]) kit.tube(c.schoolBlue, 0.17, 0.2, 0.4, [x + side, 0.2, 3.1]);
  }
}

export function timberPile(kit: Kit): void {
  for (const [x, y] of [[-0.3, 0.12], [0, 0.12], [0.3, 0.12], [-0.15, 0.36], [0.15, 0.36]] as const) {
    kit.tube(c.woodLight, 0.13, 0.13, 1.7, [x, y, 0], { turn: [Math.PI / 2, 0, 0], sides: 7 });
  }
}

export function flagpole(kit: Kit): void {
  kit.tube(c.white, 0.05, 0.06, 4.2, [0, 2.1, 0], { sides: 6 });
  kit.box(c.schoolBlue, [1, 0.6, 0.05], [0.52, 3.8, 0]);
  kit.ball(c.amber, 0.09, [0, 4.25, 0], { detail: 0 });
}

export function lampPost(kit: Kit): void {
  kit.tube(c.wood, 0.05, 0.08, 1.9, [0, 0.95, 0], { sides: 6 });
  kit.box(c.wood, [0.34, 0.06, 0.34], [0, 2.18, 0]);
  kit.ball(c.lamp, 0.17, [0, 2, 0], { glow: true });
}

export function signPost(kit: Kit, busy: boolean): void {
  for (const x of [-0.4, 0.4]) kit.box(c.wood, [0.09, 1, 0.09], [x, 0.5, 0]);
  kit.box(busy ? c.amber : c.riceCream, [1.05, 0.55, 0.08], [0, 0.95, 0.04]);
  for (const y of [1.06, 0.94, 0.82]) kit.box(c.bark, [0.7, 0.04, 0.03], [0, y, 0.09], { line: false });
}

export function orderBoard(kit: Kit, notes: number): void {
  for (const x of [-0.75, 0.75]) kit.box(c.wood, [0.12, 1.7, 0.12], [x, 0.85, 0]);
  kit.box(c.woodLight, [1.7, 1, 0.1], [0, 1.2, 0]);
  gable(kit, c.roof, 1.9, 0.6, 0.22, 1.75);
  for (let i = 0; i < notes; i++) kit.box(i === 1 ? c.lime : c.white, [0.38, 0.5, 0.03], [-0.52 + i * 0.52, 1.2, 0.08], { turn: [0, 0, (i - 1) * 0.08], line: false });
}

/** The way across the river, along z. */
export function bridge(kit: Kit, open: boolean): void {
  for (let i = 0; i <= 14; i++) {
    const z = -5.6 + i * 0.8;
    if (!open && i > 2 && i < 12) continue;
    kit.box(open ? (i % 2 ? c.woodLight : c.woodPale) : c.ash, [2.4, 0.12, 0.72], [0, 0.08, z], { turn: [0, open ? 0 : i * 0.05, 0] });
  }
  for (const x of [-1.15, 1.15]) {
    for (const z of [-5.4, -1.8, 1.8, 5.4]) if (open || Math.abs(z) > 3) kit.box(c.wood, [0.16, 1, 0.16], [x, 0.4, z]);
    if (open) kit.box(c.woodPale, [0.1, 0.1, 11.2], [x, 0.82, 0]);
  }
}

/** The way across the swamp, along x. */
export function boardwalk(kit: Kit, open: boolean): void {
  for (let i = 0; i < 9; i++) {
    if (!open && i < 7) continue;
    kit.box(i % 2 ? c.woodLight : c.woodPale, [0.64, 0.1, 2.3], [-32.6 + i * 0.7, 0.07, 0]);
  }
  if (open) for (const x of [-32.6, -30, -27.4]) for (const z of [-1.2, 1.2]) kit.box(c.wood, [0.13, 0.75, 0.13], [x, 0.3, z]);
}

export function stall(kit: Kit): void {
  kit.box(c.woodLight, [1.8, 0.1, 0.8], [0, 0.72, 0]);
  for (const x of [-0.8, 0.8]) kit.box(c.wood, [0.1, 0.7, 0.6], [x, 0.36, 0]);
  for (let i = 0; i < 4; i++) kit.tube(c.amber, 0.09, 0.1, 0.28, [-0.6 + i * 0.4, 0.92, 0]);
}

/** Bought from Ravi. Each has one place in the yard. */
export const decorModels: Record<DecorId, (kit: Kit) => void> = {
  pasu(kit) {
    for (const x of [-0.25, 0.25]) {
      kit.tube(c.roof, 0.2, 0.14, 0.3, [x, 0.15, 0]);
      kit.ball(c.leaf, 0.2, [x, 0.42, 0]);
      kit.ball(x < 0 ? c.hibiscus : c.violet, 0.09, [x, 0.6, 0.08], { detail: 0 });
    }
  },
  bangku(kit) {
    kit.box(c.woodLight, [1.5, 0.09, 0.5], [0, 0.45, 0]);
    kit.box(c.woodLight, [1.5, 0.4, 0.08], [0, 0.8, -0.24]);
    for (const x of [-0.6, 0.6]) kit.box(c.wood, [0.1, 0.44, 0.44], [x, 0.22, 0]);
  },
  lampu: lampPost,
  wau(kit) {
    kit.tube(c.woodPale, 0.05, 0.06, 2.6, [0, 1.3, 0], { sides: 5 });
    kit.box(c.hibiscus, [1.9, 0.5, 0.05], [0, 2.6, 0.1], { turn: [-0.2, 0, 0] });
    kit.cone(c.amber, 0.42, 0.9, [0, 2.1, 0.16], { sides: 3, turn: [0, Math.PI, 0] });
    kit.ring(c.forestTeal, 0.42, 0.06, [0, 1.6, 0.14], {});
  },
  buaian(kit) {
    for (const x of [-0.9, 0.9]) for (const side of [-0.35, 0.35]) kit.box(c.wood, [0.1, 2.1, 0.1], [x, 1, side], { turn: [side * 0.55, 0, 0] });
    kit.box(c.wood, [2.1, 0.12, 0.12], [0, 1.98, 0]);
    for (const x of [-0.4, 0.4]) kit.box(c.thatch, [0.05, 1.4, 0.05], [x, 1.3, 0], { line: false });
    kit.box(c.hibiscus, [1, 0.08, 0.42], [0, 0.6, 0]);
  },
};
