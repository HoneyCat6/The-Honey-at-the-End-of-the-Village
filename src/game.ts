import type { Effect } from './audio/audio.ts';
import { createSound } from './audio/audio.ts';
import type { PlantKind } from './data/rules.ts';
import { plantRules, playerRules, releaseRules, saveRules, visitorRules } from './data/rules.ts';
import type { Lang, TextKey } from './data/text.ts';
import { say, setLang, t } from './data/text.ts';
import type { Line } from './data/story-text.ts';
import { buildingNames, clueText, endingText, invitations, scenes } from './data/story-text.ts';
import type { FlagId, Step } from './data/story.ts';
import { chapters } from './data/story.ts';
import type { NpcId } from './data/village.ts';
import { places } from './data/village.ts';
import { view } from './data/view.ts';
import { createKeyboard } from './input/keyboard.ts';
import { createTouch } from './input/touch.ts';
import { createFixedLoop } from './loop.ts';
import type { SceneView } from './render/scene.ts';
import type { Save } from './save/schema.ts';
import { fromSave, toSave } from './save/schema.ts';
import { readSettings, writeSettings } from './save/settings.ts';
import { currentSlot, readSlot, slotNumbers, writeSlot } from './save/slots.ts';
import type { Night } from './sim/day.ts';
import { newBall, stepBall } from './sim/ball.ts';
import { endOfDay } from './sim/day.ts';
import { countTalk } from './sim/friends.ts';
import { harvest, honeyType } from './sim/honey.ts';
import { openHive } from './sim/minigame.ts';
import { walk } from './sim/movement.ts';
import { plantSeed, removePlant, waterPlant } from './sim/plants.ts';
import type { Placement, Preview } from './sim/preview.ts';
import { placeHive, previewPlacement } from './sim/preview.ts';
import type { GameState, Hive, PlayerLook, Result } from './sim/state.ts';
import { hasFlag, junkLeft, limits, newGame, setFlag } from './sim/state.ts';
import { advanceStory, currentStep, talkTo } from './sim/story.ts';
import { frontTile, hiveInFront, plantInFront, spotInFront } from './sim/targets.ts';
import { advanceClock, seasonTomorrow, todayIn } from './sim/time.ts';
import { fillGuard, geckoAt, isDusk, offerFruit, shineTorch, visitedHive } from './sim/visitors.ts';
import type { Spot } from './sim/world.ts';
import { goalSpots, isGathering, isNight } from './sim/world.ts';
import { playLines } from './ui/dialogue.ts';
import { button, el, money, whole } from './ui/dom.ts';
import type { Hud, Tool } from './ui/hud.ts';
import { createHud, tools, unlockedPlants } from './ui/hud.ts';
import type { MenuActions } from './ui/menu.ts';
import { openMenu, openSaves, pickSave } from './ui/menu.ts';
import { openMinigame } from './ui/minigame.ts';
import { createPanels } from './ui/panel.ts';
import { openBook, openFriends, openNewGame, openPhotos, photoCard } from './ui/pages.ts';
import type { Title } from './ui/title.ts';
import { showTitle } from './ui/title.ts';
import type { Shop } from './ui/village-panels.ts';
import { openEnding, openOrders, openSite, openTalk } from './ui/village-panels.ts';
import { openBoxPanel, openHivePanel, openPlantPanel, openSleepPanel } from './ui/yard-panels.ts';

/** What E or the big button would do right now. */
interface Action {
  label: TextKey;
  /** Missing when there is nothing to act on. */
  run?: () => void;
}

/** Connects input, rules, drawing, panels and saves. The rules themselves live in src/sim. */
export function startGame(canvas: HTMLCanvasElement, root: HTMLElement, scene: SceneView): void {
  const storage = window.localStorage;
  const settings = readSettings(storage);
  const sound = createSound();
  const layer = el('div', { hidden: true });
  root.append(layer);
  const panels = createPanels(root, () => sound.play('page'));
  let slot = currentSlot(storage);
  let state: GameState;
  /** Shown until a game is chosen. While it is there, nothing moves and nothing is saved. */
  let title: Title | undefined;
  let hud: Hud;
  let preview: Preview | undefined;
  let tool: Tool = 'hand';
  let plantKind: PlantKind = 'airMata';
  let facing = { x: 0, z: 1 };
  let previous = { x: 0, z: 0 };
  /** Not saved: the player starts each session standing, and the ball starts each day in its place. */
  let velocity = { x: 0, z: 0 };
  let ball = newBall();
  let previousBall = { ...ball };
  let uses = 0;
  let saveWarned = false;

  /** The day whose dusk warning has been shown. */
  let warnedDay = 0;

  const today = () => todayIn(state, releaseRules.seasons);
  function freshGame(name: string, look: PlayerLook): GameState {
    const fresh = newGame(Math.floor(performance.timeOrigin + performance.now()) % 2 ** 31);
    Object.assign(fresh.player, { name, look });
    return fresh;
  }
  const startNew = (inSlot: number) => openNewGame(panels, (name, look) => {
    enter(freshGame(name, look), inSlot);
    hud.toast(t(window.matchMedia('(pointer: coarse)').matches ? 'help.startTouch' : 'help.start'));
    // Asks the browser not to clear saves when the device is full. It may say no.
    void navigator.storage?.persist?.().catch(() => false);
  });

  function useSettings(): void {
    setLang(settings.lang);
    document.documentElement.lang = settings.lang;
    document.documentElement.style.fontSize = `${settings.textScale * 100}%`;
    canvas.setAttribute('aria-label', t('scene.label'));
    sound.volumes(settings.music, settings.effects);
  }

  function buildHud(): void {
    layer.replaceChildren();
    hud = createHud(layer, {
      act: () => currentAction().run?.(),
      menu: showMenu,
      tool: chooseTool,
      plant: (kind) => { plantKind = kind; },
    });
    hud.show(!title);
    showNumbers();
  }

  function changeSettings(): void {
    useSettings();
    writeSettings(storage, settings);
  }

  function chooseLanguage(lang: Lang): void {
    settings.lang = lang;
    changeSettings();
    buildHud();
    if (title) openTitle();
    else showMenu();
  }

  /** Leaves the title screen, if it is there, and starts playing this game. */
  function enter(next: GameState, inSlot: number): void {
    slot = inSlot;
    title?.hide();
    title = undefined;
    hud.show(true);
    begin(next);
    save();
    if (panels.isOpen()) panels.close();
  }

  const emptySlot = () => slotNumbers.find((n) => readSlot(storage, n).kind === 'empty');

  function openTitle(): void {
    title?.hide();
    const saved = readSlot(storage, slot);
    title = showTitle(root, {
      current: saved.kind === 'saved' ? { day: saved.save.clock.day, money: saved.save.money } : undefined,
      resume: () => enter(state, slot),
      startNew() {
        const free = emptySlot();
        if (free) return startNew(free);
        title?.say(t('title.full'));
        openSaves(panels, menuActions(), panels.close);
      },
      openFile: () => pickSave(root, (file) => {
        const free = emptySlot();
        if (free) return enter(fromSave(file), free);
        panels.open(t('menu.saves'), [
          el('p', {}, t('menu.replaceFile', { day: file.clock.day, money: money(file.money), n: slot })),
          el('div', { className: 'actions' },
            button(t('menu.replace'), () => enter(fromSave(file), slot), 'primary'), button(t('panel.cancel'), panels.close)),
        ]);
      }, () => title?.say(t('menu.badFile'))),
      language: chooseLanguage,
    });
    if (saved.kind === 'broken') title.say(t('save.broken', { n: slot }));
  }

  function begin(next: GameState): void {
    state = next;
    warnedDay = 0;
    standStill();
    if (!unlockedPlants(state).includes(plantKind)) plantKind = 'airMata';
  }

  /** At the door, or wherever a loaded game was saved. */
  function standStill(): void {
    facing = { x: 0, z: 1 };
    previous = { ...state.player };
    velocity = { x: 0, z: 0 };
    ball = newBall();
    previousBall = { ...ball };
  }

  function showNumbers(): void {
    const action = currentAction();
    hud.update({
      state, tool, plantKind, actLabel: action.label, canAct: Boolean(action.run), placement: placement(), preview, raining: today().raining, season: today().season, way: wayToGoal(),
    });
  }

  /** From the player to the nearest place the story needs. */
  function wayToGoal(): { x: number; z: number; distance: number } | undefined {
    const ways = goalSpots(state).map((spot) => {
      const [x, z] = [spot.x - state.player.x, spot.z - state.player.z];
      return { x, z, distance: Math.hypot(x, z) };
    });
    const [nearest] = ways.sort((a, b) => a.distance - b.distance);
    return nearest && nearest.distance > 3 ? nearest : undefined;
  }

  const shop = (): Shop => ({ panels, state, today: today(), report, toast: hud.toast, play: sound.play });

  /** The scene at the end of a story step. */
  function playScene(step: Step): void {
    const { photo } = step;
    sound.play(step.goal.do === 'talk' ? 'talk' : 'good');
    playLines(panels, state, scenes[step.id].lines, () => {
      save();
      if (step.id === 'finale') chooseEnding();
      else if (state.story.step === 0) announceChapter();
    }, () => sound.play('talk'), photo && photoCard(photo));
  }

  /** What a new chapter allows: more room, and often a new kind of plant. */
  function announceChapter(): void {
    const names = unlockedPlants(state).filter((kind) => plantRules[kind].fromChapter === state.story.chapter).map((kind) => t(`plant.${kind}`));
    const { plants, hives } = limits(state);
    hud.toast(names.length > 0 ? t('hud.newSeeds', { names: names.join(', '), plants, hives }) : t('hud.newLimits', { plants, hives }));
  }

  function chooseEnding(): void {
    openEnding(shop(), (ending) => {
      state.story.ending = ending;
      advanceStory(state);
      save();
      sound.play('good');
      const lines: Line[] = [...endingText[ending].lines, ['story', ...endingText.end]];
      playLines(panels, state, lines, sleep, () => sound.play('talk'));
    });
  }

  function talk(id: NpcId): void {
    sound.play('talk');
    const step = currentStep(state);
    if (step?.id === 'choose' && id === 'zul') {
      countTalk(state, id);
      return chooseEnding();
    }
    const invite = `invite.${id}` as FlagId;
    const words = invitations[id];
    if (step?.id === 'invite' && words && !hasFlag(state, invite)) {
      countTalk(state, id);
      setFlag(state, invite);
      return playLines(panels, state, [[id, ...words]], save, () => {});
    }
    const finished = talkTo(state, id);
    if (finished) playScene(finished);
    else openTalk(shop(), id);
  }

  function useSpot(spot: Spot): void {
    switch (spot.kind) {
      case 'door': return openSleepPanel(panels, state, sleep);
      case 'box': return openBoxPanel(panels, state, today(), () => sound.play('place'));
      case 'npc': return talk(spot.id);
      case 'board': return openOrders(shop(), false);
      case 'shed': return openOrders(shop(), true);
      case 'site': return openSite(shop(), spot.id);
      case 'junk': {
        setFlag(state, spot.flag);
        sound.play('dig');
        uses += 1;
        const { length } = junkLeft(state);
        if (length > 0) hud.toast(t('junk.left', { count: length }));
        return;
      }
      case 'clue': {
        setFlag(state, spot.flag);
        sound.play('page');
        return playLines(panels, state, [['player', ...clueText[spot.flag as keyof typeof clueText]]], save, () => {});
      }
      case 'stone': {
        const result = offerFruit(state);
        report(result, 'good');
        if (result.ok) hud.toast(t('bear.eats', { count: state.story.offerings, need: visitorRules.offerings }));
        return;
      }
      case 'bear':
        setFlag(state, spot.flag);
        sound.play('step');
        return hud.toast(t('bear.follow'));
      case 'tree':
        if (!isNight(state)) return hud.toast(t('tree.wait'));
        setFlag(state, 'finale');
    }
  }

  /** A word at dusk about tonight's visitor, so there is time to act (PRD 6.6). */
  function warnAtDusk(): void {
    const hive = visitedHive(state);
    if (warnedDay === state.clock.day || !isDusk(state)) return;
    warnedDay = state.clock.day;
    const coming = seasonTomorrow(state.clock.day, releaseRules.seasons);
    const news = coming ? [t('season.tomorrow', { season: t(`season.${coming}`), about: t(`season.${coming}Info`) })] : [];
    if (state.visitor && hive) {
      const { kind } = state.visitor;
      const ready = kind === 'ants' ? hive.guardDays > 0 : kind === 'bear' && state.story.offeredDay === state.clock.day;
      news.unshift(t(kind === 'gecko' ? 'visitor.gecko' : `visitor.${kind}${ready ? 'Safe' : ''}`, { n: hive.id }));
    }
    if (news.length > 0) hud.toast(news.join(' '));
  }

  function save(): void {
    if (title) return;
    const saved = writeSlot(storage, slot, toSave(state));
    if (!saved && !saveWarned) hud.toast(t('save.failed'));
    saveWarned = !saved;
  }

  function report(result: Result, effect?: Effect): void {
    if (!result.ok) hud.toast(t(`refuse.${result.reason}`));
    if (!result.ok) sound.play('no');
    else if (effect) {
      sound.play(effect);
      uses += 1;
    }
  }

  function chooseTool(next: Tool): void {
    // Choosing the seeds again moves to the next kind, so the keyboard can reach them all.
    if (next === 'plant' && tool === 'plant') {
      const kinds = unlockedPlants(state);
      plantKind = kinds[(kinds.indexOf(plantKind) + 1) % kinds.length]!;
    }
    tool = next;
  }

  function placement(): Placement | undefined {
    if (tool === 'hive') return { what: 'hive' };
    return tool === 'plant' ? { what: 'plant', kind: plantKind } : undefined;
  }

  function currentAction(): Action {
    const spot = spotInFront(state, facing);
    if (spot) return { label: `act.${spot.kind}`, run: () => useSpot(spot) };

    const hive = hiveInFront(state, facing);
    const { x, z } = frontTile(state, facing);
    switch (tool) {
      case 'hand':
        return hand(hive);
      case 'plant':
        return { label: 'act.plant', run: () => report(plantSeed(state, plantKind, x, z), 'plant') };
      case 'hive':
        return { label: 'act.hive', run: () => report(placeHive(state, x, z), 'place') };
      case 'water': {
        const plant = plantInFront(state, facing, today());
        return plant ? { label: 'act.water', run: () => report(waterPlant(state, plant.id), 'water') } : { label: 'act.water' };
      }
      case 'harvest':
        return hive ? { label: 'act.harvest', run: () => startHarvest(hive) } : { label: 'act.harvest' };
    }
  }

  /** The hand looks at things, and shines the torch at a gecko. */
  function hand(hive: Hive | undefined): Action {
    if (hive && geckoAt(state) === hive) {
      return {
        label: 'act.torch',
        run() {
          report(shineTorch(state), 'good');
          hud.toast(t('visitor.geckoGone'));
        },
      };
    }
    if (hive) return { label: 'act.look', run: () => lookAtHive(hive) };
    const plant = plantInFront(state, facing, today());
    if (!plant) return { label: 'act.none' };
    return {
      label: 'act.dig',
      run: () => openPlantPanel(panels, plant, today(), () => {
        panels.close();
        report(removePlant(state, plant.id), 'dig');
      }),
    };
  }

  function lookAtHive(hive: Hive): void {
    setFlag(state, 'hive');
    openHivePanel(panels, state, hive, () => startHarvest(hive), () => {
      report(fillGuard(state, hive.id), 'water');
      lookAtHive(hive);
    });
  }

  function startHarvest(hive: Hive): void {
    if (panels.isOpen()) panels.close();
    // Check first, so nobody plays the minigame for nothing. A dry run changes only the copy.
    const dryRun = harvest(structuredClone(state), hive.id, hive.storedMl, 'A', { confirmed: true });
    if (!dryRun.ok) return report(dryRun);
    openMinigame(panels, openHive(state, settings.relaxed), hive, ({ ml, grade, confirmed }) => {
      if (ml === 0) return hud.toast(t('game.nothing'));
      const type = t(`honey.${honeyType(hive.sources)}`);
      const result = harvest(state, hive.id, ml, grade, { confirmed });
      if (result.ok) hud.toast(t('game.result', { grade, type, ml: whole(ml) }));
      report(result, 'good');
    }, sound.play);
  }

  function sleep(): void {
    if (panels.isOpen()) panels.close();
    morning(endOfDay(state, today(), 'slept'));
  }

  function morning({ ending, madeMl, earned, visit, opened }: Night): void {
    const news = [t('sleep.morning', { day: state.clock.day, ml: whole(madeMl), money: money(earned) })];
    if (ending === 'midnight') news.unshift(t('sleep.midnight'));
    if (visit) {
      const { kind, hiveId, stopped, lostMl } = visit;
      news.push(t(kind === 'gecko' ? 'morning.gecko' : `morning.${kind}${stopped ? 'Stopped' : ''}`, { n: hiveId, ml: whole(lostMl) }));
    }
    if (opened) news.push(t('morning.opened', { name: say(buildingNames[opened]) }));
    hud.toast(news.join(' '));
    sound.play(opened ? 'build' : earned > 0 ? 'coin' : 'morning');
    standStill();
    save();
  }

  function showMenu(): void {
    save();
    openMenu(panels, menuActions());
  }

  function menuActions(): MenuActions {
    return {
      settings,
      settingsChanged: changeSettings,
      language: chooseLanguage,
      pages: title ? [] : [
        { id: 'friends', label: t('friends.title'), open: (back) => openFriends(panels, state, back) },
        { id: 'photos', label: t('photo.title'), open: (back) => openPhotos(panels, state, back) },
        { id: 'book', label: t('book.title'), open: (back) => openBook(panels, state, back) },
      ],
      slot,
      read: (n) => readSlot(storage, n),
      play(n) {
        const saved = readSlot(storage, n);
        if (saved.kind === 'saved') enter(fromSave(saved.save), n);
      },
      startNew,
      useFile: (file: Save) => enter(fromSave(file), slot),
      exportFile() {
        const url = URL.createObjectURL(new Blob([toSave(state)], { type: 'application/json' }));
        el('a', { href: url, download: `madu-hujung-kampung-${slot}.json` }).click();
        URL.revokeObjectURL(url);
      },
    };
  }

  const keyboard = createKeyboard({
    act: () => currentAction().run?.(),
    tool: (number) => chooseTool(tools[number - 1]!),
    menu: showMenu,
    enabled: () => !title && !panels.isOpen(),
  });
  const knob = el('div', { className: 'knob' });
  const stick = el('div', { className: 'stick', hidden: true }, knob);
  root.append(stick);
  const touch = createTouch(canvas, stick, knob);

  let sinceStep = 0;
  const loop = createFixedLoop((seconds) => {
    if (title || panels.isOpen()) { // time stops in every panel (PRD 6.1)
      velocity = { x: 0, z: 0 };
      return;
    }
    previous = { ...state.player };
    previousBall = { ...ball };
    const keys = keyboard.direction();
    const direction = keys.x || keys.z ? keys : touch.direction();
    const length = Math.hypot(direction.x, direction.z);
    if (length > 0) facing = { x: direction.x / length, z: direction.z / length };
    walk(state, velocity, direction, seconds);
    sinceStep += Math.hypot(velocity.x, velocity.z) * seconds * view.stepsPerTile;
    if (sinceStep > 1) {
      sinceStep -= 1;
      sound.play('step');
    }
    if (stepBall(state, ball, velocity, seconds)) sound.play('kick');
    // Time also waits on the last evening, so nobody misses it.
    const night = isGathering(state) ? undefined : advanceClock(state, seconds, today());
    if (night) morning(night);
  });

  /** The hive whose range is shown: one held by finger or mouse, or the nearest one while Q is held. */
  function rangeCentre(): { x: number; z: number } | undefined {
    const held = touch.heldAt();
    const ground = held && scene.groundAt(held.x, held.y);
    if (ground) return state.hives.find((hive) => Math.hypot(hive.x - ground.x, hive.z - ground.z) < 1);
    if (!keyboard.showRange()) return undefined;
    const far = (hive: Hive) => Math.hypot(hive.x - state.player.x, hive.z - state.player.z);
    return [...state.hives].sort((a, b) => far(a) - far(b))[0];
  }

  /** What can be heard here: hives hum louder up close, by day and when strong. */
  function listen(): void {
    const night = isNight(state);
    const { raining } = today();
    const toRiver = Math.max(0, Math.abs(state.player.z - places.river.z) - places.river.depth / 2);
    const near = state.hives.map(({ x, z, strength }) => strength / (3 + 3 * Math.hypot(x - state.player.x, z - state.player.z) ** 2));
    sound.surroundings({ night, families: Math.min(6, state.story.chapter), hum: night ? 0 : Math.min(1, near.reduce((a, b) => a + b, 0)), river: 1 / (1 + (toRiver / 5) ** 2), rain: raining ? 1 : 0 });
  }

  let last = performance.now();
  let sinceHud = Infinity;
  let resized = false;
  function frame(now: number): void {
    requestAnimationFrame(frame);
    const seconds = (now - last) / 1000;
    last = now;
    const between = loop(seconds);
    // Time is stopped behind a panel, so drawing the yard again would only drain the battery.
    // The last night is worth it: the wild bees arrive while people talk.
    if (panels.isOpen() && !resized && !(isGathering(state) && !title)) return;
    resized = false;

    const placing = title || panels.isOpen() ? undefined : placement();
    const tile = frontTile(state, facing);
    sinceHud += seconds;
    if (sinceHud >= 1 / view.uiUpdatesPerSecond) {
      sinceHud = 0;
      if (!title && !panels.isOpen()) {
        const finished = advanceStory(state);
        if (finished) playScene(finished);
        else warnAtDusk();
      }
      preview = placing && previewPlacement(state, placing, tile.x, tile.z, today());
      showNumbers();
      listen();
    }
    scene.render({
      state,
      today: today(),
      player: {
        x: previous.x + (state.player.x - previous.x) * between,
        z: previous.z + (state.player.z - previous.z) * between,
      },
      facing,
      speed: Math.min(1, Math.hypot(velocity.x, velocity.z) / playerRules.speed),
      held: title || tool === 'hand' ? undefined : tool,
      uses,
      ball: {
        ...ball,
        x: previousBall.x + (ball.x - previousBall.x) * between,
        y: previousBall.y + (ball.y - previousBall.y) * between,
        z: previousBall.z + (ball.z - previousBall.z) * between,
      },
      seconds,
      ghost: placing && { ...tile, allowed: !preview?.refusal },
      range: placing ? tile : rangeCentre(),
    });
  }

  // Closing the tab at any moment loses at most this long (F11). A timer, so it also runs in panels.
  window.setInterval(save, saveRules.autosaveSeconds * 1000);
  document.addEventListener('visibilitychange', () => {
    sound.pause(document.hidden);
    if (document.hidden) save();
    else last = performance.now(); // the game was paused, so skip the time away
  });
  window.addEventListener('pagehide', save);
  window.addEventListener('resize', () => {
    scene.resize();
    resized = true;
  });

  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, sound.wake);

  useSettings();
  const saved = readSlot(storage, slot);
  begin(saved.kind === 'saved' ? fromSave(saved.save) : newGame());
  openTitle();
  buildHud();
  scene.resize();
  requestAnimationFrame(frame);

  if (import.meta.env.DEV) {
    void import('./ui/debug.ts').then(({ createDebugPanel }) => createDebugPanel(root, {
      skipDay: sleep,
      addMoney: () => { state.money += 1000; },
      nextStep() {
        const step = currentStep(state);
        if (!step) return;
        if (step.goal.do === 'build') state.buildings.push(step.goal.building);
        const { story } = state;
        if (step.photo) story.photos.push(step.photo);
        story.step += 1;
        if (!chapters[story.chapter]![story.step]) Object.assign(story, { chapter: story.chapter + 1, step: 0 });
      },
      setSeed: (seed) => { state.seed = state.rng = seed; },
      setHour: (hour) => { state.clock.minute = hour * 60; },
      stats: scene.stats,
    }));
  }
}
