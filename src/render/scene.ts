import {
  Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, Plane,
  PlaneGeometry, Raycaster, RingGeometry, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, DoubleSide,
} from 'three';
import type { BufferGeometry } from 'three';
import { hiveRules, plantRules } from '../data/rules.ts';
import { daylight, palette as c, view } from '../data/view.ts';
import { yard } from '../data/yard.ts';
import { isRipe } from '../sim/honey.ts';
import { isBlooming, needsWatering } from '../sim/plants.ts';
import type { GameState } from '../sim/state.ts';
import type { Today } from '../sim/time.ts';
import { createBees } from './bees.ts';
import { createKit, discard } from './kit.ts';
import { collectionBox, doorMat, fence, kampungHouse } from './models/buildings.ts';
import { bananaPlant, bush, coconutPalm, dropMarker, grassTuft, hive, honeyMarker, plant, shadeTree, soil } from './models/nature.ts';
import { person } from './models/people.ts';
import { shared, toonMaterials } from './toon.ts';
import { computeViewport } from './viewport.ts';

interface Point {
  x: number;
  z: number;
}

/** Everything the scene draws. It only reads this. */
export interface World {
  state: GameState;
  today: Today;
  player: Point;
  facing: Point;
  walking: boolean;
  /** The tile something would be placed on. */
  ghost: (Point & { allowed: boolean }) | undefined;
  /** Centre of the foraging circle, when it is shown. */
  range: Point | undefined;
  /** Seconds since the last frame. */
  seconds: number;
}

export interface SceneView {
  resize(): void;
  render(world: World): void;
  /** The spot on the ground under a point on the screen. */
  groundAt(clientX: number, clientY: number): Point | undefined;
  stats(): { calls: number; triangles: number; bees: number; pixelRatio: number };
}

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Everything in the yard that never changes during a game. */
function scenery(): Group[] {
  const flat = createKit();
  flat.box(c.grass, [240, 0.1, 240], [0, -0.05, 0], { line: false });
  flat.box(c.grassDark, [yard.halfSize * 2 + 1, 0.02, yard.halfSize * 2 + 1], [0, 0, 0], { line: false });
  flat.box(c.path, [2, 0.03, 4.4], [0, 0.01, -5.6], { line: false });
  flat.box(c.path, [6, 0.03, 1.2], [2.6, 0.012, -6], { line: false });

  const tall = createKit();
  tall.at(yard.house.x, 0, yard.house.z, () => kampungHouse(tall));
  yard.trees.forEach(({ x, z }, i) => tall.at(x, 0, z, () => (i % 3 === 1 ? coconutPalm(tall, i % 2 ? 1 : -1) : shadeTree(tall, i % 3)), i * 1.3));

  const low = createKit();
  low.at(yard.collectionBox.x, 0, yard.collectionBox.z, () => collectionBox(low));
  low.at(yard.door.x, 0, yard.door.z, () => doorMat(low));
  const edge = yard.halfSize + 0.3;
  low.at(-edge, 0, edge, () => fence(low, edge * 2));
  low.at(-edge, 0, edge, () => fence(low, edge * 2), Math.PI / 2);
  low.at(edge, 0, edge, () => fence(low, edge * 2), Math.PI / 2);
  for (const [x, z, flower] of [[-5, -7.6, c.hibiscus], [-6.2, -7.8, c.amber], [6.6, -8.4, c.hibiscus], [-11, -9, c.violet], [11, 10.6, c.amber], [-11.2, 11, c.hibiscus]] as const) {
    low.at(x, 0, z, () => bush(low, flower));
  }
  for (let i = 0; i < 70; i++) {
    const [x, z] = [((i * 7.31) % 23) - 11.5, ((i * 4.77) % 23) - 11.5];
    low.at(x, 0, z, () => grassTuft(low), i);
  }
  // A ring of trees outside the fence closes the view.
  for (let i = 0; i < 34; i++) {
    const turn = (i / 34) * Math.PI * 2;
    const reach = 18 + (i % 4) * 1.8;
    const [x, z] = [Math.sin(turn) * reach, Math.cos(turn) * reach];
    tall.at(x, 0, z, () => (i % 5 === 0 ? coconutPalm(tall, 1) : i % 5 === 3 ? bananaPlant(tall) : shadeTree(tall, i % 3)), i, 1 + (i % 3) * 0.15);
  }
  return [flat.finish(), tall.finish({ tall: true }), low.finish()];
}

/** Builds the yard. Throws if the browser has no WebGL. */
export function createSceneView(canvas: HTMLCanvasElement): SceneView {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const sky = new Color();
  scene.background = sky;
  scene.fog = new Fog(sky, 26, 60);
  const ambient = new HemisphereLight('#FFFFFF', c.grassDark, 1.6);
  const sun = new DirectionalLight('#FFFFFF', 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(view.shadowSize, view.shadowSize);
  sun.shadow.normalBias = 0.05;
  const reach = view.shadowReach;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 60 });
  scene.add(ambient, sun, sun.target, ...scenery());

  const playerKit = createKit();
  person(playerKit, { shirt: c.amber, lower: c.forestTeal, hair: 'short', hairColor: c.bark });
  const player = playerKit.finish();
  const bees = createBees();
  scene.add(player, bees.mesh);

  let garden = new Group();
  let markers = new Group();
  let gardenDrawn = '';

  function drawGarden({ state, today }: World): void {
    const looks = JSON.stringify([today, state.plants, state.hives]);
    if (looks === gardenDrawn) return;
    gardenDrawn = looks;
    discard(garden);
    discard(markers);
    const plants = createKit();
    const signs = createKit();
    for (const item of state.plants) {
      const { x, z, kind, age, watered } = item;
      const grown = Math.min(1, (age + 1) / (plantRules[kind].daysToBloom + 1));
      const thirsty = needsWatering(item, today);
      plants.at(x, 0, z, () => {
        soil(plants, watered || !today.needsWater);
        plant(plants, kind, grown, isBlooming(item), thirsty);
      });
      if (thirsty) signs.at(x, 1.75, z, () => dropMarker(signs));
    }
    for (const item of state.hives) {
      plants.at(item.x, 0, item.z, () => hive(plants, item.strength, false));
      if (isRipe(item)) signs.at(item.x, 1.95, item.z, () => honeyMarker(signs));
    }
    garden = plants.finish();
    markers = signs.finish({ shadow: false });
    scene.add(garden, markers);
  }

  const flat = (shape: BufferGeometry, color: string, opacity: number, y: number) => {
    const made = new Mesh(shape, new MeshBasicMaterial({ color, opacity, transparent: true, side: DoubleSide, depthWrite: false }));
    made.rotation.x = -Math.PI / 2;
    made.position.y = y;
    return made;
  };
  const range = new Group();
  range.add(
    flat(new RingGeometry(hiveRules.range - 0.07, hiveRules.range + 0.07, 72), c.amber, 1, 0.12),
    flat(new RingGeometry(0, hiveRules.range, 72), c.amber, 0.2, 0.11),
  );
  const ghost = flat(new PlaneGeometry(1, 1), c.riceCream, 0.75, 0.13);
  // A cross marks a tile that cannot be used, so the colour is not the only sign.
  const cross = new Group();
  for (const turn of [1, -1]) {
    const bar = flat(new PlaneGeometry(1.2, 0.18), c.hibiscus, 1, 0.15);
    bar.rotation.z = (turn * Math.PI) / 4;
    cross.add(bar);
  }
  scene.add(range, ghost, cross);

  const camera = new PerspectiveCamera();
  camera.near = view.camera.near;
  camera.far = view.camera.far;

  const mixed = { sun: new Color(), sky: new Color() };
  function light(minute: number, at: Point): number {
    const next = Math.max(1, daylight.findIndex((key) => key.minute >= minute));
    const [a, b] = [daylight[next - 1]!, daylight[next]!];
    const part = Math.min(1, Math.max(0, (minute - a.minute) / (b.minute - a.minute)));
    const blend = (from: number, to: number) => from + (to - from) * part;
    sky.set(a.sky).lerp(mixed.sky.set(b.sky), part);
    scene.fog!.color.copy(sky);
    sun.color.set(a.sun).lerp(mixed.sun.set(b.sun), part);
    sun.intensity = blend(a.sunPower, b.sunPower);
    ambient.intensity = blend(a.skyPower, b.skyPower);
    // The light follows the player in whole steps, so shadow edges do not shimmer.
    sun.target.position.set(Math.round(at.x), 0, Math.round(at.z));
    sun.position.copy(sun.target.position).add(new Vector3(-9, 18, 9));
    const lamps = blend(a.lamps, b.lamps);
    toonMaterials.glow.color.setScalar(0.45 + 0.75 * lamps);
    return lamps;
  }

  let ratio = view.maxPixelRatio as number;
  let frames = 0;
  let measured = 0;
  /** Lowers the sharpness a step when the last seconds were slow (PRD 9.4). */
  function watchSpeed(seconds: number): void {
    if (seconds > 0.5) return; // the tab was away
    frames += 1;
    measured += seconds;
    if (measured < 3) return;
    if (frames / measured < view.slowFps && ratio > view.minPixelRatio) {
      ratio = Math.max(view.minPixelRatio, Math.min(ratio, window.devicePixelRatio) * 0.8);
      resize();
    }
    frames = measured = 0;
  }

  function resize(): void {
    const size = computeViewport(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio);
    renderer.setPixelRatio(Math.min(size.pixelRatio, ratio));
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.aspect;
    camera.fov = size.fov;
    camera.updateProjectionMatrix();
  }

  const raycaster = new Raycaster();
  const ground = new Plane(new Vector3(0, 1, 0), 0);
  let elapsed = 0;
  let steps = 0;

  return {
    resize,
    render(world) {
      elapsed += world.seconds;
      watchSpeed(world.seconds);
      drawGarden(world);
      const lamps = light(world.state.clock.minute, world.player);

      if (world.walking) steps += world.seconds * 11;
      const hop = world.walking && !calm.matches ? Math.abs(Math.sin(steps)) * 0.09 : 0;
      player.position.set(world.player.x, hop, world.player.z);
      player.rotation.set(0, Math.atan2(world.facing.x, world.facing.z), hop * Math.sin(steps) * 0.6);
      markers.position.y = calm.matches ? 0 : Math.sin(elapsed * 2.5) * 0.07;
      bees.update(world.state, world.today, calm.matches ? 1.3 : elapsed, Math.max(0, 1 - lamps * 1.4) * (world.today.season === 'tengkujuh' ? 0.4 : 1));

      const [x, y, z] = view.camera.offset;
      camera.position.set(world.player.x + x, y, world.player.z + z);
      camera.lookAt(world.player.x, 0, world.player.z);
      shared.player.value.set(world.player.x, view.playerHeight / 2, world.player.z);

      range.visible = Boolean(world.range);
      if (world.range) range.position.set(world.range.x, 0, world.range.z);
      ghost.visible = Boolean(world.ghost);
      cross.visible = Boolean(world.ghost && !world.ghost.allowed);
      if (world.ghost) {
        ghost.position.x = cross.position.x = world.ghost.x;
        ghost.position.z = cross.position.z = world.ghost.z;
      }
      renderer.render(scene, camera);
    },
    groundAt(clientX, clientY) {
      const area = canvas.getBoundingClientRect();
      const point = new Vector2(((clientX - area.left) / area.width) * 2 - 1, 1 - ((clientY - area.top) / area.height) * 2);
      raycaster.setFromCamera(point, camera);
      const hit = raycaster.ray.intersectPlane(ground, new Vector3());
      return hit ? { x: hit.x, z: hit.z } : undefined;
    },
    stats: () => ({
      calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, bees: bees.mesh.count, pixelRatio: renderer.getPixelRatio(),
    }),
  };
}
