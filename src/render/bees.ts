import { InstancedMesh, MeshBasicMaterial, Object3D, IcosahedronGeometry } from 'three';
import { plantRules } from '../data/rules.ts';
import { palette, view } from '../data/view.ts';
import { inRange, wholeStrength } from '../sim/hives.ts';
import { nectarTonight } from '../sim/plants.ts';
import type { GameState, Hive, Plant } from '../sim/state.ts';
import type { Today } from '../sim/time.ts';

interface Trip {
  from: Hive;
  to: Plant;
  start: number;
  lift: number;
  side: number;
}

export interface Bees {
  mesh: InstancedMesh;
  /** `busy` is 0 to 1: fewer bees fly in rain, and none at night. */
  update(state: GameState, today: Today, seconds: number, busy: number): void;
}

/** Spreads numbers evenly without randomness, so the same yard always looks the same. */
const spread = (i: number, step: number): number => (i * step) % 1;

/** Real foraging made visible: bees fly only between hives and the plants that feed them (PRD 8). */
export function createBees(): Bees {
  const { most, perStrength, secondsPerTrip } = view.bees;
  const mesh = new InstancedMesh(new IcosahedronGeometry(0.055, 0), new MeshBasicMaterial({ color: palette.bark }), most);
  mesh.frustumCulled = false;
  const dummy = new Object3D();
  let trips: Trip[] = [];
  let drawn = '';

  function plan(state: GameState, today: Today): void {
    trips = [];
    for (const hive of state.hives) {
      // A plant with twice the nectar gets twice the visits.
      const menu = state.plants.filter((plant) => inRange(hive, plant) && nectarTonight(plant, today) > 0)
        .flatMap((plant) => Array<Plant>(plantRules[plant.kind].nectar).fill(plant));
      if (menu.length === 0) continue;
      for (let i = 0; i < wholeStrength(hive) * perStrength; i++) {
        const n = trips.length;
        trips.push({ from: hive, to: menu[(i * 7) % menu.length]!, start: spread(n, 0.618), lift: 0.5 + spread(n, 0.37), side: spread(n, 0.77) - 0.5 });
      }
    }
    trips.length = Math.min(trips.length, most);
  }

  return {
    mesh,
    update(state, today, seconds, busy) {
      const looks = JSON.stringify([today, state.plants, state.hives.map(({ x, z, strength }) => [x, z, Math.floor(strength)])]);
      if (looks !== drawn) {
        drawn = looks;
        plan(state, today);
      }
      mesh.count = Math.round(trips.length * busy);
      for (let i = 0; i < mesh.count; i++) {
        const { from, to, start, lift, side } = trips[i]!;
        const phase = (seconds / secondsPerTrip + start) % 1;
        const way = phase < 0.5 ? phase * 2 : 2 - phase * 2; // out, then back
        const arc = Math.sin(way * Math.PI);
        const wobble = Math.sin(seconds * 9 + i) * 0.05;
        dummy.position.set(
          from.x + (to.x - from.x) * way + (to.z - from.z) * arc * side * 0.5 + wobble,
          0.75 + way * 0.25 + arc * lift + wobble,
          from.z + 0.35 * (1 - way) + (to.z - from.z) * way - (to.x - from.x) * arc * side * 0.5,
        );
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
