import type { BufferGeometry, Material } from 'three';
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RingGeometry,
  Scene,
  SphereGeometry,
  Vector2,
  WebGLRenderer,
} from 'three';
import type { PlantKind } from '../data/rules.ts';
import { hiveRules, plantRules } from '../data/rules.ts';
import { palette, view } from '../data/view.ts';
import type { Box } from '../data/yard.ts';
import { yard } from '../data/yard.ts';
import { isRipe } from '../sim/honey.ts';
import { isBlooming, needsWatering } from '../sim/plants.ts';
import type { GameState } from '../sim/state.ts';
import type { Today } from '../sim/time.ts';
import { hidesPlayer } from './occlusion.ts';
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
  /** The tile something would be placed on. */
  ghost: (Point & { allowed: boolean }) | undefined;
  /** Centre of the foraging circle, when it is shown. */
  range: Point | undefined;
}

export interface SceneView {
  resize(): void;
  render(world: World): void;
  /** The spot on the ground under a point on the screen. */
  groundAt(clientX: number, clientY: number): Point | undefined;
}

const paint = (color: string) => new MeshLambertMaterial({ color });
const paints = {
  bark: paint(palette.bark),
  leaf: paint(palette.leaf),
  cream: paint(palette.riceCream),
  amber: paint(palette.amber),
  hibiscus: paint(palette.hibiscus),
  pale: paint(palette.pale),
  water: paint(palette.water),
  wet: paint(palette.wetSoil),
  dry: paint(palette.drySoil),
};

const shapes = {
  tile: new BoxGeometry(0.92, 0.06, 0.92),
  stem: new CylinderGeometry(0.05, 0.07, 1, 6),
  bud: new SphereGeometry(0.1, 6, 5),
  marker: new OctahedronGeometry(0.16),
  hive: new BoxGeometry(0.7, 1, 0.6),
  stand: new BoxGeometry(0.8, 0.3, 0.7),
};

/** Each plant has its own shape as well as colour, so colour is never the only clue. */
const flowers: Record<PlantKind, { shape: BufferGeometry; paint: Material }> = {
  airMata: { shape: new SphereGeometry(0.28, 8, 6), paint: paints.hibiscus },
  belimbing: { shape: new ConeGeometry(0.3, 0.6, 6), paint: paint('#B7D968') },
  rambutan: { shape: new BoxGeometry(0.45, 0.45, 0.45), paint: paint('#C8322B') },
  gelam: { shape: new CylinderGeometry(0.22, 0.22, 0.6, 8), paint: paints.cream },
  senduduk: { shape: new OctahedronGeometry(0.34), paint: paint('#8E5BB5') },
};

function mesh(shape: BufferGeometry, material: Material, x: number, y: number, z: number): Mesh {
  const made = new Mesh(shape, material);
  made.position.set(x, y, z);
  return made;
}

const block = (box: Box, height: number, material: Material): Mesh =>
  mesh(new BoxGeometry(box.width, height, box.depth), material, box.x, height / 2, box.z);

/** Builds the yard from plain shapes. Throws if the browser has no WebGL. */
export function createSceneView(canvas: HTMLCanvasElement): SceneView {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  const scene = new Scene();
  scene.background = new Color(palette.riceCream);
  scene.add(new HemisphereLight(palette.riceCream, palette.bark, 2));
  const sun = new DirectionalLight(palette.riceCream, 2);
  sun.position.set(6, 12, 8);
  scene.add(sun);

  const outside = new Mesh(new PlaneGeometry(view.groundSize, view.groundSize), paint('#174A47'));
  outside.rotation.x = -Math.PI / 2;
  outside.position.y = -0.02;
  const ground = new Mesh(new PlaneGeometry(yard.halfSize * 2, yard.halfSize * 2), paint(palette.forestTeal));
  ground.rotation.x = -Math.PI / 2;
  scene.add(outside, ground);

  const { house, collectionBox, door } = yard;
  const front = house.z + house.depth / 2;
  scene.add(
    block(house, 3, paints.pale),
    block({ ...house, width: house.width + 0.6, depth: house.depth + 0.6 }, 0.3, paints.bark).translateY(3),
    mesh(new BoxGeometry(1.2, 2, 0.1), paints.bark, door.x, 1, front + 0.05),
    mesh(new BoxGeometry(1.4, 0.04, 0.8), paints.amber, door.x, 0.02, front + 0.5),
    block(collectionBox, 0.9, paints.hibiscus),
    mesh(new BoxGeometry(0.6, 0.08, 0.1), paints.cream, collectionBox.x, 0.7, collectionBox.z + collectionBox.depth / 2),
  );

  const crownShape = new SphereGeometry(view.crownRadius, 10, 8);
  const trees = yard.trees.map((tree) => {
    // Their own materials, because each tree fades alone.
    const leaves = new MeshLambertMaterial({ color: palette.leaf, transparent: true });
    const wood = new MeshLambertMaterial({ color: palette.bark, transparent: true });
    const trunk = block({ ...tree, width: yard.trunkSize * 0.6, depth: yard.trunkSize * 0.6 }, 2, wood);
    scene.add(trunk, mesh(crownShape, leaves, tree.x, view.crownHeight, tree.z));
    return { ...tree, materials: [leaves, wood] };
  });

  const player = new Group();
  player.add(
    mesh(new CylinderGeometry(0.28, 0.34, 1, 10), paints.hibiscus, 0, 0.5, 0),
    mesh(new SphereGeometry(0.26, 10, 8), paints.cream, 0, 1.2, 0),
    mesh(new BoxGeometry(0.14, 0.14, 0.3), paints.bark, 0, 1.2, 0.25), // shows which way they face
  );
  scene.add(player);

  const garden = new Group();
  scene.add(garden);
  let gardenDrawn = '';

  const range = new Group();
  const flat = (shape: BufferGeometry, color: string, opacity: number, y: number) => {
    const made = new Mesh(shape, new MeshBasicMaterial({ color, opacity, transparent: true, side: DoubleSide, depthWrite: false }));
    made.rotation.x = -Math.PI / 2;
    made.position.y = y;
    return made;
  };
  range.add(
    flat(new RingGeometry(hiveRules.range - 0.08, hiveRules.range + 0.08, 64), palette.amber, 1, 0.09),
    flat(new RingGeometry(0, hiveRules.range, 64), palette.amber, 0.18, 0.08),
  );
  const ghost = flat(new PlaneGeometry(1, 1), palette.riceCream, 0.75, 0.1);
  // A cross marks a tile that cannot be used.
  const cross = new Group();
  for (const turn of [1, -1]) {
    const bar = flat(new PlaneGeometry(1.2, 0.16), palette.hibiscus, 1, 0.12);
    bar.rotation.z = (turn * Math.PI) / 4;
    cross.add(bar);
  }
  scene.add(range, ghost, cross);

  const camera = new PerspectiveCamera();
  camera.near = view.camera.near;
  camera.far = view.camera.far;

  function drawGarden({ state, today }: World): void {
    const looks = JSON.stringify([today, state.plants, state.hives]);
    if (looks === gardenDrawn) return;
    gardenDrawn = looks;
    garden.clear();
    for (const plant of state.plants) {
      const { x, z, kind } = plant;
      const grown = Math.min(1, (plant.age + 1) / (plantRules[kind].daysToBloom + 1));
      const height = 0.25 + 0.55 * grown;
      const thirsty = needsWatering(plant, today);
      const stem = mesh(shapes.stem, paints.leaf, x, height / 2, z);
      stem.scale.y = height;
      garden.add(mesh(shapes.tile, thirsty || !plant.watered ? paints.dry : paints.wet, x, 0.03, z), stem);
      const { shape, paint: petals } = flowers[kind];
      garden.add(isBlooming(plant)
        ? mesh(shape, petals, x, height + 0.2, z)
        : mesh(shapes.bud, paints.leaf, x, height, z));
      if (thirsty) garden.add(mesh(shapes.marker, paints.water, x, height + 0.85, z));
    }
    for (const hive of state.hives) {
      const height = 0.5 + 0.12 * hive.strength;
      const body = mesh(shapes.hive, paints.bark, hive.x, 0.3 + height / 2, hive.z);
      body.scale.y = height;
      garden.add(mesh(shapes.stand, paints.pale, hive.x, 0.15, hive.z), body);
      if (isRipe(hive)) garden.add(mesh(shapes.marker, paints.amber, hive.x, height + 0.75, hive.z));
    }
  }

  const raycaster = new Raycaster();

  return {
    resize() {
      const size = computeViewport(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio);
      renderer.setPixelRatio(size.pixelRatio);
      renderer.setSize(size.width, size.height, false);
      camera.aspect = size.aspect;
      camera.fov = size.fov;
      camera.updateProjectionMatrix();
    },
    render(world) {
      drawGarden(world);
      player.position.set(world.player.x, 0, world.player.z);
      player.rotation.y = Math.atan2(world.facing.x, world.facing.z);
      const [x, y, z] = view.camera.offset;
      camera.position.set(world.player.x + x, y, world.player.z + z);
      camera.lookAt(world.player.x, 0, world.player.z);
      for (const tree of trees) {
        const opacity = hidesPlayer(camera.position, world.player, tree) ? view.fadedOpacity : 1;
        for (const material of tree.materials) material.opacity = opacity;
      }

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
      const hit = raycaster.intersectObject(ground)[0];
      return hit && { x: hit.point.x, z: hit.point.z };
    },
  };
}
