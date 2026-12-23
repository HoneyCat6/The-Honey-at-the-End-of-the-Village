import { palette as c } from '../../data/view.ts';
import type { Kit } from '../kit.ts';

/** A gabled roof along x, made of two slopes. */
export function gable(kit: Kit, color: string, width: number, depth: number, rise: number, y: number): void {
  const slope = Math.hypot(depth / 2, rise);
  const tilt = Math.atan2(rise, depth / 2);
  for (const side of [1, -1]) {
    kit.box(color, [width, 0.16, slope + 0.2], [0, y + rise / 2, (side * depth) / 4], { turn: [side * tilt, 0, 0] });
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
  for (const x of [-2.4, 2.4]) kit.box(c.woodPale, [2.7, 0.1, 0.1], [x, 1.15, 1.85]);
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
