import type { BufferGeometry } from 'three';
import {
  BoxGeometry, BufferAttribute, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Matrix4, Mesh,
  Quaternion, Euler, TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { view } from '../data/view.ts';
import { toonMaterials } from './toon.ts';

type Vec = readonly [number, number, number];

interface Style {
  /** Turn, in radians, around x, y and z. */
  turn?: Vec;
  stretch?: Vec;
  /** Shines at night, and has no outline. */
  glow?: boolean;
  /** Small details look cleaner without a line. */
  line?: boolean;
}

/** Collects simple coloured shapes and joins them into one model. */
export interface Kit {
  box(color: string, size: Vec, at: Vec, style?: Style): void;
  /** `top` and `bottom` are radii. */
  tube(color: string, top: number, bottom: number, height: number, at: Vec, style?: Style & { sides?: number }): void;
  cone(color: string, radius: number, height: number, at: Vec, style?: Style & { sides?: number }): void;
  ball(color: string, radius: number, at: Vec, style?: Style & { detail?: number }): void;
  ring(color: string, radius: number, thickness: number, at: Vec, style?: Style): void;
  /** Draws everything inside `make` moved, turned around y and scaled. */
  at(x: number, y: number, z: number, make: () => void, turn?: number, scale?: number): void;
  /** Joins the shapes into meshes: solid, outline and glow. */
  finish(options?: { tall?: boolean; shadow?: boolean }): Group;
}

/** Average direction at each corner, so the outline has no gaps where faces meet. */
function shell(geometry: BufferGeometry, thickness: number): BufferGeometry {
  const made = geometry.clone();
  const position = made.getAttribute('position');
  const normal = made.getAttribute('normal');
  const corners = new Map<string, Vector3>();
  const key = (i: number) => [position.getX(i), position.getY(i), position.getZ(i)].map((n) => Math.round(n * 1000)).join();
  for (let i = 0; i < position.count; i++) {
    const sum = corners.get(key(i)) ?? new Vector3();
    corners.set(key(i), sum.add(new Vector3().fromBufferAttribute(normal, i)));
  }
  const moved = [];
  for (let i = 0; i < position.count; i++) {
    const out = corners.get(key(i))!.clone().normalize().multiplyScalar(thickness);
    moved.push(out.add(new Vector3().fromBufferAttribute(position, i)));
  }
  moved.forEach((point, i) => position.setXYZ(i, point.x, point.y, point.z));
  made.deleteAttribute('color');
  return made;
}

export function createKit(): Kit {
  const parts: { solid: BufferGeometry[]; outline: BufferGeometry[]; glow: BufferGeometry[] } = { solid: [], outline: [], glow: [] };
  const matrices = [new Matrix4()];

  function add(shape: BufferGeometry, color: string, at: Vec, { turn = [0, 0, 0], stretch = [1, 1, 1], glow = false, line = true }: Style = {}): void {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry.deleteAttribute('uv');
    const place = new Matrix4().compose(
      new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...stretch),
    );
    geometry.applyMatrix4(place.premultiply(matrices.at(-1)!));
    geometry.computeVertexNormals(); // flat faces, for the low-poly look
    const paint = new Color(color);
    const colors = new Float32Array(geometry.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) paint.toArray(colors, i);
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    (glow ? parts.glow : parts.solid).push(geometry);
    if (line && !glow) parts.outline.push(shell(geometry, view.outline));
  }

  return {
    box: (color, size, at, style) => add(new BoxGeometry(...size), color, at, style),
    tube: (color, top, bottom, height, at, style) => add(new CylinderGeometry(top, bottom, height, style?.sides ?? 8), color, at, style),
    cone: (color, radius, height, at, style) => add(new ConeGeometry(radius, height, style?.sides ?? 7), color, at, style),
    ball: (color, radius, at, style) => add(new IcosahedronGeometry(radius, style?.detail ?? 1), color, at, style),
    ring: (color, radius, thickness, at, style) => add(new TorusGeometry(radius, thickness, 5, 14), color, at, style),
    at(x, y, z, make, turn = 0, scale = 1) {
      const local = new Matrix4().compose(
        new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, turn, 0)), new Vector3(scale, scale, scale),
      );
      matrices.push(matrices.at(-1)!.clone().multiply(local));
      make();
      matrices.pop();
    },
    finish({ tall = false, shadow = true } = {}) {
      const group = new Group();
      const join = (list: BufferGeometry[], material: Mesh['material'], casts: boolean) => {
        if (list.length === 0) return;
        const mesh = new Mesh(mergeGeometries(list), material);
        mesh.castShadow = casts;
        mesh.receiveShadow = casts;
        group.add(mesh);
        for (const part of list) part.dispose();
      };
      join(parts.solid, tall ? toonMaterials.tallSolid : toonMaterials.solid, shadow);
      join(parts.outline, tall ? toonMaterials.tallOutline : toonMaterials.outline, false);
      join(parts.glow, toonMaterials.glow, false);
      return group;
    },
  };
}

/** Frees the memory of a model that is about to be replaced. Materials are shared and stay. */
export function discard(group: Group): void {
  for (const child of group.children) if (child instanceof Mesh) child.geometry.dispose();
  group.clear();
  group.removeFromParent();
}
