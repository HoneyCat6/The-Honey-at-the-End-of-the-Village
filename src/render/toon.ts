import type { WebGLProgramParametersWithUniforms } from 'three';
import { BackSide, DataTexture, MeshBasicMaterial, MeshToonMaterial, NearestFilter, RedFormat, Vector3 } from 'three';
import { places } from '../data/village.ts';
import { palette, view } from '../data/view.ts';

/** Values every toon material shares, so one change reaches the whole scene. */
export const shared = {
  /** 0 is grey, 1 is full colour. It rises as families return (PRD 8). */
  saturation: { value: 1 },
  /** The player's chest, for the see-through hole in things that stand in front. */
  player: { value: new Vector3() },
  /** Seconds, for wind, water and clouds. Stands still with reduced motion. */
  time: { value: 0 },
  /** 0 is calm air. */
  wind: { value: 1 },
  /** How dark the shadows of clouds are, 0 to 1. */
  clouds: { value: 0 },
};

/** Three light bands (PRD 8). */
const bands = new DataTexture(new Uint8Array(view.lightBands), view.lightBands.length, 1, RedFormat);
bands.minFilter = bands.magFilter = NearestFilter;
bands.needsUpdate = true;

/** Leans plants with the wind, and pushes low ones aside where the player walks. */
const bend = `
  if (sway > 0.0) {
    vec3 root = (modelMatrix * vec4(transformed, 1.0)).xyz;
    float gust = sin(uTime * 1.3 + root.x * 0.35 + root.z * 0.22) + 0.5 * sin(uTime * 2.9 + root.x * 0.8 - root.z * 0.6);
    transformed.xz += vec2(1.0, 0.4) * (gust + 0.4) * sway * uWind;
    vec2 away = root.xz - uPlayer.xz;
    float soft = step(0.04 * root.y, sway) * (1.0 - smoothstep(0.15, 0.8, length(away)));
    transformed.xz += away / max(length(away), 0.05) * soft * 0.3 * clamp(root.y * 1.5, 0.0, 1.0);
  }`;

const cloudShade = `
  vec2 cloudSpot = vWorldSpot.xz * 0.11 - vec2(uTime * 0.09, uTime * 0.03);
  float cloud = sin(cloudSpot.x + 1.7 * sin(cloudSpot.y * 0.8)) * sin(cloudSpot.y * 1.2 + 1.3 * sin(cloudSpot.x * 0.6));
  diffuseColor.rgb *= 1.0 - uClouds * smoothstep(0.32, 0.42, cloud);`;

/** Drawn on the water: long light streaks that drift along, and foam at the river's banks. */
const water = (flowing: boolean): string => `
  vec2 at = vWorldSpot.xz;
  float drift = uTime * ${flowing ? '1.1' : '0.12'};
  float streak = sin(at.x * 0.55 - drift + 2.0 * sin(at.y * 1.1)) * sin(at.y * 3.1 + 0.7 * sin(at.x * 0.4 - drift * 0.7));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.32 * step(0.8, streak));
  diffuseColor.rgb *= 1.0 - 0.12 * step(streak, -0.55);
  ${flowing ? `float bank = ${(places.river.depth / 2).toFixed(2)} - abs(at.y - ${places.river.z.toFixed(2)});
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.6 * step(bank, 0.13 + 0.07 * sin(at.x * 1.7 - drift * 1.5) + 0.04 * sin(at.x * 4.1 + drift)));` : ''}`;

interface Extras {
  seeThrough?: boolean;
  /** Extra colour steps, before the grey of the first chapters is mixed in. */
  color?: string;
}

function patch(shader: WebGLProgramParametersWithUniforms, { seeThrough = false, color = '' }: Extras): void {
  Object.assign(shader.uniforms, {
    uSaturation: shared.saturation, uPlayer: shared.player, uTime: shared.time, uWind: shared.wind, uClouds: shared.clouds,
  });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float sway;\nuniform float uTime;\nuniform float uWind;\nuniform vec3 uPlayer;\nvarying vec3 vWorldSpot;')
    .replace('#include <project_vertex>', `${bend}\n#include <project_vertex>\nvWorldSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
  // Pixels between the camera and the player are dropped, with a dotted edge (F1).
  const hole = seeThrough ? `
    vec3 sight = uPlayer - cameraPosition;
    float reach = length(sight);
    sight /= reach;
    float along = dot(vWorldSpot - cameraPosition, sight);
    if (along < reach - 0.9) {
      float off = length(vWorldSpot - cameraPosition - sight * along) * reach / max(along, 0.1);
      float dots = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
      if (smoothstep(1.0, 2.1, off) <= dots) discard;
    }` : '';
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWorldSpot;\nuniform vec3 uPlayer;\nuniform float uSaturation;\nuniform float uTime;\nuniform float uClouds;')
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${hole}`)
    .replace('#include <color_fragment>', `#include <color_fragment>${color}
    diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, uSaturation);`);
}

function toon(name: string, extras: Extras): MeshToonMaterial {
  const material = new MeshToonMaterial({ vertexColors: true, gradientMap: bands });
  const all = { ...extras, color: (extras.color ?? '') + cloudShade };
  material.onBeforeCompile = (shader) => patch(shader, all);
  material.customProgramCacheKey = () => `toon-${name}`;
  return material;
}

/** The dark line is a slightly larger copy of the model, seen from inside. */
function outline(seeThrough: boolean): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ color: palette.bark, side: BackSide });
  material.onBeforeCompile = (shader) => patch(shader, { seeThrough });
  material.customProgramCacheKey = () => `outline-${seeThrough}`;
  return material;
}

export const toonMaterials = {
  solid: toon('plain', {}),
  outline: outline(false),
  /** For trees and buildings, which can hide the player. */
  tallSolid: toon('tall', { seeThrough: true }),
  tallOutline: outline(true),
  river: toon('river', { color: water(true) }),
  swamp: toon('swamp', { color: water(false) }),
  /** Lamps and windows. The scene brightens it at night. */
  glow: new MeshBasicMaterial({ vertexColors: true }),
};
