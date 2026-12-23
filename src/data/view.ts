/** Look and camera values for the scene. Colours are the palette in PRD section 8. */
export const palette = {
  forestTeal: '#1F5F5B',
  riceCream: '#FBF3DF',
  bark: '#3B2A20',
  amber: '#E9A23B',
  hibiscus: '#D9485F',
  // Grey-box colours, replaced in M4a.
  leaf: '#7FA65A',
  water: '#4C8FD0',
  wetSoil: '#5B4030',
  drySoil: '#B89B78',
  pale: '#D9CDB4',
} as const;

export const view = {
  /** Reaches past the edge of the screen on a tall phone. */
  groundSize: 240,
  maxPixelRatio: 2,
  camera: {
    /** Smallest view angle, in degrees, kept across both the width and the height. */
    minFov: 45,
    near: 0.1,
    far: 200,
    /** From the player. */
    offset: [0, 12, 10],
  },
  /** A tree fades to this when it stands between the camera and the player. */
  fadedOpacity: 0.25,
  crownRadius: 1.5,
  crownHeight: 2.8,
  playerHeight: 1.4,
  uiUpdatesPerSecond: 10,
  toastSeconds: 4,
  /** Holding a finger still on a hive this long shows its range. */
  holdMs: 300,
  joystickRadius: 56,
} as const;
