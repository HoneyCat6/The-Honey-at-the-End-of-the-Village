/** Look, colour and camera values. The first five colours are the palette in PRD section 8. */
export const palette = {
  amber: '#E9A23B',
  forestTeal: '#1F5F5B',
  hibiscus: '#D9485F',
  riceCream: '#FBF3DF',
  bark: '#3B2A20',

  grass: '#8DB35E',
  grassDark: '#6E9A50',
  grassLight: '#97BC67',
  grassMid: '#83AB58',
  grassYard: '#79A657',
  grassBlade: '#5C9440',
  pathEdge: '#B08D5C',
  pathStone: '#BF9F6D',
  path: '#D8BC8A',
  leaf: '#5E9650',
  leafLight: '#93BF5C',
  leafDeep: '#2F7A5B',
  wood: '#9A6B43',
  woodLight: '#C6935C',
  woodPale: '#E3C590',
  thatch: '#B98A4E',
  soilDry: '#BE9A6E',
  soilWet: '#6E4C36',
  water: '#4FA7B8',
  drop: '#3F8FD6',
  roof: '#B5533C',
  stone: '#A9A08E',
  skin: '#C98F62',
  lime: '#C9D858',
  berry: '#C8322B',
  violet: '#9A62C0',
  white: '#FFFDF6',
  lamp: '#FFD98A',
  ash: '#8C8274',
  ashDark: '#6F665B',
  schoolBlue: '#6FA3C7',
  swamp: '#5C8A6A',
  bear: '#2E2622',
} as const;

export const view = {
  /** Brightness of the three light bands, 0 to 255. */
  lightBands: [120, 190, 255],
  /** Thickness of the dark line, in tiles. */
  outline: 0.028,
  maxPixelRatio: 2,
  /** When the average falls under this, the picture gets a little less sharp (PRD 9.4). */
  slowFps: 27,
  minPixelRatio: 0.75,
  camera: {
    /** Smallest view angle, in degrees, kept across both the width and the height. */
    minFov: 45,
    near: 0.5,
    far: 140,
    /** From the player. */
    offset: [0, 10.4, 9.8],
  },
  shadowSize: 1024,
  /** How far around the player shadows are drawn. */
  shadowReach: 16,
  playerHeight: 1.4,
  uiUpdatesPerSecond: 10,
  /** Messages stay this long, and longer when there is more to read. */
  toastSeconds: 3,
  lettersPerSecond: 25,
  /** Holding a finger still on a hive this long shows its range. */
  holdMs: 300,
  joystickRadius: 56,
  bees: { most: 210, perStrength: 6, secondsPerTrip: 5 },
  /** How many of each small thing is drawn around the player. */
  ambient: { butterflies: 16, fireflies: 36, leaves: 14, rings: 60, puffs: 8 },
  /** Nek Jah's hens. Distances are in tiles, speeds in tiles per second. */
  hens: { home: { x: -6, z: -5.4 }, roam: 3.6, walk: 0.9, run: 3, scared: 1.3 },
  /** Footsteps for each tile walked. The legs and the sound both use it. */
  stepsPerTile: 1,
  /** How strongly plants move. Rain brings more wind. */
  wind: { dry: 1, rain: 2 },
  /** How dark cloud shadows are at noon. */
  cloudShade: 0.14,
  /** Seconds a tool movement and a greeting take, and how close someone must be for a wave. */
  useSeconds: 0.45,
  waveSeconds: 1.8,
  waveDistance: 5,
  /** Wild bees around the mother tree after the finale. They share the limit of 300. */
  wildBees: 90,
  rainDrops: 260,
  /** The last night is as dark as this time of day, whatever the clock says. */
  finaleMinute: 1290,
  /** Colour at the start, and how much each returning family brings back (PRD 8). */
  saturation: { start: 0.5, perFamily: 0.1 },
} as const;

/** Choices for the player's look. The save keeps only the place in each list. */
export const lookColors = {
  skin: ['#E8B98C', '#C98F62', '#A06A43', '#7A4C30'],
  shirt: ['#E9A23B', '#1F5F5B', '#D9485F', '#4F7FB8', '#8E5FB0', '#FBF3DF'],
} as const;

interface Light {
  minute: number;
  sky: string;
  sun: string;
  sunPower: number;
  skyPower: number;
  /** 0 is off, 1 is a fully lit lamp. */
  lamps: number;
}

/** The colour of the day. The scene blends between neighbours. */
export const daylight: readonly Light[] = [
  { minute: 360, sky: '#F6CFA6', sun: '#FFD2A0', sunPower: 1.6, skyPower: 1.5, lamps: 0.6 },
  { minute: 480, sky: '#CFE8DF', sun: '#FFF3D6', sunPower: 2.3, skyPower: 1.7, lamps: 0 },
  { minute: 1020, sky: '#D6E8D2', sun: '#FFEFC8', sunPower: 2.3, skyPower: 1.7, lamps: 0 },
  { minute: 1125, sky: '#F0A878', sun: '#FFB070', sunPower: 1.8, skyPower: 1.3, lamps: 0.7 },
  { minute: 1200, sky: '#2C4A66', sun: '#9DB8E8', sunPower: 0.9, skyPower: 0.95, lamps: 1 },
  { minute: 1440, sky: '#1B3048', sun: '#8FA8E0', sunPower: 0.75, skyPower: 0.8, lamps: 1 },
];
