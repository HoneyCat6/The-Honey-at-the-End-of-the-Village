import { expect, it } from 'vitest';
import { yard } from '../../../src/data/yard.ts';
import { frontTile, hiveInFront, plantInFront, spotInFront } from '../../../src/sim/targets.ts';
import { addHive, addPlant, dryDay, emptyGame } from './helpers.ts';

const south = { x: 0, z: 1 };
const north = { x: 0, z: -1 };

it('picks the tile, hive and plant in front, and prefers a dry plant', () => {
  const state = emptyGame();
  Object.assign(state.player, { x: 0.2, z: 2 });
  expect(frontTile(state, south)).toEqual({ x: 0, z: 3 });
  const hive = addHive(state, 0, 1, 1);
  expect(hiveInFront(state, north)).toBe(hive);
  expect(hiveInFront(state, south)).toBeUndefined();
  addPlant(state, 'airMata', 0, 3);
  const dry = addPlant(state, 'airMata', 1, 3, { watered: false });
  expect(plantInFront(state, south, dryDay)).toBe(dry);
});

it('uses the door only when facing the house, and the box from any side', () => {
  const state = emptyGame();
  expect(spotInFront(state, north)?.kind).toBe('door');
  expect(spotInFront(state, south)?.kind).toBeUndefined();
  Object.assign(state.player, { x: yard.collectionBox.x, z: yard.collectionBox.z + 1 });
  expect(spotInFront(state, north)?.kind).toBe('box');
});
