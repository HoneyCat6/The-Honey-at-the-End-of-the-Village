import type { WebGLProgramParametersWithUniforms } from 'three';
import { BackSide, DataTexture, MeshBasicMaterial, MeshToonMaterial, NearestFilter, RedFormat, Vector3 } from 'three';
import { palette, view } from '../data/view.ts';

/** Values every toon material shares, so one change reaches the whole scene. */
export const shared = {
  /** 0 is grey, 1 is full colour. It rises as families return (PRD 8). */
  saturation: { value: 1 },
  /** The player's chest, for the see-through hole in things that stand in front. */
  player: { value: new Vector3() },
};

/** Three light bands (PRD 8). */
const bands = new DataTexture(new Uint8Array(view.lightBands), view.lightBands.length, 1, RedFormat);
bands.minFilter = bands.magFilter = NearestFilter;
bands.needsUpdate = true;

function patch(shader: WebGLProgramParametersWithUniforms, seeThrough: boolean): void {
  shader.uniforms.uSaturation = shared.saturation;
  shader.uniforms.uPlayer = shared.player;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWorldSpot;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvWorldSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  // Pixels between the camera and the player are dropped, with a dotted edge (F1).
  const hole = seeThrough ? `
    vec3 sight = uPlayer - cameraPosition;
    float reach = length(sight);
    sight /= reach;
    float along = dot(vWorldSpot - cameraPosition, sight);
    if (along < reach - 0.9) {
      float off = length(vWorldSpot - cameraPosition - sight * along) * reach / max(along, 0.1);
      float dots = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
      if (smoothstep(0.9, 1.7, off) <= dots) discard;
    }` : '';
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWorldSpot;\nuniform vec3 uPlayer;\nuniform float uSaturation;')
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${hole}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, uSaturation);`);
}

function toon(seeThrough: boolean): MeshToonMaterial {
  const material = new MeshToonMaterial({ vertexColors: true, gradientMap: bands });
  material.onBeforeCompile = (shader) => patch(shader, seeThrough);
  material.customProgramCacheKey = () => `toon-${seeThrough}`;
  return material;
}

/** The dark line is a slightly larger copy of the model, seen from inside. */
function outline(seeThrough: boolean): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ color: palette.bark, side: BackSide });
  material.onBeforeCompile = (shader) => patch(shader, seeThrough);
  material.customProgramCacheKey = () => `outline-${seeThrough}`;
  return material;
}

export const toonMaterials = {
  solid: toon(false),
  outline: outline(false),
  /** For trees and buildings, which can hide the player. */
  tallSolid: toon(true),
  tallOutline: outline(true),
  /** Lamps and windows. The scene brightens it at night. */
  glow: new MeshBasicMaterial({ vertexColors: true }),
};
