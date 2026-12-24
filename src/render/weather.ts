import { BoxGeometry, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial, Object3D } from 'three';
import { palette, view } from '../data/view.ts';

interface Point {
  x: number;
  z: number;
}

export interface Weather {
  mesh: InstancedMesh;
  /** `at` is the middle; without it there is nothing to see. */
  update(at: Point | undefined, seconds: number): void;
}

/** Spreads numbers evenly without randomness. */
export const spread = (i: number, step: number): number => (i * step) % 1;

/** Repeats something around a moving middle, while it stays in place on the ground. */
export const wrapAround = (value: number, middle: number, size: number): number =>
  ((((value - middle) % size) + size * 1.5) % size) - size / 2 + middle;

/** Thin streaks that fall around the player. */
export function createRain(): Weather {
  const count = view.rainDrops;
  const mesh = new InstancedMesh(new BoxGeometry(0.025, 0.5, 0.025), new MeshBasicMaterial({ color: '#DCEBF0', transparent: true, opacity: 0.55 }), count);
  mesh.frustumCulled = false;
  const dummy = new Object3D();
  return {
    mesh,
    update(at, seconds) {
      mesh.visible = Boolean(at);
      if (!at) return;
      for (let i = 0; i < count; i++) {
        // Walking moves through the rain instead of carrying it along.
        dummy.position.set(wrapAround(spread(i, 0.618) * 26, at.x, 26), 11 - ((seconds * 15 + spread(i, 0.37) * 11) % 11), wrapAround(spread(i, 0.77) * 26, at.z, 26));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The wild bees that come home to the mother tree. */
export function createWildBees(): Weather {
  const count = view.wildBees;
  const mesh = new InstancedMesh(new IcosahedronGeometry(0.07, 0), new MeshBasicMaterial({ color: palette.amber }), count);
  mesh.frustumCulled = false;
  const dummy = new Object3D();
  return {
    mesh,
    update(at, seconds) {
      mesh.visible = Boolean(at);
      if (!at) return;
      for (let i = 0; i < count; i++) {
        const turn = seconds * (0.4 + spread(i, 0.37) * 0.5) + i;
        const reach = 1.8 + spread(i, 0.618) * 3;
        dummy.position.set(at.x + Math.sin(turn) * reach, 1 + spread(i, 0.77) * 7 + Math.sin(seconds * 2 + i) * 0.3, at.z + Math.cos(turn) * reach);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
