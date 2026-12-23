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
