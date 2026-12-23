import type { PlantKind } from '../../data/rules.ts';
import { palette as c } from '../../data/view.ts';
import type { Kit } from '../kit.ts';

const tau = Math.PI * 2;

/** Calls `make` for points spread evenly around a circle. */
function around(count: number, radius: number, make: (x: number, z: number, turn: number, i: number) => void, start = 0): void {
  for (let i = 0; i < count; i++) {
    const turn = start + (i / count) * tau;
    make(Math.sin(turn) * radius, Math.cos(turn) * radius, turn, i);
  }
}

/** A round shade tree. `kind` changes the shape a little, so a row of trees looks natural. */
export function shadeTree(kit: Kit, kind: number): void {
  kit.tube(c.wood, 0.2, 0.34, 2, [0, 1, 0]);
  kit.ball(c.leaf, 1.25, [0, 2.9, 0], { stretch: [1.1, 0.85, 1.1] });
  kit.ball(c.leafLight, 0.8, [0.75 - kind * 0.3, 3.4, 0.35]);
  kit.ball(c.leafDeep, 0.75, [-0.8, 2.6, 0.25 + kind * 0.15]);
}

export function coconutPalm(kit: Kit, lean: number): void {
  for (let i = 0; i < 5; i++) kit.tube(c.woodLight, 0.15, 0.19, 0.85, [lean * i * i * 0.05, 0.4 + i * 0.8, 0], { turn: [0, 0, -lean * i * 0.09] });
  kit.at(lean * 1.1, 4.1, 0, () => {
    around(7, 0.85, (x, z, turn) => kit.box(c.leaf, [0.34, 0.07, 1.8], [x, 0.05, z], { turn: [0.42, turn, 0] }));
    around(3, 0.22, (x, z) => kit.ball(c.wood, 0.17, [x, -0.18, z]));
  });
}

export function bananaPlant(kit: Kit): void {
  kit.tube(c.leafLight, 0.13, 0.2, 1.3, [0, 0.65, 0]);
  around(6, 0.5, (x, z, turn, i) => kit.box(i % 2 ? c.leaf : c.leafLight, [0.42, 0.05, 1.25], [x, 1.55, z], { turn: [0.5, turn, 0] }));
}

export function bush(kit: Kit, flower?: string): void {
  kit.ball(c.leafDeep, 0.42, [0, 0.3, 0]);
  kit.ball(c.leaf, 0.32, [0.32, 0.24, 0.1]);
  if (flower) around(4, 0.34, (x, z) => kit.ball(flower, 0.09, [x, 0.5, z], { detail: 0, line: false }), 0.4);
}

export function grassTuft(kit: Kit): void {
  for (const x of [-0.1, 0, 0.1]) kit.cone(c.grassDark, 0.05, 0.3, [x, 0.14, x * 0.5], { turn: [0, 0, -x * 3], sides: 4, line: false });
}

/** The soil under a plant. Darker when wet, so watering is easy to see. */
export function soil(kit: Kit, wet: boolean): void {
  kit.box(wet ? c.soilWet : c.soilDry, [0.92, 0.08, 0.92], [0, 0.04, 0]);
}

/** Every kind has its own outline as well as its own colour. `grown` runs from 0 to 1. */
export function plant(kit: Kit, kind: PlantKind, grown: number, blooming: boolean, thirsty: boolean): void {
  const size = 0.35 + 0.65 * grown;
  const droop = thirsty ? 0.18 : 0;
  kit.at(0, 0.06, 0, () => {
    switch (kind) {
      case 'airMata': // a climber on a bamboo frame
        for (const x of [-0.3, 0.3]) kit.tube(c.woodPale, 0.035, 0.035, 1.1, [x, 0.55, 0], { sides: 5 });
        kit.box(c.woodPale, [0.76, 0.06, 0.06], [0, 1.02, 0]);
        kit.ball(c.leaf, 0.26, [-0.18, 0.5, 0.02], { turn: [droop, 0, 0] });
        kit.ball(c.leafLight, 0.28, [0.16, 0.76, 0]);
        if (blooming) for (const [x, y] of [[-0.3, 0.95], [0, 1.06], [0.3, 0.98], [-0.12, 0.72], [0.28, 0.6]] as const) kit.ball(c.hibiscus, 0.12, [x, y, 0.16], { detail: 0 });
        break;
      case 'belimbing': // fruit hangs straight from the trunk
        kit.tube(c.wood, 0.07, 0.1, 0.8, [0, 0.4, 0]);
        around(5, 0.24, (x, z, turn) => kit.ball(c.leafLight, 0.23, [x, 0.95 - droop, z], { turn: [0, turn, 0], stretch: [1, 0.7, 1] }));
        if (blooming) around(4, 0.17, (x, z, _turn, i) => kit.tube(c.lime, 0.055, 0.075, 0.24, [x, 0.38 + (i % 2) * 0.16, z], { sides: 5 }), 0.4);
        break;
      case 'rambutan': // a round crown with red fruit
        kit.tube(c.wood, 0.08, 0.12, 0.6, [0, 0.3, 0]);
        kit.ball(c.leafDeep, 0.46, [0, 0.9 - droop / 2, 0], { stretch: [1, 0.85, 1] });
        if (blooming) around(6, 0.4, (x, z, _turn, i) => kit.ball(c.berry, 0.12, [x, 0.75 + (i % 2) * 0.28, z], { detail: 0 }));
        break;
      case 'gelam': // tall and pale, with cream brushes
        kit.tube(c.white, 0.07, 0.1, 1.1, [0, 0.55, 0]);
        kit.cone(c.leafLight, 0.34, 0.75, [0, 1.2 - droop, 0]);
        if (blooming) around(4, 0.3, (x, z) => kit.tube(c.riceCream, 0.075, 0.075, 0.28, [x, 1.1, z], { sides: 6 }));
        break;
      case 'senduduk': // a low wide bush with violet flowers
        kit.ball(c.leaf, 0.34, [-0.14, 0.32 - droop / 2, 0]);
        kit.ball(c.leafLight, 0.32, [0.18, 0.36 - droop / 2, 0.06]);
        if (blooming) around(5, 0.3, (x, z) => kit.cone(c.violet, 0.14, 0.12, [x, 0.66, z], { turn: [Math.PI, 0, 0], sides: 5 }));
        break;
    }
  }, 0, size);
}

/** A log hive with a honey box and a small roof. Kelulut build a tube at the door. */
export function hive(kit: Kit, strength: number, roomy: boolean, guarded: boolean): void {
  if (guarded) kit.tube(c.water, 0.46, 0.46, 0.05, [0, 0.03, 0], { sides: 12 });
  const height = 0.42 + strength * 0.07;
  for (const [x, z] of [[-0.26, -0.2], [0.26, -0.2], [-0.26, 0.2], [0.26, 0.2]] as const) kit.box(c.wood, [0.08, 0.26, 0.08], [x, 0.13, z]);
  kit.box(c.woodLight, [0.72, 0.07, 0.6], [0, 0.28, 0]);
  kit.tube(c.wood, 0.25, 0.28, height, [0, 0.31 + height / 2, 0], { sides: 9 });
  const boxHeight = roomy ? 0.36 : 0.2;
  kit.box(roomy ? c.amber : c.woodPale, [0.64, boxHeight, 0.54], [0, 0.32 + height + boxHeight / 2, 0]);
  const top = 0.32 + height + boxHeight;
  kit.box(c.roof, [0.5, 0.06, 0.74], [-0.2, top + 0.09, 0], { turn: [0, 0, 0.42] });
  kit.box(c.roof, [0.5, 0.06, 0.74], [0.2, top + 0.09, 0], { turn: [0, 0, -0.42] });
  kit.tube(c.bark, 0.05, 0.035, 0.2, [0, 0.31 + height * 0.45, 0.34], { turn: [Math.PI / 2 - 0.3, 0, 0], sides: 6, line: false });
}

/** Floats over a thirsty plant. */
export function dropMarker(kit: Kit): void {
  kit.ball(c.drop, 0.12, [0, 0, 0]);
  kit.cone(c.drop, 0.1, 0.18, [0, 0.13, 0]);
}

/** Floats over a hive worth visiting: a small honey pot. */
export function honeyMarker(kit: Kit): void {
  kit.tube(c.amber, 0.13, 0.1, 0.2, [0, 0, 0]);
  kit.tube(c.riceCream, 0.15, 0.15, 0.06, [0, 0.12, 0]);
}

/** Floats over whatever the story needs next. */
export function goalMarker(kit: Kit): void {
  kit.cone(c.amber, 0.2, 0.3, [0, 0.15, 0], { sides: 4 });
  kit.cone(c.amber, 0.2, 0.3, [0, -0.15, 0], { turn: [Math.PI, 0, 0], sides: 4 });
}

/** The tualang tree: a very tall pale trunk with wide roots. */
export function motherTree(kit: Kit, home: boolean): void {
  kit.tube(c.woodPale, 0.95, 1.4, 9, [0, 4.5, 0], { sides: 10 });
  around(6, 1.35, (x, z, turn) => kit.box(c.woodPale, [0.35, 1.9, 1.3], [x, 0.75, z], { turn: [-0.35, turn, 0] }));
  around(5, 2.3, (x, z, turn) => kit.tube(c.woodPale, 0.16, 0.3, 3.6, [x * 0.65, 9.2, z * 0.65], { turn: [Math.cos(turn) * 0.9, 0, -Math.sin(turn) * 0.9], sides: 6 }));
  kit.ball(c.leafDeep, 2.7, [0, 11.4, 0], { stretch: [1.35, 0.55, 1.35] });
  around(5, 2.6, (x, z, _turn, i) => kit.ball(i % 2 ? c.leaf : c.leafDeep, 1.6, [x, 10.8 + (i % 2) * 0.7, z], { stretch: [1.15, 0.7, 1.15] }));
  // The rope marks from the night of the flood.
  for (const y of [5.4, 5.6]) kit.tube(c.thatch, 1.2 - (y - 5.4) * 0.1, 1.2, 0.1, [0, y, 0], { sides: 10, line: false });
  // Wild honeybees hang flat combs under the branches.
  if (home) around(5, 1.9, (x, z, turn) => kit.tube(c.amber, 0.5, 0.5, 0.16, [x, 8.5, z], { turn: [Math.PI / 2, 0, turn], sides: 9 }));
}

export function stone(kit: Kit, fruit: boolean): void {
  kit.ball(c.stone, 0.55, [0, 0.18, 0], { stretch: [1.2, 0.6, 1] });
  if (fruit) around(4, 0.2, (x, z, _turn, i) => kit.ball(i % 2 ? c.berry : c.amber, 0.13, [x, 0.55, z], { detail: 0 }));
}

/** What the flood left behind. `kind` picks one of five piles. */
export function junk(kit: Kit, kind: number): void {
  if (kind % 2 === 0) {
    kit.box(c.ash, [0.9, 0.09, 0.22], [0, 0.12, 0], { turn: [0, 0.5, 0.1] });
    kit.box(c.ashDark, [0.8, 0.09, 0.2], [0.05, 0.22, 0.05], { turn: [0, -0.6, 0.06] });
    kit.tube(c.hibiscus, 0.15, 0.12, 0.26, [0.3, 0.16, 0.26], { turn: [1.3, 0, 0.3] });
  } else {
    kit.ring(c.bark, 0.28, 0.1, [0, 0.14, 0], { turn: [Math.PI / 2, 0, 0] });
    kit.tube(c.schoolBlue, 0.1, 0.1, 0.32, [-0.3, 0.12, 0.2], { turn: [Math.PI / 2, 0, 0.7] });
    kit.ball(c.soilDry, 0.24, [0.32, 0.08, -0.12], { stretch: [1.2, 0.6, 1] });
  }
}

/** Something odd lying about. */
export function clue(kit: Kit, kind: number): void {
  switch (kind) {
    case 0: // a bottle with a crooked label
      kit.tube(c.amber, 0.12, 0.13, 0.36, [0, 0.2, 0]);
      kit.box(c.white, [0.2, 0.14, 0.03], [0, 0.2, 0.13], { turn: [0, 0, 0.25], line: false });
      break;
    case 1: // a poster on a stick
      kit.box(c.wood, [0.08, 1, 0.08], [0, 0.5, 0]);
      kit.box(c.lime, [0.6, 0.45, 0.05], [0, 0.95, 0.04], { turn: [0, 0, -0.08] });
      break;
    case 2: // sacks and a pot
      for (const x of [-0.25, 0.2]) kit.ball(c.riceCream, 0.24, [x, 0.14, 0], { stretch: [1.1, 0.6, 0.9] });
      kit.tube(c.ashDark, 0.24, 0.18, 0.28, [0, 0.16, 0.4]);
      break;
    default: // a wet receipt
      kit.box(c.white, [0.34, 0.03, 0.5], [0, 0.04, 0], { turn: [0, 0.4, 0] });
  }
}
