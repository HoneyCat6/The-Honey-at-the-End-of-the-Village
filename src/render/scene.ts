import {
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from 'three';
import { palette, view } from '../data/view.ts';
import { computeViewport } from './viewport.ts';

export interface SceneView {
  resize(): void;
  render(): void;
}

/** Builds the empty yard. Throws if the browser has no WebGL. */
export function createSceneView(canvas: HTMLCanvasElement): SceneView {
  const renderer = new WebGLRenderer({ canvas, antialias: true });

  const scene = new Scene();
  scene.background = new Color(palette.riceCream);
  scene.add(new HemisphereLight(palette.riceCream, palette.bark, 2));
  const sun = new DirectionalLight(palette.riceCream, 2);
  sun.position.set(6, 12, 8);
  scene.add(sun);

  const ground = new Mesh(
    new PlaneGeometry(view.groundSize, view.groundSize),
    new MeshLambertMaterial({ color: palette.forestTeal }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const camera = new PerspectiveCamera();
  camera.near = view.camera.near;
  camera.far = view.camera.far;
  camera.position.set(...view.camera.position);
  camera.lookAt(...view.camera.target);

  return {
    resize() {
      const size = computeViewport(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio);
      renderer.setPixelRatio(size.pixelRatio);
      renderer.setSize(size.width, size.height, false);
      camera.aspect = size.aspect;
      camera.fov = size.fov;
      camera.updateProjectionMatrix();
    },
    render() {
      renderer.render(scene, camera);
    },
  };
}
