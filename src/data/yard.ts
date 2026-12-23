/** Where things stand in the yard, in tiles. North is -z. The rest of the world is in village.ts. */

export interface Box {
  x: number;
  z: number;
  width: number;
  depth: number;
}

export const yard = {
  /** The player stays inside this distance from the centre. */
  halfSize: 12,
  /** Touches the north edge, so nobody can walk behind it and disappear. */
  house: { x: 0, z: -10, width: 8, depth: 4 } satisfies Box,
  collectionBox: { x: 5, z: -7, width: 1, depth: 1 } satisfies Box,
  trunkSize: 0.8,
  trees: [
    { x: -8, z: -4 }, { x: 8, z: -3 }, { x: -9, z: 5 },
    { x: 9, z: 6 }, { x: 3, z: 9 }, { x: -4, z: 8 },
  ],
  /** Where the player stands to use the door. Also where each day starts. */
  door: { x: 0, z: -7.5 },
  nekJah: { x: -3, z: -7 },
} as const;

/** Everything that cannot be walked through. */
export const solids: readonly Box[] = [
  yard.house,
  yard.collectionBox,
  ...yard.trees.map((tree) => ({ ...tree, width: yard.trunkSize, depth: yard.trunkSize })),
];
