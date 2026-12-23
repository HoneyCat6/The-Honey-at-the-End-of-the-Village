import { view } from '../data/view.ts';

export interface Viewport {
  width: number;
  height: number;
  aspect: number;
  pixelRatio: number;
  /** Vertical view angle in degrees, which is what Three.js expects. */
  fov: number;
}

/**
 * Works out the camera and canvas settings for a screen size.
 * On a tall phone the vertical angle is widened, so the sides are not cut off.
 */
export function computeViewport(cssWidth: number, cssHeight: number, deviceRatio: number): Viewport {
  const width = Math.max(1, Math.floor(cssWidth));
  const height = Math.max(1, Math.floor(cssHeight));
  const aspect = width / height;
  const halfAngle = (view.camera.minFov * Math.PI) / 360;
  const fov = (Math.atan(Math.tan(halfAngle) / Math.min(1, aspect)) * 360) / Math.PI;
  return { width, height, aspect, pixelRatio: Math.min(deviceRatio, view.maxPixelRatio), fov };
}
