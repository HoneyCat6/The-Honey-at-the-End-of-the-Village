import { expect, it } from 'vitest';
import { hidesPlayer } from '../../src/render/occlusion.ts';

it('fades a tree in front of the player, not one behind or beside', () => {
  const player = { x: 0, z: 0 };
  const camera = { x: 0, y: 11, z: 9 };
  expect(hidesPlayer(camera, player, { x: 0, z: 1.8 })).toBe(true);
  expect(hidesPlayer(camera, player, { x: 0, z: -4 })).toBe(false);
  expect(hidesPlayer(camera, player, { x: 5, z: 2 })).toBe(false);
});
