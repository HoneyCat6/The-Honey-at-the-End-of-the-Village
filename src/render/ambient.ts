/** Small life around the player: butterflies, fireflies, falling leaves, rain rings and dust. Each kind is one draw call. */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, RingGeometry,
} from 'three';
import { palette as c, view } from '../data/view.ts';
import { spread, wrapAround } from './weather.ts';

interface Point {
  x: number;
  z: number;
}

export interface Around {
  player: Point;
  /** Seconds since the game was opened. */
  time: number;
  seconds: number;
  /** 0 is dark, 1 is full day. */
  day: number;
  raining: boolean;
  /** Flowers that butterflies visit. */
  flowers: readonly Point[];
}

export interface Ambient {
  meshes: InstancedMesh[];
  update(now: Around): void;
  /** A little dust where a foot comes down. */
  puff(at: Point): void;
}

/** Two wings that meet on the z axis. Folding them is only a change of width. */
function wings(): BufferGeometry {
  const shape = new BufferGeometry();
  const points = [0, 0, -0.07, 0.13, 0.02, -0.12, 0.09, 0, 0.09, 0, 0, 0.05, 0, 0, -0.07, -0.13, 0.02, -0.12, -0.09, 0, 0.09, 0, 0, 0.05];
  shape.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  shape.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
  return shape;
}

export function createAmbient(): Ambient {
  const { butterflies, fireflies, leaves, rings, puffs } = view.ambient;
  const many = (shape: BufferGeometry, material: MeshBasicMaterial, count: number): InstancedMesh => {
    const mesh = new InstancedMesh(shape, material, count);
    mesh.frustumCulled = false;
    mesh.visible = false;
    return mesh;
  };
  const flutter = many(wings(), new MeshBasicMaterial({ side: DoubleSide }), butterflies);
  [c.amber, c.white, c.hibiscus, c.schoolBlue].forEach((color, kind, all) => {
    for (let i = kind; i < butterflies; i += all.length) flutter.setColorAt(i, new Color(color));
  });
  const glow = many(new IcosahedronGeometry(0.085, 0), new MeshBasicMaterial({ color: '#E9DC5A', transparent: true, opacity: 0.9, blending: AdditiveBlending, fog: false, depthWrite: false }), fireflies);
  const falling = many(new PlaneGeometry(0.16, 0.09), new MeshBasicMaterial({ color: c.leafLight, side: DoubleSide }), leaves);
  const splash = many(new RingGeometry(0.8, 1, 10).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#DCEBF0', transparent: true, opacity: 0.6, depthWrite: false }), rings);
  const dust = many(new IcosahedronGeometry(1, 0), new MeshBasicMaterial({ color: c.riceCream, transparent: true, opacity: 0.55, depthWrite: false }), puffs);

  const dummy = new Object3D();
  const put = (mesh: InstancedMesh, i: number): void => {
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };
  const clouds = Array.from({ length: puffs }, () => ({ x: 0, z: 0, age: Infinity }));
  let nextPuff = 0;

  return {
    meshes: [flutter, glow, falling, splash, dust],
    puff({ x, z }) {
      clouds[nextPuff] = { x, z, age: 0 };
      nextPuff = (nextPuff + 1) % puffs;
    },
    update({ player, time, seconds, day, raining, flowers }) {
      flutter.visible = day > 0.4 && !raining && flowers.length > 0;
      if (flutter.visible) {
        for (let i = 0; i < butterflies; i++) {
          const flower = flowers[i % flowers.length]!;
          const pace = 0.35 + spread(i, 0.37) * 0.3;
          const at = (t: number) => [
            flower.x + Math.sin(t * pace + i) * 1.3 + Math.sin(t * 1.7 + i * 2) * 0.25,
            flower.z + Math.cos(t * pace * 0.8 + i * 1.7) * 1.1 + Math.cos(t * 2.1 + i) * 0.2,
          ] as const;
          const [x, z] = at(time);
          const [nextX, nextZ] = at(time + 0.1);
          dummy.position.set(x, 0.95 + Math.sin(time * 1.3 + i) * 0.3 + Math.sin(time * 6 + i) * 0.05, z);
          dummy.rotation.set(0, Math.atan2(nextX - x, nextZ - z), 0);
          dummy.scale.set(0.2 + 0.6 * Math.abs(Math.sin(time * 9 + i * 2)), 0.8, 0.8);
          put(flutter, i);
        }
        flutter.instanceMatrix.needsUpdate = true;
      }

      glow.visible = day < 0.25 && !raining;
      if (glow.visible) {
        for (let i = 0; i < fireflies; i++) {
          const blink = Math.max(0, Math.sin(time * (0.7 + spread(i, 0.37)) + i * 2.4));
          dummy.position.set(
            wrapAround(spread(i, 0.618) * 26 + Math.sin(time * 0.4 + i) * 1.2, player.x, 26),
            0.5 + spread(i, 0.29) * 1.6 + Math.sin(time * 0.8 + i) * 0.25,
            wrapAround(spread(i, 0.77) * 26 + Math.cos(time * 0.3 + i * 2) * 1.2, player.z, 26),
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(0.05 + blink * 1.1);
          put(glow, i);
        }
        glow.instanceMatrix.needsUpdate = true;
      }

      falling.visible = day > 0.4 && !raining;
      for (let i = 0; i < leaves && falling.visible; i++) {
        const fall = (time * (0.45 + spread(i, 0.37) * 0.3) + spread(i, 0.53) * 9) % 9;
        dummy.position.set(
          wrapAround(spread(i, 0.618) * 30 + time * 0.5 + Math.sin(fall * 2 + i) * 0.5, player.x, 30),
          Math.max(0.04, 4.6 - fall),
          wrapAround(spread(i, 0.77) * 30 + Math.cos(fall * 1.6 + i) * 0.4, player.z, 30),
        );
        const landed = fall > 4.56;
        dummy.rotation.set(landed ? Math.PI / 2 : time * 1.4 + i, landed ? 0 : time * 0.9 + i, i);
        // Shrinks away on the ground, so it can start again unseen.
        dummy.scale.setScalar(landed ? Math.max(0, 1 - (fall - 4.56) / 3) : Math.min(1, fall * 2));
        put(falling, i);
      }
      falling.instanceMatrix.needsUpdate = true;

      splash.visible = raining;
      for (let i = 0; i < rings && raining; i++) {
        const life = time * 1.8 + spread(i, 0.37);
        // Every drop lands somewhere else than the last one.
        const n = i + Math.floor(life) * 7;
        dummy.position.set(wrapAround(spread(n, 0.618) * 24, player.x, 24), 0.07, wrapAround(spread(n, 0.77) * 24, player.z, 24));
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.03 + (life % 1) * 0.2 * (life % 1 > 0.7 ? 0 : 1));
        put(splash, i);
      }
      splash.instanceMatrix.needsUpdate = true;

      dust.visible = clouds.some(({ age }) => age < 1);
      clouds.forEach((cloud, i) => {
        cloud.age += seconds * 2.4;
        const size = cloud.age < 1 ? Math.sin(cloud.age * Math.PI) * 0.09 : 0;
        dummy.position.set(cloud.x, 0.06 + Math.min(1, cloud.age) * 0.16, cloud.z);
        dummy.rotation.set(0, i, 0);
        dummy.scale.setScalar(size);
        put(dust, i);
      });
      dust.instanceMatrix.needsUpdate = true;
    },
  };
}
