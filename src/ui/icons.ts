import type { Look } from '../data/looks.ts';
import type { NpcId } from '../data/village.ts';
import type { HoneyType } from '../sim/state.ts';

const space = 'http://www.w3.org/2000/svg';
type Shape = [tag: string, attributes: Record<string, string | number>];

/** Builds a small picture from basic shapes. Hidden from screen readers; the text beside it says the same. */
export function svg(shapes: Shape[], box = '0 0 24 24', className = 'icon'): SVGSVGElement {
  const root = document.createElementNS(space, 'svg');
  root.setAttribute('viewBox', box);
  root.setAttribute('class', className);
  root.setAttribute('aria-hidden', 'true');
  for (const [tag, attributes] of shapes) {
    const shape = document.createElementNS(space, tag);
    for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, String(value));
    root.append(shape);
  }
  return root;
}

const ink = '#3B2A20';
const line = { stroke: ink, 'stroke-width': 1.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
const path = (d: string, fill = 'none'): Shape => ['path', { d, fill, ...line }];
const dot = (cx: number, cy: number, r: number, fill: string): Shape => ['circle', { cx, cy, r, fill, ...line }];

const icons = {
  hand: [path('M7 13V7a1.5 1.5 0 0 1 3 0v4V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v6l1.200-1.600a1.500 1.500 0 0 1 2.400 1.800L16 19c-1 1.500-2.500 2-4.500 2C8.500 21 7 19 7 16z', '#E0AE82')],
  plant: [path('M12 21v-9'), path('M12 13C6 13 4 9.500 4 6c5 0 8 2 8 7z', '#8DB35E'), path('M12 11c0-5 3-7 8-7 0 4-2.500 7-8 7z', '#5E9650')],
  water: [path('M4 10h11v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z', '#4FA7B8'), path('M15 13l5-5M18.500 6.500l3 3'), path('M6 10c0-6 7-6 7 0')],
  harvest: [path('M6 9h12l-1.200 10a2 2 0 0 1-2 2H9.200a2 2 0 0 1-2-2z', '#E9A23B'), path('M5 5h14v4H5z', '#FBF3DF')],
  hive: [path('M5 11h14v9H5z', '#C6935C'), path('M3 11l9-7 9 7z', '#B5533C'), dot(12, 16, 1.800, ink)],
  coin: [dot(12, 12, 8.500, '#E9A23B'), path('M12 8v8M9.500 12h5')],
  energy: [path('M13 3L5 14h6l-1 7 8-11h-6z', '#E9A23B')],
  menu: [path('M4 7h16M4 12h16M4 17h16')],
  sun: [dot(12, 12, 4.500, '#E9A23B'), path('M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.500 5.500l1.600 1.600M16.900 16.900l1.600 1.600M5.500 18.500l1.600-1.600M16.900 7.100l1.600-1.600')],
  moon: [path('M19 14.500A8 8 0 1 1 10 4.500a6.500 6.500 0 0 0 9 10z', '#FBF3DF')],
  rain: [path('M6.500 14a4 4 0 0 1 .5-8 5.500 5.500 0 0 1 10.500 1.500A3.500 3.500 0 0 1 17 14z', '#D8E4E6'), path('M8 17l-1 3M12.500 17l-1 3M17 17l-1 3')],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof icons;
export const icon = (name: IconName): SVGSVGElement => svg(icons[name]);

/** Each flavour has its own shape as well as its own colour (PRD 7). */
const flavours: Record<HoneyType, Shape> = {
  airMata: ['path', { d: 'M12 20C4 14 3 9 6 6.500 9 4 12 7 12 9c0-2 3-5 6-2.500S20 14 12 20z', fill: '#D9485F', ...line }],
  belimbing: ['path', { d: 'M12 3l2.700 5.900 6.300.7-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.7z', fill: '#C9D858', ...line }],
  rambutan: ['circle', { cx: 12, cy: 12, r: 8, fill: '#C8322B', ...line, 'stroke-dasharray': '2 2.200', 'stroke-width': 3 }],
  gelam: ['rect', { x: 7, y: 3.500, width: 10, height: 17, rx: 4.500, fill: '#FBF3DF', ...line }],
  senduduk: ['path', { d: 'M12 3l9 9-9 9-9-9z', fill: '#9A62C0', ...line }],
  rimba: ['path', { d: 'M12 3l8 14H4z M12 17v4', fill: '#2F7A5B', ...line }],
  campur: ['path', { d: 'M4 6h16v12H4z M4 12h16 M12 6v12', fill: '#E9A23B', ...line }],
};
export const honeyIcon = (type: HoneyType): SVGSVGElement => svg([flavours[type]]);

/** A small head-and-shoulders picture, drawn from the same look as the 3D figure. */
export function portrait(look: Look, beard = look.hairColor): SVGSVGElement {
  const skin = look.skin ?? '#C98F62';
  const thin = { stroke: ink, 'stroke-width': 1.4, 'stroke-linejoin': 'round' };
  const covered = look.hair === 'tudung';
  const shapes: Shape[] = [
    ...(look.hair === 'long' ? [['path', { d: 'M13 20c0-14 22-14 22 0v18H13z', fill: look.hairColor, ...thin }] as Shape] : []),
    ['path', { d: 'M6 48c0-12 8-15 18-15s18 3 18 15z', fill: look.shirt, ...thin }],
    ...(covered ? [['path', { d: 'M10 40C8 8 40 8 38 40c-8 5-20 5-28 0z', fill: look.hairColor, ...thin }] as Shape] : []),
    ['circle', { cx: 24, cy: 23, r: covered ? 9.5 : 11, fill: skin, ...thin }],
  ];
  if (look.beard) shapes.push(['path', { d: 'M16 26c1 11 15 11 16 0-4 3-12 3-16 0z', fill: beard, ...thin }]);
  if (look.hair === 'short' || look.hair === 'long' || look.hair === 'bun') {
    if (look.hair === 'bun') shapes.push(['circle', { cx: 24, cy: 9, r: 5, fill: look.hairColor, ...thin }]);
    shapes.push(['path', { d: 'M12.500 22C12 8 36 8 35.500 22c-4-6-8-7-12-6-4-1-8 1-11 6z', fill: look.hairColor, ...thin }]);
  }
  if (look.hair === 'songkok') shapes.push(['path', { d: 'M13.500 17l2-9h17l2 9c-6-2-15-2-21 0z', fill: look.hairColor, ...thin }]);
  if (look.hair === 'cap') shapes.push(['path', { d: 'M12.500 19C13 7 35 7 35.500 19l6 1c-8-3-20-3-29-1z', fill: look.hairColor, ...thin }]);
  for (const x of [20, 28]) {
    shapes.push(['circle', { cx: x, cy: 23, r: 1.5, fill: ink }]);
    if (look.glasses) shapes.push(['circle', { cx: x, cy: 23, r: 3.4, fill: 'none', ...thin }]);
  }
  shapes.push(['path', { d: 'M20.500 27.500c2 2 5 2 7 0', fill: 'none', ...thin, 'stroke-linecap': 'round' }]);
  return svg(shapes, '0 0 48 48', 'portrait');
}

/** The six family photos, drawn as simple scenes. */
export function photoPicture(id: NpcId): SVGSVGElement {
  const thin = { stroke: ink, 'stroke-width': 1.2, 'stroke-linejoin': 'round' };
  const rect = (x: number, y: number, width: number, height: number, fill: string, more = {}): Shape => ['rect', { x, y, width, height, fill, ...more }];
  const shape = (d: string, fill: string): Shape => ['path', { d, fill, ...thin }];
  const stroke = (d: string, color = ink, width = 1.5): Shape => ['path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }];
  const tree = (x: number, top: number): Shape[] => [shape(`M${x - 5} 76L${x - 3} ${top}h6l2 ${76 - top}z`, '#D9C49A'), shape(`M${x - 22} ${top + 4}c2-16 42-16 44 0-8 7-36 7-44 0z`, '#5F7F58')];
  const hive = (x: number, y: number): Shape[] => [shape(`M${x} ${y}h12v11h-12z`, '#C6935C'), shape(`M${x - 2} ${y}l8-6 8 6z`, '#A6604C')];
  const scenes: Partial<Record<NpcId, Shape[]>> = {
    nekjah: [
      rect(0, 0, 120, 80, '#F0DDB4'), rect(0, 48, 120, 32, '#A9B776'), ...hive(14, 46), ...hive(40, 42), ...hive(68, 46), ...hive(92, 42),
      ...[10, 26, 34, 58, 64, 84, 88, 108, 50, 100].map((x, i): Shape => ['circle', { cx: x, cy: 62 + (i % 3) * 5, r: 3, fill: i % 2 ? '#C96A78' : '#E3B25C' }]),
      shape('M84 40c0-8 10-8 10 0v8H84z', '#8E8878'), ['circle', { cx: 89, cy: 29, r: 4.500, fill: '#A8724A', ...thin }],
    ],
    kakyam: [
      rect(0, 0, 120, 80, '#7E8B93'), shape('M0 80L120 26v54z', '#5F6F58'), ...Array.from({ length: 14 }, (_, i): Shape => stroke(`M${8 + i * 8} ${6 + (i % 4) * 9}l-3 9`, '#C9D6DB', 1)),
      shape('M60 40l12-4 3 18-10 3z', '#8E8878'), ['circle', { cx: 65, cy: 32, r: 5, fill: '#A8724A', ...thin }], stroke('M57 42c-6 10 6 14 14 6', '#D9B26A', 4),
    ],
    ravi: [rect(0, 0, 120, 80, '#E6D7B2'), rect(0, 66, 120, 14, '#93A06C'), ...tree(60, 22), shape('M36 66l2-12h6l2 12z', '#6F665B'), stroke('M88 12h22M88 17h14', '#A6604C', 1.500)],
    meiling: [
      rect(0, 0, 120, 80, '#D8CDB0'), shape('M0 40c30-8 80-8 120 0v40H0z', '#B58E62'), ...[18, 44, 82, 104].map((x): Shape => shape(`M${x} 58v-6h6v6z`, '#6E4C36')),
      stroke('M30 46c-8-10 8-16 0-28', '#8A8580', 6), stroke('M92 44c8-10-8-16 0-26', '#8A8580', 6), stroke('M0 72c40-6 80 6 120 0', '#7FA8AE', 5),
    ],
    suria: [rect(0, 0, 120, 80, '#BFD0D2'), rect(0, 62, 120, 18, '#8C7A5C'), ...tree(60, 14), ...hive(54, 34), stroke('M52 40h16', '#D9B26A', 2.500)],
    paksumat: [rect(0, 0, 120, 80, '#E3D2A6'), shape('M40 30h40v34H40z', '#C6935C'), shape('M34 30l26-18 26 18z', '#A6604C'), stroke('M38 44c14 5 30 5 44 0M38 52c14 5 30 5 44 0', '#EAD29A', 4), shape('M56 42c-6-8 14-8 8 0 8 6-16 8-8 0z', '#D9B26A')],
  };
  return svg(scenes[id] ?? [], '0 0 120 80', 'photo');
}
