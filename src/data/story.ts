/** The order of the story (PRD 4.3). The words are in story-text.ts, under the same step names. */
import type { BuildingId, NpcId } from './village.ts';
import type { SceneId } from './story-text.ts';

/** Small facts the game remembers, each true or not yet true. */
export const flagIds = [
  'junk1', 'junk2', 'junk3', 'junk4', 'junk5', 'hive',
  'clue1', 'clue2', 'clue3', 'clue4', 'solved',
  'trail1', 'trail2', 'trail3',
  'invite.kakyam', 'invite.ravi', 'invite.meiling', 'invite.suria', 'invite.zul',
  'finale',
] as const;
export type FlagId = (typeof flagIds)[number];

export type Goal =
  | { do: 'talk'; who: NpcId }
  | { do: 'flags'; flags: readonly FlagId[] }
  | { do: 'sell'; count: number }
  | { do: 'hives'; count: number }
  | { do: 'flavours'; count: number }
  | { do: 'build'; building: BuildingId }
  | { do: 'befriendBear' }
  | { do: 'grove' }
  | { do: 'choose' };

export interface Step {
  id: SceneId;
  goal: Goal;
  /** Whose photo is given at the end of this step. */
  photo?: NpcId;
  /** It rains until this step is done, so nobody waits for the monsoon. */
  rain?: true;
}

const junk = ['junk1', 'junk2', 'junk3', 'junk4', 'junk5'] as const;

/** Index is the chapter. After the last one comes free play. */
export const chapters: readonly (readonly Step[])[] = [
  [
    { id: 'home', goal: { do: 'talk', who: 'nekjah' } },
    { id: 'clean', goal: { do: 'flags', flags: junk } },
    { id: 'lastHive', goal: { do: 'flags', flags: ['hive'] } },
    { id: 'firstSale', goal: { do: 'sell', count: 1 } },
    { id: 'nekjahPhoto', goal: { do: 'talk', who: 'nekjah' }, photo: 'nekjah' },
  ],
  [
    { id: 'kakyamBack', goal: { do: 'talk', who: 'kakyam' } },
    { id: 'threeHives', goal: { do: 'hives', count: 3 } },
    { id: 'hall', goal: { do: 'build', building: 'hall' } },
    { id: 'kakyamPhoto', goal: { do: 'talk', who: 'kakyam' }, photo: 'kakyam' },
    { id: 'nekjahRefuses', goal: { do: 'talk', who: 'nekjah' } },
  ],
  [
    { id: 'raviBack', goal: { do: 'talk', who: 'ravi' } },
    { id: 'threeFlavours', goal: { do: 'flavours', count: 3 } },
    { id: 'workshop', goal: { do: 'build', building: 'workshop' } },
    { id: 'raviPhoto', goal: { do: 'talk', who: 'ravi' }, photo: 'ravi' },
    { id: 'nekjahTree', goal: { do: 'talk', who: 'nekjah' } },
  ],
  [
    { id: 'meilingBack', goal: { do: 'talk', who: 'meiling' } },
    { id: 'clues', goal: { do: 'flags', flags: ['clue1', 'clue2', 'clue3', 'clue4'] } },
    { id: 'solve', goal: { do: 'flags', flags: ['solved'] } },
    { id: 'zulTruth', goal: { do: 'talk', who: 'zul' } },
    { id: 'bridge', goal: { do: 'build', building: 'bridge' } },
    { id: 'meilingPhoto', goal: { do: 'talk', who: 'meiling' }, photo: 'meiling' },
  ],
  [
    { id: 'suriaBack', goal: { do: 'talk', who: 'suria' } },
    { id: 'bearFriend', goal: { do: 'befriendBear' } },
    { id: 'school', goal: { do: 'build', building: 'school' } },
    { id: 'follow', goal: { do: 'flags', flags: ['trail1', 'trail2', 'trail3'] }, rain: true },
    { id: 'suriaPhoto', goal: { do: 'talk', who: 'suria' }, photo: 'suria' },
  ],
  [
    { id: 'paksumatPath', goal: { do: 'talk', who: 'paksumat' } },
    { id: 'boardwalk', goal: { do: 'build', building: 'boardwalk' } },
    { id: 'grove', goal: { do: 'grove' } },
    { id: 'paksumatPhoto', goal: { do: 'talk', who: 'paksumat' }, photo: 'paksumat' },
    { id: 'nekjahReady', goal: { do: 'talk', who: 'nekjah' } },
    { id: 'invite', goal: { do: 'flags', flags: ['invite.kakyam', 'invite.ravi', 'invite.meiling', 'invite.suria', 'invite.zul'] } },
    { id: 'finale', goal: { do: 'flags', flags: ['finale'] } },
    { id: 'choose', goal: { do: 'choose' } },
  ],
];
export const freePlay = chapters.length;
