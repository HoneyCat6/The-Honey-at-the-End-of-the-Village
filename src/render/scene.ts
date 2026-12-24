import {
  Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, Plane, Quaternion,
  PlaneGeometry, Raycaster, RingGeometry, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, DoubleSide,
} from 'three';
import type { BufferGeometry } from 'three';
import { ballRules, hiveRules, nightMinute, plantRules, playerRules } from '../data/rules.ts';
import { beardColor, looks } from '../data/looks.ts';
import { daylight, lookColors, palette as c, view } from '../data/view.ts';
import type { NpcId } from '../data/village.ts';
import { buildingIds, npcIds, places, townsfolk } from '../data/village.ts';
import { isRipe } from '../sim/honey.ts';
import { isBlooming, needsWatering } from '../sim/plants.ts';
import type { GameState } from '../sim/state.ts';
import { hasFlag } from '../sim/state.ts';
import { isHere } from '../sim/friends.ts';
import type { Today } from '../sim/time.ts';
import { geckoAt } from '../sim/visitors.ts';
import { bearSpot, goalSpots, isGathering, npcSpot } from '../sim/world.ts';
import type { Ball } from '../sim/ball.ts';
import { createAmbient } from './ambient.ts';
import { createBees } from './bees.ts';
import { createHens } from './hens.ts';
import type { Kit } from './kit.ts';
import { createKit, discard } from './kit.ts';
import { dropMarker, goalMarker, hive, honeyMarker, plant, soil } from './models/nature.ts';
import type { Held } from './models/people.ts';
import { bear, gecko, person, rattanBall } from './models/people.ts';
import { poseBear, posePerson } from './poses.ts';
import { buildLand, buildProps, buildVillage, propsKey } from './scenery.ts';
import { createRain, createWildBees } from './weather.ts';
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
  /** 0 is standing still, 1 is full speed. */
  speed: number;
  /** Carried in the hand. */
  held: Held | undefined;
  /** Goes up by one each time the player uses something. */
  uses: number;
  ball: Ball;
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

/** Builds the world. Throws if the browser has no WebGL. */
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
  scene.add(ambient, sun, sun.target, ...buildLand());

  const model = (make: (kit: Kit) => void): Group => {
    const kit = createKit();
    make(kit);
    const made = kit.finish();
    scene.add(made);
    return made;
  };
  let player = new Group();
  let playerDrawn = '';
  const show = (figure: Group): Group => {
    scene.add(figure);
    return figure;
  };
  const people = Object.fromEntries(npcIds.map((id) => [id, show(person(looks[id], beardColor[id]))])) as Record<NpcId, Group>;
  const families = townsfolk.map(({ look, x, z, turn }) => {
    const figure = show(person(look));
    figure.position.set(x, 0, z);
    figure.rotation.y = turn;
    return figure;
  });
  const bulan = show(bear());
  const hens = createHens();
  hens.figures.forEach(show);
  const ball = model((kit) => rattanBall(kit, ballRules.size));
  const small = createAmbient();
  scene.add(...small.meshes);
  const lizard = model(gecko);
  const bees = createBees();
  const wild = createWildBees();
  const rain = createRain();
  scene.add(bees.mesh, wild.mesh, rain.mesh);

  /** Things that are rebuilt only when what they show has changed. */
  const drawn = new Map<string, { key: string; groups: Group[] }>();
  function redraw(name: string, key: string, make: () => Group[]): void {
    const old = drawn.get(name);
    if (old?.key === key) return;
    old?.groups.forEach(discard);
    const groups = make();
    scene.add(...groups);
    drawn.set(name, { key, groups });
  }

  function drawVillage({ state, held }: World): void {
    for (const id of buildingIds) redraw(id, String(state.buildings.includes(id)), () => buildVillage(state, id));
    redraw('props', propsKey(state), () => buildProps(state));
    const { look } = state.player;
    const drawing = JSON.stringify([look, held]);
    if (drawing !== playerDrawn) {
      playerDrawn = drawing;
      discard(player);
      const covered = look.hair === 'tudung' || look.hair === 'songkok';
      player = show(person({
        skin: lookColors.skin[look.skin]!, shirt: lookColors.shirt[look.shirt]!, lower: look.shirt === 1 ? c.bark : c.forestTeal,
        hair: look.hair, hairColor: look.hair === 'tudung' ? c.riceCream : covered ? '#2A2A33' : c.bark,
      }, undefined, held));
    }
    const { start, perFamily } = view.saturation;
    shared.saturation.value = Math.min(1, start + state.story.chapter * perFamily);
  }

  /** When each person last greeted the player, so they wave once for each visit. */
  const greetings = new Map<string, { since: number; ready: boolean }>();
  /** 0 to 1, for the raised arm. */
  function wave(who: string, far: number): number {
    const greeting = greetings.get(who) ?? { since: -Infinity, ready: true };
    greetings.set(who, greeting);
    if (greeting.ready && far < view.waveDistance) Object.assign(greeting, { since: elapsed, ready: false });
    if (far > view.waveDistance * 1.5) greeting.ready = true;
    const part = (elapsed - greeting.since) / view.waveSeconds;
    return part < 1 ? Math.min(1, Math.sin(part * Math.PI) * 2.5) : 0;
  }
  const turnTo = (figure: Group, wanted: number, seconds: number, pace: number): void => {
    const left = wanted - figure.rotation.y;
    figure.rotation.y += Math.atan2(Math.sin(left), Math.cos(left)) * (1 - Math.exp(-seconds * pace));
  };

  function drawPeople({ state, player: at, seconds }: World): void {
    const time = calm.matches ? 1.3 : elapsed;
    townsfolk.forEach(({ building, x, z, turn, does }, i) => {
      const figure = families[i]!;
      figure.visible = state.buildings.includes(building);
      if (!figure.visible) return;
      const far = Math.hypot(at.x - x, at.z - z);
      turnTo(figure, far < 2.5 ? Math.atan2(at.x - x, at.z - z) : turn, seconds, 6);
      // Three quick jumps, then a rest.
      const beat = (time * 2.2 + i * 1.9) % 7;
      const jump = does === 'hop' && !calm.matches && beat < 3 ? Math.sin((beat % 1) * Math.PI) : 0;
      figure.position.y = jump * 0.22;
      posePerson(figure, { time, seed: i + 10, cheer: jump, wave: does === 'wave' ? wave(`family${i}`, far) : 0 });
    });
    npcIds.forEach((id, i) => {
      const figure = people[id];
      figure.visible = isHere(state, id);
      const spot = npcSpot(state, id);
      if (!figure.visible) return;
      const far = Math.hypot(at.x - spot.x, at.z - spot.z);
      figure.position.set(spot.x, 0, spot.z);
      turnTo(figure, far < 3 ? Math.atan2(at.x - spot.x, at.z - spot.z) : isGathering(state) ? Math.PI : 0, seconds, 9);
      posePerson(figure, { time, seed: i, wave: isGathering(state) ? 0 : wave(id, far) });
    });
    const den = bearSpot(state);
    bulan.visible = Boolean(den);
    if (den) {
      // Walks to the next place on the trail, but does not cross the whole map.
      const [x, z] = [den.x - bulan.position.x, den.z - bulan.position.z];
      const far = Math.hypot(x, z);
      const step = Math.min(far, seconds * 3);
      const walks = far > 0.01 && far < 8 && !calm.matches;
      if (walks) bulan.position.set(bulan.position.x + (x / far) * step, 0, bulan.position.z + (z / far) * step);
      else bulan.position.set(den.x, 0, den.z);
      turnTo(bulan, walks ? Math.atan2(x, z) : Math.atan2(at.x - den.x, at.z - den.z), seconds, 7);
      poseBear(bulan, time, walks ? 1 : 0);
    }
    const bothered = geckoAt(state);
    lizard.visible = Boolean(bothered);
    if (bothered) lizard.position.set(bothered.x + 0.55, 0, bothered.z + 0.35);
  }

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
      plants.at(item.x, 0, item.z, () => hive(plants, item.strength, item.roomy, item.guardDays > 0));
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
  function light(minute: number, at: Point, lampsOut: boolean, raining: boolean): number {
    const next = Math.max(1, daylight.findIndex((key) => key.minute >= minute));
    const [a, b] = [daylight[next - 1]!, daylight[next]!];
    const part = Math.min(1, Math.max(0, (minute - a.minute) / (b.minute - a.minute)));
    const blend = (from: number, to: number) => from + (to - from) * part;
    sky.set(a.sky).lerp(mixed.sky.set(b.sky), part);
    if (raining) sky.lerp(mixed.sky.set('#7F939B'), 0.6);
    scene.fog!.color.copy(sky);
    sun.color.set(a.sun).lerp(mixed.sun.set(b.sun), part);
    sun.intensity = blend(a.sunPower, b.sunPower) * (raining ? 0.6 : 1);
    ambient.intensity = blend(a.skyPower, b.skyPower);
    // The light follows the player in whole steps, so shadow edges do not shimmer.
    sun.target.position.set(Math.round(at.x), 0, Math.round(at.z));
    sun.position.copy(sun.target.position).add(new Vector3(-9, 18, 9));
    const lamps = lampsOut ? 0 : blend(a.lamps, b.lamps);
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
  let speed = 0;
  let usesSeen = 0;
  let usedAt = -Infinity;
  /** Where the butterflies go: bushes near the house, and everything in bloom. */
  const bushes = [{ x: -5, z: -7.6 }, { x: 6.6, z: -8.4 }, { x: 11, z: 10.6 }];
  const lastBall = new Vector3();
  const roll = new Quaternion();

  function drawPlayer(world: World, day: number): void {
    const { player: at, facing, seconds } = world;
    speed += (world.speed - speed) * (1 - Math.exp(-seconds * 18));
    const before = Math.floor(steps / Math.PI);
    if (world.speed > 0) steps += Math.PI * view.stepsPerTile * playerRules.speed * world.speed * seconds;
    if (Math.floor(steps / Math.PI) > before && world.speed > 0.5 && !world.today.raining && !calm.matches) {
      small.puff({ x: at.x - facing.x * 0.15, z: at.z - facing.z * 0.15 });
    }
    if (world.uses !== usesSeen) {
      usesSeen = world.uses;
      usedAt = elapsed;
    }
    const part = (elapsed - usedAt) / view.useSeconds;
    player.position.set(at.x, 0, at.z);
    turnTo(player, Math.atan2(facing.x, facing.z), seconds, 16);
    posePerson(player, { time: elapsed, seed: 0, stride: steps, speed, use: part < 1 ? Math.sin(part * Math.PI) : 0, holding: Boolean(world.held) });

    const { x, y, z } = world.ball;
    ball.position.set(x, y + ballRules.size, z);
    const [dx, dz] = [x - lastBall.x, z - lastBall.z];
    const moved = Math.hypot(dx, dz);
    if (moved > 0 && moved < 1) ball.quaternion.premultiply(roll.setFromAxisAngle(new Vector3(dz / moved, 0, -dx / moved), moved / ballRules.size));
    lastBall.set(x, y, z);

    const flowers = world.state.plants.filter(isBlooming);
    small.update({ player: at, time: calm.matches ? 1.3 : elapsed, seconds, day, raining: world.today.raining, flowers: [...bushes, ...flowers] });
    const night = world.state.clock.minute >= nightMinute;
    hens.update(world.state, [at, ...(Math.hypot(world.ball.vx, world.ball.vz) > 1 ? [world.ball] : [])], night, calm.matches ? 1.3 : elapsed, seconds);
  }

  return {
    resize,
    render(world) {
      elapsed += world.seconds;
      watchSpeed(world.seconds);
      drawGarden(world);
      drawVillage(world);
      drawPeople(world);
      const goalsNow = goalSpots(world.state);
      redraw('goals', JSON.stringify(goalsNow), () => {
        const kit = createKit();
        for (const { x, z } of goalsNow) kit.at(x, 2.35, z, () => goalMarker(kit));
        return [kit.finish({ shadow: false })];
      });
      const lampsOut = isGathering(world.state);
      const night = world.state.clock.minute >= nightMinute;
      const lamps = light(lampsOut ? view.finaleMinute : world.state.clock.minute, world.player, lampsOut, world.today.raining);
      rain.update(world.today.raining ? world.player : undefined, elapsed);
      wild.update(hasFlag(world.state, 'finale') ? places.motherTree : undefined, elapsed);

      shared.time.value = calm.matches ? 0 : elapsed;
      shared.wind.value = calm.matches ? 0 : world.today.raining ? view.wind.rain : view.wind.dry;
      shared.clouds.value = world.today.raining ? 0 : view.cloudShade * (1 - lamps);
      drawPlayer(world, 1 - lamps);
      const float = calm.matches ? 0 : Math.sin(elapsed * 2.5) * 0.07;
      markers.position.y = float;
      drawn.get('goals')!.groups[0]!.position.y = float * 2;
      bees.update(world.state, world.today, calm.matches ? 1.3 : elapsed, night ? 0 : Math.max(0, 1 - lamps * 1.4) * (world.today.raining ? 0.4 : 1));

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
