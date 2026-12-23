import type { Effect } from './audio/audio.ts';
import { createSound } from './audio/audio.ts';
import type { PlantKind } from './data/rules.ts';
import { releaseRules, saveRules } from './data/rules.ts';
import type { Lang, TextKey } from './data/text.ts';
import { setLang, t } from './data/text.ts';
import { view } from './data/view.ts';
import { createKeyboard } from './input/keyboard.ts';
import { createTouch } from './input/touch.ts';
import { createFixedLoop } from './loop.ts';
import type { SceneView } from './render/scene.ts';
import type { Save } from './save/schema.ts';
import { fromSave, toSave } from './save/schema.ts';
import { readSettings, writeSettings } from './save/settings.ts';
import { currentSlot, readSlot, slotNumbers, writeSlot } from './save/slots.ts';
import { endOfDay } from './sim/day.ts';
import { harvest, honeyType } from './sim/honey.ts';
import { openHive } from './sim/minigame.ts';
import { movePlayer } from './sim/movement.ts';
import { plantSeed, waterPlant } from './sim/plants.ts';
import type { Placement, Preview } from './sim/preview.ts';
import { placeHive, previewPlacement } from './sim/preview.ts';
import type { GameState, Hive, Result } from './sim/state.ts';
import { newGame, toSen } from './sim/state.ts';
import { frontTile, hiveInFront, placeInFront, plantInFront } from './sim/targets.ts';
import { advanceClock, todayFor } from './sim/time.ts';
import { button, el, money, whole } from './ui/dom.ts';
import type { Hud, Tool } from './ui/hud.ts';
import { createHud, tools, unlockedPlants } from './ui/hud.ts';
import type { MenuActions } from './ui/menu.ts';
import { openMenu, openSaves, pickSave } from './ui/menu.ts';
import { openMinigame } from './ui/minigame.ts';
import { createPanels } from './ui/panel.ts';
import type { Title } from './ui/title.ts';
import { showTitle } from './ui/title.ts';
import { openBoxPanel, openHivePanel, openSleepPanel } from './ui/yard-panels.ts';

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
  let saveWarned = false;

  const today = () => todayFor(state.clock.day, releaseRules.seasons);
  const freshGame = () => newGame(Math.floor(performance.timeOrigin + performance.now()) % 2 ** 31);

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
        if (free) return enter(freshGame(), free);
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
    facing = { x: 0, z: 1 };
    previous = { ...state.player };
    if (!unlockedPlants(state).includes(plantKind)) plantKind = 'airMata';
  }

  function showNumbers(): void {
    const action = currentAction();
    hud.update({
      state, tool, plantKind, actLabel: action.label, canAct: Boolean(action.run), placement: placement(), preview, raining: false,
    });
  }

  function save(): void {
    if (title) return;
    const saved = writeSlot(storage, slot, toSave(state, settings));
    if (!saved && !saveWarned) hud.toast(t('save.failed'));
    saveWarned = !saved;
  }

  function report(result: Result, effect?: Effect): void {
    if (!result.ok) hud.toast(t(`refuse.${result.reason}`));
    if (!result.ok) sound.play('no');
    else if (effect) sound.play(effect);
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
    const place = placeInFront(state, facing);
    if (place === 'door') return { label: 'act.door', run: () => openSleepPanel(panels, state, sleep) };
    if (place === 'box') return { label: 'act.box', run: () => openBoxPanel(panels, state, today(), () => sound.play('place')) };

    const hive = hiveInFront(state, facing);
    const { x, z } = frontTile(state, facing);
    switch (tool) {
      case 'hand':
        return hive ? { label: 'act.look', run: () => openHivePanel(panels, hive, () => startHarvest(hive)) } : { label: 'act.none' };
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
    const before = { money: state.money, honeyMl: honeyInHives() };
    endOfDay(state, today(), 'slept');
    morning(before, 'slept');
  }

  const honeyInHives = () => state.hives.reduce((sum, hive) => sum + hive.storedMl, 0);

  function morning(before: { money: number; honeyMl: number }, ending: 'slept' | 'midnight'): void {
    const news = t('sleep.morning', {
      day: state.clock.day,
      ml: whole(honeyInHives() - before.honeyMl),
      money: money(toSen(state.money - before.money)),
    });
    hud.toast(ending === 'midnight' ? `${t('sleep.midnight')} ${news}` : news);
    sound.play(state.money > before.money ? 'coin' : 'morning');
    facing = { x: 0, z: 1 };
    previous = { ...state.player };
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
      pages: [],
      slot,
      read: (n) => readSlot(storage, n),
      play(n) {
        const saved = readSlot(storage, n);
        if (saved.kind === 'saved') enter(fromSave(saved.save), n);
      },
      startNew: (n) => enter(freshGame(), n),
      useFile: (file: Save) => enter(fromSave(file), slot),
      exportFile() {
        const url = URL.createObjectURL(new Blob([toSave(state, settings)], { type: 'application/json' }));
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
    if (title || panels.isOpen()) return; // time stops in every panel (PRD 6.1)
    previous = { ...state.player };
    const keys = keyboard.direction();
    const direction = keys.x || keys.z ? keys : touch.direction();
    const length = Math.hypot(direction.x, direction.z);
    if (length > 0) {
      facing = { x: direction.x / length, z: direction.z / length };
      movePlayer(state, direction, seconds);
      sinceStep += seconds;
      if (sinceStep > 0.29) {
        sinceStep = 0;
        sound.play('step');
      }
    }
    const before = { money: state.money, honeyMl: honeyInHives() };
    if (advanceClock(state, seconds, today())) morning(before, 'midnight');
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
    const night = state.clock.minute >= 19 * 60;
    const near = state.hives.map(({ x, z, strength }) => strength / (3 + 3 * Math.hypot(x - state.player.x, z - state.player.z) ** 2));
    sound.surroundings({ night, families: state.story.chapter, hum: night ? 0 : Math.min(1, near.reduce((a, b) => a + b, 0)), river: 0, rain: 0 });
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
    if (panels.isOpen() && !resized) return;
    resized = false;

    const placing = title || panels.isOpen() ? undefined : placement();
    const tile = frontTile(state, facing);
    sinceHud += seconds;
    if (sinceHud >= 1 / view.uiUpdatesPerSecond) {
      sinceHud = 0;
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
      walking: previous.x !== state.player.x || previous.z !== state.player.z,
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
  begin(saved.kind === 'saved' ? fromSave(saved.save) : freshGame());
  openTitle();
  buildHud();
  scene.resize();
  requestAnimationFrame(frame);

  if (import.meta.env.DEV) {
    void import('./ui/debug.ts').then(({ createDebugPanel }) => createDebugPanel(root, {
      skipDay: sleep,
      addMoney: () => { state.money += 100; },
      setSeed: (seed) => { state.seed = state.rng = seed; },
      setHour: (hour) => { state.clock.minute = hour * 60; },
      stats: scene.stats,
    }));
  }
}
