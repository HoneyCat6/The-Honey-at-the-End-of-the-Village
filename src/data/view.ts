/** Look and camera values for the scene. Colours are the palette in PRD section 8. */
export const palette = {
  forestTeal: '#1F5F5B',
  riceCream: '#FBF3DF',
  bark: '#3B2A20',
} as const;

export const view = {
  groundSize: 40,
  maxPixelRatio: 2,
  camera: {
    /** Smallest view angle, in degrees, kept across both the width and the height. */
    minFov: 45,
    near: 0.1,
    far: 200,
    position: [0, 14, 18],
    target: [0, 0, 0],
  },
} as const;
