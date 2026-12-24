# PRD: Madu Hujung Kampung

A cosy 3D browser game about bringing bees, and people, back to a flooded kampung.

| Field | Value |
|---|---|
| Version | 0.2, 24 December 2026 |
| Owner | Shelly, solo developer working with Claude Code |
| Working title | Madu Hujung Kampung ("The Honey at the End of the Village") |
| Reference game | Dusun Tok Wan, https://dusun-tokwan.integrasolid.com/ |
| Platform | Web (desktop and mobile), installable, playable offline |
| Language | Bahasa Melayu first, English second |
| First release | Prologue and Chapter 1, about 2 to 3 hours of play |

---

## 1. Summary

The player returns to Kampung Hujung Rimba three years after a big flood. The bees are gone, the fruit trees barely fruit, and most families have moved out. One hive survived. Helped by Nek Jah, the player grows flowering plants, raises kelulut (stingless bee) colonies, sells honey, and uses the money to reopen the village one building at a time. Each family that returns brings a photo from the night of the flood, and together the photos explain why the bees left.

**What stays from the reference:** the 3D toon kampung look, the short in-game day, light farming, night-time threats, villagers with friendship levels, and no login.

**What changes:**

| Area | Dusun Tok Wan | Madu Hujung Kampung |
|---|---|---|
| Premise | Tok Wan left you two heirloom durian trees and empty land | Nek Jah is alive, and teaches you to rebuild after a flood |
| Village | Populated from day 1 | Nearly empty at first; you bring people back |
| Product | Durian varieties, by grafting | Honey, whose flavour depends on what you plant near each hive |
| Main decision | Which variety to graft, when to water | Where to place plants and hives, and how much honey to leave for the bees |
| Night threat | Squirrels, monkeys, wild boar, driven off with torch and slingshot | Ants, geckos, and a sun bear you befriend, never hurt |
| Selling | Stall with haggling | Order board with flavour requests and deadlines |
| Mystery | Following Tok Wan's written pages | Rebuilding one night from six families' photos |
| Ending | Appears to close with a village gathering in the valley (from its text; not played) | The wild bees return to the mother tree, then you choose the village's future |

---

## 2. Reference analysis

Method: the live site was opened, played briefly on day 1, and its delivered files inspected on 24 December 2026. Later systems in 2.3 come from its menu and in-game text, not from playing them. "Confirmed" means seen directly in the running page or its files. "Inferred" means it fits the evidence but cannot be proven from outside.

### 2.1 Technology

| Layer | What it uses | Evidence | Status |
|---|---|---|---|
| 3D engine | Three.js r188 on WebGL | Canvas tag reads `three.js r188` | Confirmed |
| Build tool | Vite | Hashed `assets/index-*.js` files; service worker names `vite.config.ts` | Confirmed |
| Language | TypeScript | The build config is TypeScript, so the game code probably is too | Inferred |
| UI framework | None. HTML and CSS panels over the canvas | No React, Vue or Svelte code in the bundle | Confirmed |
| Physics | None; own movement and collision | No known physics library in the bundle | Confirmed (library), inferred (own code) |
| 3D models | Built in code, no model files | No `.glb` files or model loader; nothing extra downloaded | Confirmed |
| Art style | Toon shading in 3 light bands, dark outlines from an enlarged back-face shell | Custom shader code | Confirmed |
| Wind, see-through trees | Shader edits for sway, and for fading trees that hide the player | Custom shader code | Confirmed |
| Icons | 3D items rendered once to small images at start-up | Second off-screen renderer | Confirmed |
| Repeated objects | Instanced meshes | Instancing in shader and scene code | Confirmed |
| Audio | Made live with the Web Audio API, no audio files | Oscillators, noise and a note sequencer; separate day and night music | Confirmed |
| Saving | `localStorage`, versioned with upgrades, 4 profiles, export and import to file | Save keys and menu | Confirmed |
| Offline and install | Web manifest and service worker | `manifest.webmanifest`, `sw.js` | Confirmed |
| Font | Baloo 2, weights 600 and 800, self-hosted | CSS | Confirmed |
| Input | WASD, E, number keys; floating touch joystick | Menu and input code | Confirmed |
| Hosting | Served through Cloudflare, with Cloudflare Web Analytics | Response headers and beacon | Confirmed (exact product unknown) |
| Backend | No game server or account found | Only static files and analytics were requested | Confirmed for the session tested |

### 2.2 Size and performance choices

| Item | Observed |
|---|---|
| JavaScript | 1.13 MB raw, about 349 KB transferred |
| CSS | 33 KB raw, about 9 KB transferred |
| Fonts | 2 files, about 39 KB transferred |
| Starting save | About 2.8 KB |
| Pixel ratio | Capped at 2, lowered in steps when the average falls under about 27 fps |
| Shadow map | 2048 px on desktop, 1536 px on touch devices |

**Main lesson:** with models and sound made in code, the whole game downloads in roughly 400 KB plus the HTML. That is why it opens fast on a phone, and it is the most valuable thing to repeat.

### 2.3 Gameplay systems found

| System | Notes |
|---|---|
| Day cycle | Starts 6:00 am; the player collapses at midnight; sleeping ends the day |
| Seasons | Dry, durian and monsoon, changing price, yield and watering; the dry season shows as 10 days |
| Farming | Till, plant, water, fertilise, graft, collect, deliver |
| Night defence | Torch, slingshot, fences, traps |
| Side activities | Fishing, animals, cooking, stall, workers, house and furniture |
| Social | Six main villagers with hearts, gifts, requests and marriage |
| Story | Guided task list plus a longer mystery about Tok Wan |

The reference is a large game. This PRD does not try to match it in the first release.

### 2.4 Originality rules

- Write all code, dialogue, music, models and icons from scratch. Do not copy from the reference's bundle.
- Do not reuse its characters, place names, title style, task text or exact balance numbers.
- Use a different font and colour palette (section 8).
- Credit the reference as an inspiration in the About screen.

---

## 3. Goals and scope

### 3.1 Goals

| # | Goal | How it is measured |
|---|---|---|
| G1 | A new player understands the loop quickly | 4 of 5 testers sell their first bottle within 20 minutes, without help |
| G2 | Plant placement feels like a real choice | 4 of 5 testers can explain why their honey has its flavour |
| G3 | The story makes people continue | 3 of 5 testers choose to start day 5 in one sitting |
| G4 | Runs on ordinary phones | At least 30 fps on a mid-range Android phone |
| G5 | Opens fast | First download at most 800 KB compressed |

### 3.2 Players

| Player | Wants | Design response |
|---|---|---|
| Casual Malaysian mobile player | Familiar setting, short sessions | A day lasts about 12 minutes; the game saves every night |
| Cosy farming fan | Progress, characters, collecting | Friendship, honey book, village restoration |
| Student or teacher | Something local and informative | Simple true facts about kelulut in the honey book |

### 3.3 Release scope

| Priority | Included |
|---|---|
| **P0, first release** | Movement, day cycle, planting, 3 plants, hives, colony splitting, flavour, harvest minigame, order board, ants, sleep and save, Nek Jah, Kak Yam and Pak Su Mat, Prologue and Chapter 1, touch controls, offline install |
| **P1** | Chapters 2 and 3, 2 more plants, geckos, Ravi, Mei Ling, Zul, seasons, friendship, honey book, English |
| **P2** | Chapters 4 and 5, sun bear, forest zone, Cikgu Suria, finale, both endings, house decoration |
| **Not planned** | Multiplayer, accounts, payments, ads, marriage, fishing, app store release |

---

## 4. Story

### 4.1 Setting

Kampung Hujung Rimba sits between a river and the forest edge. A flood three years ago took the bridge and most of the hives. The school will close unless enough families return. This is story pressure only; the player cannot run out of time.

The finale draws on the Malaysian tradition of wild honeybees nesting in tall tualang trees, and on the "Hitam Manis" legend told by honey hunters. The game invents its own story and treats the tradition with respect.

### 4.2 Characters

| Character | Role | Personality | Arrives | Teaches or unlocks |
|---|---|---|---|---|
| The player | City worker who comes home | Named by the player | Start | n/a |
| Nek Jah | Grandmother, former beekeeper with shaky hands | Stubborn, funny, never says she is lonely | Start | Hives, harvesting |
| Pak Su Mat | Her younger brother, retired honey hunter across the river | Quiet, avoids the topic of the flood | Start, distant | Forest route (Ch. 4) |
| Kak Yam | Runs the warung | Loud, generous, feeds everyone | Ch. 1 | Order board, energy meals |
| Ravi | Carpenter and single father | Careful, makes bad puns | Ch. 2 | Better hives |
| Mei Ling | Packaging designer who moved home | Fast, ambitious, soft-hearted | Ch. 3 | Labels, parcel orders |
| Cikgu Suria | The last teacher at the school | Curious, precise | Ch. 4 | Honey testing, facts |
| Zul | Sells fake honey under the village's name | Charming, cornered by debt | Ch. 3 | Rival, later an ally |
| Si Bulan | Sun bear with a crescent chest mark | Greedy but gentle | Ch. 4 | Leads you to the mother tree |

### 4.3 Chapters

| Chapter | Player goal | Village cost | What reopens | Photo clue | Turn |
|---|---|---|---|---|---|
| Prologue: Pulang | Clean the yard, check the last hive, sell one bottle | Free | Nek Jah's yard | Nek Jah's photo: hives in full bloom | Only one hive is left, and nobody knows how it survived |
| 1: Haif Terakhir | Raise 3 hives | RM80 | Village hall roof and warung | Kak Yam's photo: Pak Su Mat carrying rope uphill in the rain | Nek Jah refuses to talk about him |
| 2: Bunga Balik | Produce 3 different flavours | RM350 | Workshop | Ravi's photo: the mother tree already empty *before* the flood | So the flood did not drive the bees away |
| 3: Madu Palsu | Expose the fake honey and protect the village's name | RM800 | Bridge and packing shed | Mei Ling's photo: cleared land and smoke upstream | The bees had lost their flowers |
| 4: Jejak Bulan | Befriend the bear and follow it in the monsoon | RM1,600 | School and lab | Cikgu Suria's photo: a hive tied high in a tree | Someone moved the last hive to safety |
| 5: Malam Hitam Manis | Replant around the mother tree and gather everyone | RM2,800 | Forest boardwalk | Pak Su Mat's photo: his own rope around that hive | He saved the last hive, and let himself be blamed for three years |

**Finale.** Everyone switches off their lamps and walks to the mother tree. Nek Jah speaks to her brother first. The wild bees arrive.

**Ending choice.** Accept a factory's supply deal, or start a village cooperative. Each has its own epilogue with real benefits and costs, and neither is marked as wrong. Free play continues afterwards.

### 4.4 Tone

Warm, a little funny, never preachy. Dialogue lines are at most 90 characters. The flood is remembered, not shown. No deaths occur on screen.

Sample lines, original to this game:

| Speaker | Line |
|---|---|
| Nek Jah | "Lebah tak suka orang gopoh. Nek pun sama." |
| Kak Yam | "Duduk dulu. Orang lapar tak boleh fikir pasal lebah." |
| Pak Su Mat | "Sungai dah surut. Saya je yang belum." |

---

## 5. Core loop

```
Morning  check hives, plant, water
   |
Midday   harvest ripe honey, bottle it
   |
Evening  fill orders, talk to villagers, repair buildings
   |
Night    protect hives, or go to bed early
   |
Sleep    bees make honey, plants grow, game saves
```

| Time scale | Player thinks about |
|---|---|
| One minute | Do I have energy for one more plant? |
| One day | Which hive is ready, and which order pays best? |
| One season | What should I plant before the monsoon? |
| Whole game | Who comes back next, and what happened that night? |

---

## 6. Game systems

All numbers are starting values. They live in one data file so they can be changed without touching the logic.

### 6.0 Starting conditions

| Item | Value |
|---|---|
| Money | RM50 |
| Hive | 1, at strength 2, holding 150 ml so the first bottle can be sold on day 1 |
| Plants in bloom | 1 air mata pengantin and 2 belimbing buluh, within range |

### 6.1 Time, energy and seasons

| Rule | Value |
|---|---|
| Playable day | 6:00 am to midnight |
| Speed | 1 real second = 1.5 game minutes, so a full day is 12 minutes |
| Time stops | In menus, dialogue and minigames |
| Midnight | The player falls asleep, is carried home, and wakes with 70% energy |
| Energy | 100. Dig 4, plant 2, water 2, harvest 6. Walking is free |
| At 0 energy | Walking and talking still work; tool actions do not |

| Season (8 days each, P1) | Nectar | Honey price | Effect |
|---|---|---|---|
| Kemarau (dry) | x1.0 | x1.0 | Plants need water every day |
| Musim Bunga (bloom) | x1.25 | x0.9 | Plants need water every second day |
| Tengkujuh (monsoon) | x0.6 | x1.35 | Rain waters everything; bees fly less |

The first release stays in Kemarau with no season change.

### 6.2 Plants

| Plant | Cost | Days to bloom | Nectar per day | Flavour | Available |
|---|---|---|---|---|---|
| Air mata pengantin (coral vine) | RM8 | 2 | 2 | Wangi (floral) | Start |
| Belimbing buluh | RM20 | 3 | 3 | Masam (sour) | Start |
| Rambutan | RM35 | 4 | 4 | Manis (sweet) | Ch. 1 |
| Gelam | RM60 | 5 | 6 | Pahit (bitter) | Ch. 2 |
| Senduduk | RM30 | 3 | 3 | Kelat (astringent) | Ch. 3 |

- Plants stay after blooming and give nectar every day they are watered.
- A dry plant gives no nectar that day. It never dies.
- Each plant uses one tile.

### 6.3 Hives and honey

| Rule | Value |
|---|---|
| Foraging range | 5 tiles around the hive |
| Colony strength | 1 to 5; the first hive starts at 2 |
| Nectar a hive can use per day | 4 x strength |
| Conversion | 1 nectar = 10 ml honey |
| Storage | 100 ml x strength |
| Growth | +0.25 strength on a day when at least 70% of capacity is filled |
| Overlapping hives | Share nectar in proportion to strength |
| New hive | RM40, needs a colony of strength 3 or more, which loses 1 strength. Available from the start; the new hive begins at strength 1 |
| Bottle size | 100 ml; leftover honey carries over to the next bottle of the same type and grade |

**Leave some for the bees.** Taking up to 70% of a hive's honey in one day is safe, however many harvests it takes. Taking more gives extra income now but costs 1 strength.

**Honey type** depends on where the nectar came from:

| Type | Condition | Price multiplier |
|---|---|---|
| Single flower, for example "Madu Rambutan" | One plant gives 60% or more | x1.15 |
| Madu Rimba | 3 or more plants, none above 45% | x1.25 |
| Campur (mixed) | Anything else | x1.0 |

**Worked example.** A strength 3 hive can use 12 nectar. In range are 2 rambutan (8), 1 belimbing buluh (3) and 1 air mata pengantin (2), giving 13. The hive fills its 12 and makes 120 ml. Rambutan supplied 8 of 13, or 62%, so the honey is Madu Rambutan.

**Feedback.** Holding a plant or hive shows the foraging circle, the nectar in range and the predicted honey type *before* it is placed. This is required for goal G2.

### 6.4 Harvest minigame

The hive opens to show honey pots and brood. The player moves a suction nozzle over ripe pots for 20 seconds.

| Result | Condition | Grade |
|---|---|---|
| Clean | No brood touched | A |
| Careful | 1 touch | B |
| Messy | 2 or more touches | C |

- Works with mouse, touch or arrow keys.
- "Relaxed mode" in settings removes the timer.
- The hive has 10 honey pots, each holding a tenth of the honey, and 4 brood cells. The warning appears when the safe 70% is taken, and time stops while the player decides.
- Leaving early keeps the pots emptied so far and the grade earned so far.
- Skipping the minigame takes the safe 70% and gives grade B. Nobody is locked out by motor skill.

### 6.5 Selling

| Grade | Base price per bottle |
|---|---|
| A | RM28 |
| B | RM22 |
| C | RM16 |

Price = base x honey type x season.

| Channel | Available | Rule |
|---|---|---|
| Collection box | Start | Sells anything overnight at the normal price |
| Order board | Ch. 1 | 3 open orders; each asks for a type, grade (or better) and quantity in 2 to 4 days; pays 25% extra |
| Parcels | After the bridge opens | Larger orders, 5 to 8 bottles, packed at the shed and paid the next day with the same 25% extra |

Orders only ask for honey that the player's own plants could make. One new order arrives each morning.

Missing an order has no penalty beyond losing the bonus.

### 6.6 Night threats

| Visitor | From | What it does | Player response |
|---|---|---|---|
| Ants | Ch. 1 | Eat up to 20% of one hive's stored honey | Fill the water guard on the hive stand, RM5, lasts 5 days |
| Gecko | Ch. 2 | Lowers growth for one day | Shine the torch until it leaves |
| Si Bulan the bear | Ch. 4 | Opens one strong hive | Leave fruit at the forest edge; 5 offerings make friends |

Threats appear on at most one night in three, in every chapter. Each morning decides who comes that night, so the warning and the placement preview are always right. A warning is shown at dusk. The bear can never be harmed, and it never harms the player.

### 6.7 Friendship and village restoration

| System | Rule |
|---|---|
| Friendship | 5 levels. One talk and one gift per day count. Requests give the most |
| Rewards | New dialogue, a recipe or tool, and the family's photo |
| Restoration | Pay the cost, wait one night, then see the building reopen |
| Visible change | Every reopened building adds lights, sounds, people and flowers to the village |

**Friendship.** Levels start at 5, 15, 30, 50 and 75 points. A talk gives 1, a gift bottle 3, a favourite honey 5 and an order 6. From level 3 each friend helps out:

| Friend | Help |
|---|---|
| Nek Jah | Watering uses 1 energy |
| Kak Yam | Meals give 20 more energy |
| Ravi | New hives cost RM10 less |
| Mei Ling | RM1 more for every bottle in the box |
| Cikgu Suria | Harvesting uses 2 less energy |
| Pak Su Mat | Digging uses 2 less energy |
| Zul | Free fruit |

**Village shops.**

| Where | What |
|---|---|
| Warung | One meal a day, RM6 for 40 energy. Fruit for the bear, RM4, from Chapter 4 |
| Workshop | Watering cans that also water 1 (RM60) or 2 (RM250) tiles around, a honey box with 50% more storage (RM60 a hive), 5 yard decorations |

**The clearing.** In Chapter 5, 8 plants must be in bloom around the mother tree. Up to 16 fit there, and they do not count towards the yard's limit. Plants can be dug up to make room, but nothing is paid back.

### 6.8 Pacing check

A small simulation ran the rules above from day 1, including seasons, with the player buying plants and hives whenever affordable. Senduduk, orders, threats and side activities were left out, so treat it as a first estimate. With seasons switched off, as in the first release, Chapter 1 is paid on day 21, 13 and 11.

| Player type | Ch. 1 paid | Ch. 2 | Ch. 3 | Ch. 4 | Ch. 5 | Total at 12 min per day |
|---|---|---|---|---|---|---|
| Careless (60% yield, RM20 a bottle) | Day 22 | 33 | 47 | 61 | 78 | 15.6 h |
| Average (80%, RM26) | Day 12 | 23 | 32 | 41 | 51 | 10.2 h |
| Skilled (95%, RM32) | Day 11 | 21 | 28 | 34 | 42 | 8.4 h |

The table above is the first estimate, made before the rules existed and with Chapter 1 at RM120. `npm run balance` now plays the real rules and is the current reference.

Target: the average player finishes Chapter 1 between day 10 and day 14. Keep this simulation in the repository and rerun it whenever a number changes.

| Limit by chapter | Prologue and Ch. 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Plant tiles | 12 | 20 | 30 | 40 | 50 |
| Hives | 3 | 5 | 8 | 11 | 14 |

---

### 6.9 End-of-day order

Sleeping, or falling asleep at midnight, runs these steps in this exact order. The code and tests must follow it.

| Step | What happens |
|---|---|
| 1 | Each blooming, watered plant makes its nectar, multiplied by the season |
| 2 | Each plant's nectar is split between the hives in range, in proportion to strength |
| 3 | Each hive uses nectar up to its capacity. Extra is lost. If there is extra, every source is scaled down equally |
| 4 | Nectar becomes honey, up to the storage limit. Sources are added to the hive's record |
| 5 | Hives that filled 70% or more of their capacity grow |
| 6 | Night visitors act |
| 7 | The collection box is sold, and yesterday's parcels are paid |
| 8 | Plants age by one day, watering resets, today's harvest count resets, water guards lose one day, order deadlines drop by one |
| 9 | Day goes up by one, time is 6:00, energy resets, a paid building opens, a new order arrives, tonight's visitor is chosen, the game saves |

| Detail | Rule |
|---|---|
| Range | Straight-line distance between tile centres, 5.0 or less |
| Strength in formulas | Rounded down, so 2.75 counts as 2; growth keeps the fraction |
| Lowest strength | 1 |
| Honey type | Decided at harvest from all sources stored since the hive was last emptied; a partial harvest reduces each source equally |

## 7. Controls and interface

| Action | Keyboard | Touch |
|---|---|---|
| Move | WASD or arrows | Floating joystick, left half |
| Act or talk | E or Space | Large button, bottom right |
| Choose tool | 1 to 5 | Tap the tool bar |
| Show foraging range | Hold Q | Hold on a hive |
| Menu | Esc | Menu icon |

| Screen | Contents |
|---|---|
| Title | Continue, new game, open save file, language, install |
| In-game display | Day and time, money, energy, tool bar, current task |
| Hive panel | Strength, stored honey, nectar sources, honey type |
| Order board | Open orders, stock match, days left |
| Photo wall | Six frames, filled as families return |
| Honey book | Types discovered, true facts about kelulut |
| Menu | Friends, settings, save slots, export and import, About |

**Accessibility**

- Text contrast of at least 4.5:1, and a text size setting.
- Colour is never the only signal; each flavour also has a shape icon.
- Reduced motion follows the device setting.
- Music and effects have separate volumes.
- Panels work fully by keyboard, and touch targets are at least 44 px.

---

## 8. Art and sound

| Element | Direction |
|---|---|
| Look | Low-poly toon: 3 light bands and warm dark-brown outlines |
| Palette | Honey amber `#E9A23B`, forest teal `#1F5F5B`, hibiscus `#D9485F`, rice cream `#FBF3DF`, bark `#3B2A20` |
| Mood change | The village starts muted and slightly grey; colour returns with each family |
| Font | Fredoka, self-hosted |
| Camera | Third person, raised angle; trees fade when they hide the player |
| Bees | Small instanced dots with simple flight paths between real plants and hives, so foraging is visible |
| Models | Built in code from basic shapes |
| People | Big heads with eyes, brows, cheeks and a smile, softly shaded. Arms, legs and heads move; the chosen tool is in the player's hand; villagers breathe, blink, look around and wave once when the player comes near |
| Living world | Wind in the trees and grass, plants that lean away from the player, a flowing river, cloud shadows, butterflies by day, fireflies at night, rings where rain lands. All of it stands still with reduced motion |
| Hens | Nek Jah's hens come back one by one after the Prologue. They only wander about |
| Music | Generated in code. A few notes in the Prologue, with one instrument added per returning family |
| Effects | Hive hum rises with colony strength; rain, river, footsteps, coins |

The growing music and returning colour are the game's signature. They cost little and carry the theme.

---

## 9. Technical design

### 9.1 Stack

| Layer | Choice | Reason |
|---|---|---|
| Language | TypeScript, strict mode | Catches mistakes in game data and save files |
| 3D | Three.js, version pinned | Proven by the reference for this exact style |
| Build | Vite | Fast, simple static output |
| UI | HTML and CSS, no framework | Small download; readable, accessible text |
| Audio | Web Audio API | No audio files needed |
| Save | `localStorage` | Saves are a few KB; no server required |
| Save checking | Valibot | Small library for validating imported files |
| Offline | `vite-plugin-pwa` | Avoids hand-writing a service worker |
| Unit tests | Vitest | Works directly with Vite |
| Browser tests | Playwright | Checks real play on desktop and mobile sizes |
| Hosting | GitHub Pages, deployed by GitHub Actions | Code and hosting in one account, one thing to maintain |

Movement and the rattan ball use a few rules in `src/sim/movement.ts` and `src/sim/ball.ts`. Trunks and people are round, buildings are boxes, and whatever is in the way pushes the player sideways, so nobody sticks.

Not needed: a physics engine, React, a database or a login.

### 9.2 Architecture

The rules must run without any graphics. That makes them testable and lets the balance simulation use the real game code.

```
src/
  sim/        pure rules, no Three.js or DOM imports
    state.ts  time.ts  plants.ts  hives.ts  honey.ts
    orders.ts threats.ts  story.ts  rng.ts
  data/       plants, prices, orders, chapters, dialogue (ms, en)
  render/     scene, toon material, outlines, models, bees, camera
  ui/         hud, panels, dialogue, minigame
  audio/      music, effects
  input/      keyboard, touch
  save/       schema, migrations, slots, import and export
  main.ts     game loop
tools/
  balance.ts  pacing simulation (section 6.8)
tests/
```

| Rule | Detail |
|---|---|
| Game loop | Fixed 30 updates per second for rules; drawing runs at screen speed |
| Randomness | One seeded generator stored in the save, so bugs can be repeated |
| Data flow | Input makes commands, commands change state, rendering and UI only read state |
| Background tab | The game pauses and saves |

### 9.3 Save format

```ts
interface SaveV1 {
  version: 1;
  seed: number;
  rng: number;
  player: { name: string; x: number; z: number; energy: number };
  clock: { day: number; minute: number };
  money: number;
  plants: { id: number; kind: PlantKind; x: number; z: number;
            age: number; watered: boolean }[];
  hives: { id: number; x: number; z: number; strength: number;
           storedMl: number; takenTodayMl: number; sources: Partial<Record<PlantKind, number>>;
           guardDays: number }[];
  bottles: { type: HoneyType; grade: 'A' | 'B' | 'C'; count: number }[];
  leftovers: { type: HoneyType; grade: 'A' | 'B' | 'C'; ml: number }[];
  box: { type: HoneyType; grade: 'A' | 'B' | 'C'; count: number }[];
  orders: Order[];
  friends: Record<NpcId, { points: number; talkedDay: number; giftDay: number }>;
  story: { chapter: number; step: number; photos: NpcId[] };
  buildings: BuildingId[];
  settings: { lang: 'ms' | 'en'; relaxed: boolean; textScale: number };
}
```

- This is the full format for the first release. M2 saves only what exists so far (no name, friends, orders, guards, buildings, photos, language or text size), also as version 1. M5 adds the rest with a new version and an upgrade.
- Three slots. Saves on sleep, on tab hide, and every 60 seconds.
- Every format change gets a version number and an upgrade function.
- The previous save is kept as a backup before any upgrade.

**Version 2** (M5) is the current format. It adds the player's look, all fields above that M2 left out, tonight's visitor, story flags, the ending, shop items and totals. Settings moved out of the save to the device. `src/save/schema.ts` is the exact definition, and `tests/unit/save/version-1.json` is a real old save used to test the upgrade.

### 9.4 Performance budget

| Item | Limit |
|---|---|
| First download, compressed | 800 KB |
| Playable on 4G | 5 seconds |
| Frame rate | 60 fps on a laptop, 30 fps on a mid-range phone |
| Draw calls | 150 |
| Triangles in view | 250,000 |
| Bees drawn | 300, in one instanced mesh |
| Pixel ratio | At most 2, lowered automatically when slow |

### 9.5 Security and privacy

| Risk | Control |
|---|---|
| Harmful or broken imported save | 200 KB limit, JSON only, checked against the schema, rejected with a clear message |
| Script injection through the player name | Shown with `textContent` only, 20 characters maximum |
| Third-party scripts | None; enforced by a Content Security Policy in a `<meta>` tag, because GitHub Pages cannot set custom headers |
| Vulnerable packages | Lockfile, `npm audit` in the build, few dependencies |
| Personal data | None collected. If analytics are added, use a cookie-free tool and say so in About |

Save editing by players is acceptable, as this is a single-player game.

---

## 10. Requirements and acceptance tests

### P0

| ID | Requirement | Accepted when |
|---|---|---|
| F1 | Movement and camera | The player walks everywhere in the yard, never passes through buildings, and is never hidden by a tree |
| F2 | Clock and sleep | A day takes 12 minutes (within 5 seconds) with no menus open; sleep starts the next day at 6:00 |
| F3 | Planting and watering | A plant blooms after its listed days; an unwatered plant gives no nectar that day |
| F4 | Honey production | The worked example in 6.3 gives exactly 120 ml of Madu Rambutan |
| F5 | Placement preview | Range, nectar and honey type appear before placing, and match the next morning's result if nothing else changes |
| F6 | Harvest | All three grades are reachable; skip and relaxed mode work |
| F7 | Over-harvest | Taking more than 70% lowers strength by 1, with a warning first |
| F8 | Selling | Price follows 6.5; an order adds 25% |
| F9 | Ants | A filled water guard always blocks them |
| F10 | Story | Prologue and Chapter 1 can be finished from a new save without getting stuck |
| F11 | Saving | Closing the tab at any moment loses at most 60 seconds |
| F12 | Import | A damaged or oversized file is refused and the current save is untouched |
| F13 | Touch | Chapter 1 can be finished on a 360 px wide phone |
| F14 | Offline | After one visit, the game starts with the network off |
| F16 | Colony splitting | Creates a strength 1 hive and lowers the parent by 1 |

### P1 and P2

| ID | Requirement | Accepted when |
|---|---|---|
| F15 | Seasons | Multipliers match 6.1 and are announced one day ahead |
| F17 | English | Every string is translated; the build fails if a key is missing |
| F18 | Fake honey case | The player can solve it from clues, with unlimited tries |
| F19 | Sun bear | Five offerings make friends; no action can hurt it |
| F20 | Endings | Both can be reached, and free play continues |

---

## 11. Milestones

Build in this order. Do not start a milestone until the previous exit test passes. Prompts for each one are in Appendix A.

| # | Build | Who does what | Exit test |
|---|---|---|---|
| M0 | Project setup, tests, automatic deploy | Claude Code builds; Shelly creates the GitHub repository and turns on Pages | An empty scene is live at a public link |
| M1 | Rules only: time, plants, hives, honey, prices | Claude Code | F3, F4, F7 and F8 pass as unit tests; the pacing simulation runs |
| M2 | Grey-box game: movement, planting, hives, harvest, sleep, save | Claude Code builds; Shelly plays 3 days on her own phone | F1, F2, F5, F6, F11 and F12 pass using plain shapes |
| M3 | **Fun check** | Shelly watches 5 friends play, without helping them | 3 of 5 want to continue. If not, change the rules before making art |
| M4a | Toon look, models, bees | Claude Code builds; Shelly approves screenshots | Section 9.4 budget met on a real phone |
| M4b | Interface, sound, touch, offline | Claude Code builds; Shelly checks on a phone | F13 and F14 pass, using the game so far |
| M5 | Prologue, Chapter 1, order board, ants | Claude Code builds; Shelly edits every line of dialogue | F1 to F14 and F16 pass. **First public release** |
| M6 | P1 features | Plan again after the release | F15, F17 and F18 pass |
| M7 | P2 features | Plan again after M6 | F19 and F20 pass; full playthrough completed |

**If the work becomes too much,** cut in this order. The story and the honey puzzle still work without them.

| Cut | Replace with |
|---|---|
| 1. Ants | Peaceful nights until Chapter 2 |
| 2. Order board | Collection box only |
| 3. Generated music | Hive hum and effects only |

Never cut the placement preview, saving or touch controls.

---

## 12. Risks

| Risk | Impact | Response |
|---|---|---|
| Scope grows towards the size of the reference | High | P0 list is fixed; new ideas go to P1 or later |
| One person carries everything | High | Small milestones, the cut list in section 11, and a playable public link from M0 |
| Code that works but Shelly cannot explain | Medium | Claude Code explains each milestone in plain words before it is merged |
| Players do not understand flavour and range | High | Placement preview; tested at M3 |
| Feels like a copy | Medium | Section 2.4, a different palette, and village restoration as the hook |
| Modelling in code is slow | Medium | Build a small kit of reusable parts first; fall back to compressed `.glb` files if needed |
| Phone performance | Medium | Test on a real phone from M2 |
| Browser clears saved data | Medium | Remind players to export; request persistent storage |
| Culture shown inaccurately | Medium | Have a kelulut keeper or a relative from a kampung read the script |

---

## 13. Decisions

| # | Question | Answer | Status |
|---|---|---|---|
| 1 | Theme | Kelulut honey | Decided |
| 2 | Team | Solo, with Claude Code | Decided |
| 3 | Final title | Madu Hujung Kampung | Default |
| 4 | Player character | One design with choice of hair, clothes and tudung | Default |
| 5 | Dialogue style | Standard conversational Malay, light northern flavour for Pak Su Mat | Default |
| 6 | Free or paid | Free, no ads | Default |
| 7 | New hives in Chapter 1 | Colony splitting is available from the start | Decided |
| 8 | Honey left after bottling | Kept separately for each type and grade | Decided |
| 9 | Safe harvest of 70% | Counts per hive per day | Default |
| 10 | Chapter 1 cost | RM80, lowered from RM120 so the average player can finish by day 14. Check again at M3 | Default |
| 11 | Fun check (M3) | Skipped for now, so the whole game could be built first. Still worth doing with 5 friends before telling many people about it | Decided |
| 12 | Settings | Language, relaxed mode, text size and volumes belong to the device, not to one save | Default |
| 13 | Packages for M4b | `vite-plugin-pwa` for offline play and the Fredoka font. Together about 35 KB more to download | Default |
| 14 | Seasons | On from day 1. It rains during the step where the player follows Si Bulan, so nobody waits for the monsoon | Default |
| 15 | M5 to M7 built together | They share one story engine and one save format, so they were built on one branch. The first public release can be the whole game | Default |
| 16 | Chapter 1 pacing | Average player: day 14 buying cheap plants first, day 16 to 17 buying the best first. Target is day 10 to 14. Four single changes were tried and moved it by a day at most, so numbers were left alone until people have played | Default |
| 17 | Living world | Smooth walking, solid people, a ball to kick, moving figures, hens, wind and water. Only for feeling: no price, honey, dialogue or save changes. The ball's place is not saved. Plants and hives can still be walked through, so a full yard never blocks the way | Default |
| 18 | Look and feel references | Irfan sent three pictures of Dusun Tok Wan as references. Only general qualities were used (big heads with readable faces, winding lanes with a darker rim, layered trees, a slightly lower camera). No character, building, sign or clothing design was copied (2.4) | Default |

Defaults apply unless changed. None of them blocks M0 to M3.

---

## Appendix A: Claude Code prompts

Keep `PRD.md` and `CLAUDE.md` in the project's top folder. Use one fresh session per prompt.

**M0**

> Read PRD.md sections 9 and 11, then do milestone M0. Set up Vite, strict TypeScript, Vitest, Playwright and the npm scripts listed in CLAUDE.md. Show an empty Three.js scene with a ground plane. Add a GitHub Actions workflow that runs `npm run check` and deploys to GitHub Pages. Tell me exactly which GitHub settings I must change myself.

**M1**

> Read PRD.md sections 6 and 9.2, then do milestone M1. Rules only, no graphics. Follow the end-of-day order in 6.9. Write the tests for F3, F4, F7 and F8 first, including the worked example in 6.3. Then write `tools/balance.ts` using the real rules, print the same table as section 6.8, and explain any difference larger than 3 days.

**M2**

> Read PRD.md sections 5 to 7 and 9, then do milestone M2 with plain boxes and cylinders, no art. Include a simple touch joystick so I can test on my phone. Show the placement preview from 6.3. Add a debug panel, only in development builds, that can skip a day, add money and set the seed. Finish with F1, F2, F5, F6, F11 and F12 passing.

**M3 changes, after testing with friends**

> Here are my playtest notes: [paste notes]. Group the problems by cause. Suggest at most three rule changes, largest effect first, and show how each one changes the output of `npm run balance`. Do not change code until I choose.

**M4a**

> Read PRD.md sections 8 and 9.4, then do milestone M4a. Build the toon material and outlines first, on one hive and one plant, and show me a screenshot before making anything else. After I approve, build a small kit of reusable parts and make the rest of the yard from it. Report draw calls, triangles and download size at the end.

**M4b**

> Read PRD.md sections 7 and 8, then do milestone M4b: the final interface, settings, sound, touch controls, install and offline support. Test at 360 px wide and on desktop. Finish with F13 and F14 passing for the game as it is now.

**M5**

> Read PRD.md sections 4, 6.5 to 6.7 and 10, then plan milestone M5 and show me the plan first. Build it in three parts, with a commit after each: story engine and Prologue, order board and ants, then Chapter 1. Put all dialogue in `src/data` so I can edit it. Finish by playing from a new save to the end of Chapter 1 in an automated test.

## Appendix B: Sources for real-world details

| Detail used | Source |
|---|---|
| *Heterotrigona itama* is widely kept and mostly forages close to its hive | Basari et al., 2018, *Insects*, https://pmc.ncbi.nlm.nih.gov/articles/PMC6315735 |
| Colonies can be split into new ones | Jailani et al., 2019, https://agris.fao.org/search/es/records/647480e22d3f560f80b18c74 |
| Gelam, belimbing buluh and senduduk suit kelulut | Razali, UiTM, 2025, https://ir.uitm.edu.my/id/eprint/110290 |
| Air mata pengantin suits kelulut; bees forage less in rain | The Star, 27 June 2026, https://www.thestar.com.my/metro/metro-news/2026/06/27/kelulut-care-goes-beyond-honey-harvests |
| Wild honeybees nest in tualang trees; Hitam Manis legend | https://blueplanetbiomes.org/tualang.php |

Prices, growth speeds, yields and the harvest minigame are invented for play and are not farming advice.
