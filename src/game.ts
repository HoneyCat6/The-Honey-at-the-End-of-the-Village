import type { PlantKind } from './data/rules.ts';
import { releaseRules, saveRules } from './data/rules.ts';
import type { TextKey } from './data/text.ts';
import { t } from './data/text.ts';
import { view } from './data/view.ts';
import { createKeyboard } from './input/keyboard.ts';
import { createTouch } from './input/touch.ts';
import { createFixedLoop } from './loop.ts';
import type { SceneView } from './render/scene.ts';
import type { Save, Settings } from './save/schema.ts';
import { fromSave, toSave } from './save/schema.ts';
import { currentSlot, readSlot, writeSlot } from './save/slots.ts';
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
import { el, money, whole } from './ui/dom.ts';
import type { Tool } from './ui/hud.ts';
import { createHud, tools, unlockedPlants } from './ui/hud.ts';
import { openMenu } from './ui/menu.ts';
import { openMinigame } from './ui/minigame.ts';
import { createPanels } from './ui/panel.ts';
import { openBoxPanel, openHivePanel, openSleepPanel } from './ui/yard-panels.ts';

/** What E or the big button would do right now. */
interface Action {
  label: TextKey;
  /** Missing when there is nothing to act on. */
  run?: () => void;
}

/** Connects input, rules, drawing, panels and saves. The rules themselves live in src/sim. */
export function startGame(canvas: HTMLCanvasElement, root: HTMLElement, scene: SceneView): void {
  const panels = createPanels(root);
  const storage = window.localStorage;
  let slot = currentSlot(storage);
  let state: GameState;
  let settings: Settings = { relaxed: false };
  let tool: Tool = 'hand';
  let plantKind: PlantKind = 'airMata';
  let facing = { x: 0, z: 1 };
  let previous = { x: 0, z: 0 };
  let saveWarned = false;

  const today = () => todayFor(state.clock.day, releaseRules.seasons);
  const freshGame = () => newGame(Math.floor(performance.timeOrigin + performance.now()) % 2 ** 31);

  const hud = createHud(root, {
    act: () => currentAction().run?.(),
    menu: showMenu,
    tool: chooseTool,
    plant: (kind) => { plantKind = kind; },
  });

  function begin(next: { state: GameState; settings: Settings }): void {
    ({ state, settings } = next);
    facing = { x: 0, z: 1 };
    previous = { ...state.player };
    if (!unlockedPlants(state).includes(plantKind)) plantKind = 'airMata';
  }

  function save(): void {
    const saved = writeSlot(storage, slot, toSave(state, settings));
    if (!saved && !saveWarned) hud.toast(t('save.failed'));
    saveWarned = !saved;
  }

  function report(result: Result): void {
    if (!result.ok) hud.toast(t(`refuse.${result.reason}`));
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
    if (place === 'box') return { label: 'act.box', run: () => openBoxPanel(panels, state, today()) };

    const hive = hiveInFront(state, facing);
    const { x, z } = frontTile(state, facing);
    switch (tool) {
      case 'hand':
        return hive ? { label: 'act.look', run: () => openHivePanel(panels, hive, () => startHarvest(hive)) } : { label: 'act.none' };
      case 'plant':
        return { label: 'act.plant', run: () => report(plantSeed(state, plantKind, x, z)) };
      case 'hive':
        return { label: 'act.hive', run: () => report(placeHive(state, x, z)) };
      case 'water': {
        const plant = plantInFront(state, facing, today());
        return plant ? { label: 'act.water', run: () => report(waterPlant(state, plant.id)) } : { label: 'act.water' };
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
      else report(result);
    });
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
    facing = { x: 0, z: 1 };
    previous = { ...state.player };
    save();
  }

  function showMenu(): void {
    save();
    openMenu(panels, {
      settings,
      slot,
      read: (n) => readSlot(storage, n),
      play(n) {
        const saved = readSlot(storage, n);
        if (saved.kind !== 'saved') return;
        slot = n;
        begin(fromSave(saved.save));
        save();
        panels.close();
      },
      startNew(n) {
        slot = n;
        begin({ state: freshGame(), settings: { ...settings } });
        save();
        panels.close();
      },
      useFile(file: Save) {
        begin(fromSave(file));
        save();
        panels.close();
      },
      exportFile() {
        const url = URL.createObjectURL(new Blob([toSave(state, settings)], { type: 'application/json' }));
        el('a', { href: url, download: `madu-hujung-kampung-${slot}.json` }).click();
        URL.revokeObjectURL(url);
      },
    });
  }

  const keyboard = createKeyboard({
    act: () => currentAction().run?.(),
    tool: (number) => chooseTool(tools[number - 1]!),
    menu: showMenu,
    enabled: () => !panels.isOpen(),
  });
  const knob = el('div', { className: 'knob' });
  const stick = el('div', { className: 'stick', hidden: true }, knob);
  root.append(stick);
  const touch = createTouch(canvas, stick, knob);

  const loop = createFixedLoop((seconds) => {
    if (panels.isOpen()) return; // time stops in every panel (PRD 6.1)
    previous = { ...state.player };
    const keys = keyboard.direction();
    const direction = keys.x || keys.z ? keys : touch.direction();
    const length = Math.hypot(direction.x, direction.z);
    if (length > 0) {
      facing = { x: direction.x / length, z: direction.z / length };
      movePlayer(state, direction, seconds);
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

  let last = performance.now();
  let sinceHud = Infinity;
  let resized = false;
  let preview: Preview | undefined;
  function frame(now: number): void {
    requestAnimationFrame(frame);
    const seconds = (now - last) / 1000;
    last = now;
    const between = loop(seconds);
    // Time is stopped behind a panel, so drawing the yard again would only drain the battery.
    if (panels.isOpen() && !resized) return;
    resized = false;

    const placing = panels.isOpen() ? undefined : placement();
    const tile = frontTile(state, facing);
    sinceHud += seconds;
    if (sinceHud >= 1 / view.uiUpdatesPerSecond) {
      sinceHud = 0;
      preview = placing && previewPlacement(state, placing, tile.x, tile.z, today());
      const action = currentAction();
      hud.update({ state, tool, plantKind, actLabel: action.label, canAct: Boolean(action.run), placement: placing, preview });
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
    if (document.hidden) save();
    else last = performance.now(); // the game was paused, so skip the time away
  });
  window.addEventListener('pagehide', save);
  window.addEventListener('resize', () => {
    scene.resize();
    resized = true;
  });

  const saved = readSlot(storage, slot);
  begin(saved.kind === 'saved' ? fromSave(saved.save) : { state: freshGame(), settings });
  save();
  if (saved.kind === 'broken') hud.toast(t('save.broken', { n: slot }));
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
