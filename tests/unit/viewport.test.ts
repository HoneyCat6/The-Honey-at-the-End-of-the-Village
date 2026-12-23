import { describe, expect, it } from 'vitest';
import { view } from '../../src/data/view.ts';
import { computeViewport } from '../../src/render/viewport.ts';

describe('computeViewport', () => {
  it('caps the pixel ratio at the PRD 9.4 limit', () => {
    expect(computeViewport(360, 740, 3).pixelRatio).toBe(2);
    expect(computeViewport(1280, 720, 1).pixelRatio).toBe(1);
  });

  it('keeps the normal angle on a wide screen', () => {
    expect(computeViewport(1280, 720, 1).fov).toBeCloseTo(view.camera.minFov);
  });

  it('keeps the same angle across the width of a tall phone', () => {
    const { fov, aspect } = computeViewport(360, 740, 3);
    const across = (Math.atan(Math.tan((fov * Math.PI) / 360) * aspect) * 360) / Math.PI;
    expect(across).toBeCloseTo(view.camera.minFov);
  });

  it('stays valid when the page has no size yet', () => {
    const size = computeViewport(0, 0, 1);
    expect(size.aspect).toBe(1);
    expect(Number.isFinite(size.fov)).toBe(true);
  });
});
