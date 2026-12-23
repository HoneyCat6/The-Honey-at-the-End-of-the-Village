import type { NpcId } from './village.ts';
import { palette as c } from './view.ts';

/** How a person looks, for the 3D figures and the small pictures beside their words. */
export interface Look {
  skin?: string;
  shirt: string;
  /** Trousers, sarong or skirt. */
  lower: string;
  hair: 'short' | 'long' | 'bun' | 'tudung' | 'songkok' | 'cap';
  hairColor: string;
  /** A long baju or sarong hides the legs. */
  robe?: boolean;
  beard?: boolean;
  glasses?: boolean;
  apron?: string;
  /** Height, 1 is an adult. */
  size?: number;
}

export const looks: Record<NpcId, Look> = {
  nekjah: { skin: '#C08A60', shirt: c.hibiscus, lower: '#A63A50', hair: 'tudung', hairColor: c.riceCream, robe: true, size: 0.9 },
  kakyam: { skin: '#B97B50', shirt: '#4F7FB8', lower: '#3E6596', hair: 'tudung', hairColor: c.amber, robe: true, apron: c.riceCream, size: 1.03 },
  ravi: { skin: '#8A5A3A', shirt: c.forestTeal, lower: c.wood, hair: 'short', hairColor: '#231A16', beard: true, size: 1.08 },
  meiling: { skin: '#E8BE96', shirt: c.violet, lower: c.bark, hair: 'bun', hairColor: '#231A16', size: 0.97 },
  suria: { skin: '#A8724A', shirt: c.leafLight, lower: '#6F9A45', hair: 'tudung', hairColor: c.forestTeal, robe: true, glasses: true },
  paksumat: { skin: '#A8724A', shirt: c.stone, lower: '#6B7F5A', hair: 'songkok', hairColor: '#2A2A33', robe: true, beard: true, size: 0.98 },
  zul: { skin: '#C98F62', shirt: c.lime, lower: '#4A5A78', hair: 'cap', hairColor: c.berry },
};
export const beardColor: Partial<Record<NpcId, string>> = { paksumat: '#E8E2D6' };

/** Families who come home with each building. They only stand around and make the place lively. */
export const child = (shirt: string, hair: Look['hair'] = 'short', hairColor = '#231A16'): Look =>
  ({ shirt, lower: c.bark, hair, hairColor, size: 0.62 });
