'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Screen, Cell, type PaletteMode } from '@/src/game/screen';
import { Game } from '@/src/game/engine';
import { PALETTE, TOOLS, DAY_PACES, type DayPace } from '@/src/game/constants';
import { computeFrame, drawFrame, shakeOffset, frameDirtyRect, stepOffset, WipeClock, type OutCell } from '@/src/game/enhanced';
import * as classicRender from '@/src/game/classic/render';
import { usesClassicWorld, classicMask, unionRect, blitClassic } from '@/src/game/classic/composite';
import { drawPixelWorld, loadPixelAtlas, pixelPick, pixelView, type PixelAtlas, type PixelPalette, type PixelView } from '@/src/game/pixel/render';
import type { PixelWorld } from '@/src/game/pixel/sprites';

/** World art: the Glade 8×8 pixel pack (in either palette) or the ASCII looks. */
type WorldArt = 'ascii' | PixelPalette;
const WORLD_ART_KEY = 'glade-world-art';
function readWorldArt(): WorldArt {
  try {
    const v = window.localStorage.getItem(WORLD_ART_KEY);
    if (v === 'ascii' || v === 'isotope' || v === 'zx') return v;
  } catch {
    // storage unavailable
  }
  return 'isotope';
}
import { HeldDirections, type HeldContext } from '@/src/game/held';
import { FARM_SYMBOLS } from '@/src/game/farm-symbols';
import { isCompact } from '@/src/game/compact';
import {
  chooseGrid,
  wantsTouchLayout,
  dirToward,
  dpadDirection,
  firstStep,
  lineHeight,
  REPEAT_DELAY_MS,
  REPEAT_MS,
  type Dir,
} from '@/src/game/viewport';
import GameMenu, { type MenuClose, type MenuItem, type MenuSection } from './GameMenu';
import CloudSavesModal from './CloudSavesModal';
import { useFirebaseCloud } from './FirebaseProvider';
import type { SaveSlot } from '@/src/game/save';
import { PIXEL_ICONS, bitmapToBoxShadow, toolIconId, type ToolbarIconId } from '@/src/game/toolbarIcons';
import {
  TEXT_SCALES,
  readTextScale,
  readHighContrast,
  readKeyBindings,
  resolveKeyBinding,
  type TextScale,
  type KeyBindings,
} from '@/src/game/accessibility';
import { defaultAssist, readAssistSettings, type AssistSettings } from '@/src/game/progression';
import { isMusicEnabled, isSfxEnabled, loadMusicPreference, loadSfxPreference, stopAmbientAudio, unlockAudio } from '@/src/game/audio';

const FARM_FONT = '"GLADE Farm Symbols"';
const FONT = `"HRVSTMN Mono", ${FARM_FONT}, "DejaVu Sans Mono", ui-monospace, Menlo, Consolas, monospace`;
/** Pixelify Sans, for the large HUD headings (the same face as the toolbar and menu). */
const DISPLAY_FONT = `"HRVSTMN Display", ${FONT}`;

const ICON_SHADOWS: Record<ToolbarIconId, string> = Object.fromEntries(
  (Object.entries(PIXEL_ICONS) as [ToolbarIconId, readonly string[]][]).map(([id, map]) => [
    id,
    bitmapToBoxShadow(map, 2),
  ]),
) as Record<ToolbarIconId, string>;

function PixelIcon({ icon, className = '' }: { icon: ToolbarIconId; className?: string }) {
  return (
    <span className={`game-icon ${className}`.trim()} aria-hidden="true">
      <span className="game-icon-px" style={{ boxShadow: ICON_SHADOWS[icon] }} />
    </span>
  );
}

// Desktop toolbar: the everyday actions in two groups; everything else lives in the menu.
const TOOLBAR = [
  [
    ['space', 'SPACE', 'USE TOOL', 'Use equipped tool (Space)', 'hoe'],
    ['x', 'X', 'ACT', 'Interact or examine (X)', 'act'],
    ['tab', 'TAB', 'TOOL', 'Cycle equipped tool (Tab)', 'swap'],
  ],
  [
    ['i', 'I', 'BAG', 'Open rucksack (I)', 'bag'],
    ['y', 'Y', 'TODAY', "Today's plan & weather (Y)", 'today'],
    ['r', 'R', 'NOTES', 'Villager notes (R)', 'notes'],
    ['esc', 'ESC', 'DIARY', 'Diary & pause menu (Esc)', 'diary'],
  ],
] as const;
const TOOLBAR_FLAT: readonly (typeof TOOLBAR)[number][number][] = TOOLBAR.flat();
const MENU_ID = 'game-menu';

/** Keyboard keys that walk, by the name the engine knows them by (arrows, WASD, hjkl). */
const WALK_KEYS: Record<string, Dir> = {
  up: 'up', w: 'up', k: 'up',
  down: 'down', s: 'down', j: 'down',
  left: 'left', a: 'left', h: 'left',
  right: 'right', d: 'right', l: 'right',
};

const KEYMAP: Record<string, string> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  PageUp: 'pgup',
  PageDown: 'pgdn',
  Home: 'home',
  End: 'end',
  Enter: 'enter',
  Escape: 'esc',
  Backspace: 'backspace',
  ' ': 'space',
};

/** Keep text entry intact while translating held row keys to the non-starting command. */
export function rowKeyboardKey(key: string, repeat: boolean, typing: boolean, bindings: KeyBindings = {}): string {
  const command = resolveKeyBinding(key, bindings, typing);
  return repeat && !typing && (command === 'c' || command === 'C') ? 'row-repeat' : command;
}

/** One outstanding repeat at most; stopping also discards an unconsumed repeat. */
export function createRowRepeat(
  getScreen: () => Pick<Screen, 'keyQueue' | 'pushKey'> | null,
  canRepeat: () => boolean,
) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const stop = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    const queue = getScreen()?.keyQueue;
    if (queue) {
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i] === 'row-repeat') queue.splice(i, 1);
    }
  };
  const tick = () => {
    timer = null;
    if (!canRepeat()) return stop();
    const screen = getScreen();
    if (screen && screen.keyQueue.length === 0) screen.pushKey('row-repeat');
    timer = setTimeout(tick, REPEAT_MS);
  };
  return {
    start: () => {
      stop();
      timer = setTimeout(tick, REPEAT_DELAY_MS);
    },
    stop,
  };
}

const TITLE_TOOLBAR = [
  ['down', '↑/↓', 'SELECT', 'Move selection (Up/Down)', 'swap'],
  ['enter', 'ENTER', 'START', 'Confirm selection (Enter)', 'act'],
] as const;

/** What the controls need to know about the engine, polled a few times a second. */
type Hud = {
  label: string;
  modal: boolean;
  typing: boolean;
  tool: string;
  idle: boolean;
  started: boolean;
  glanceText: string;
  glanceAccent: string;
  soilLens: boolean;
};
const sameHud = (a: Hud, b: Hud) =>
  a.label === b.label &&
  a.modal === b.modal &&
  a.typing === b.typing &&
  a.tool === b.tool &&
  a.idle === b.idle &&
  a.started === b.started &&
  a.glanceText === b.glanceText &&
  a.glanceAccent === b.glanceAccent &&
  a.soilLens === b.soilLens;
type PadKey = { key: string; label: string; color: string; title: string; icon: ToolbarIconId };

// Touch utility buttons (colours from base16 Isotope Dark).
const UTIL_A: PadKey[] = [
  { key: 'i', label: 'BAG', color: '#ff9900', title: 'Rucksack (I)', icon: 'bag' },
  { key: 'y', label: 'TODAY', color: '#ff9900', title: "Today's plan (Y)", icon: 'today' },
  { key: 'n', label: 'MAP', color: '#00ffff', title: 'Minimap (N)', icon: 'map' },
  { key: 'r', label: 'NOTES', color: '#ff0099', title: 'Villager notes (R)', icon: 'notes' },
];
const HORSE: PadKey = { key: 'H', label: 'HORSE', color: '#ff9900', title: 'Whistle for your horse (Shift+H)', icon: 'horse' };
const INFO: PadKey = { key: 'p', label: 'INFO', color: '#cc00ff', title: 'Show or hide the status panel', icon: 'info' };
/** Menu entries the touch utility row already has (MAP, HORSE, INFO); the touch menu leaves them out. */
const ON_PAD = new Set(['map', 'horse', 'panel']);

/** A touch button: fires on pointer-down for snappy input; keyboard activation still works. */
function PadButton({
  label,
  icon,
  iconColor,
  onPress,
  className = '',
  style,
  title,
  menu,
}: {
  label: React.ReactNode;
  icon?: ToolbarIconId;
  iconColor?: string;
  onPress: () => void;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  /** Set on the button that opens the game menu: whether that menu is open. */
  menu?: boolean;
}) {
  return (
    <button
      type="button"
      className={`pad-btn ${className}`.trim()}
      style={style}
      title={title}
      aria-label={title}
      aria-haspopup={menu === undefined ? undefined : 'menu'}
      aria-expanded={menu}
      aria-controls={menu === undefined ? undefined : MENU_ID}
      onPointerDown={(e) => {
        e.preventDefault();
        onPress();
      }}
      onClick={(e) => {
        if (e.detail === 0) onPress(); // keyboard / assistive activation; taps were handled on pointer-down
      }}
    >
      {icon && (
        <span className="pad-ico" style={iconColor ? { color: iconColor } : undefined} aria-hidden="true">
          <PixelIcon icon={icon} className="pad-pixel" />
        </span>
      )}
      <span className="pad-lbl">{label}</span>
    </button>
  );
}

export default function GameScreen() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dpadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const screenRef = useRef<Screen | null>(null);
  const gameRef = useRef<Game | null>(null);

  const [inputMode, setInputMode] = useState<'pending' | 'touch' | 'desktop'>('pending');
  const isTouch = inputMode === 'touch';
  /** True only when the engine loop threw: quitting returns to the title screen instead of ending. */
  const [crashed, setCrashed] = useState(false);
  const [ready, setReady] = useState(false);
  const [hud, setHud] = useState<Hud>({
    label: 'USE',
    modal: false,
    typing: false,
    tool: '',
    idle: false,
    started: false,
    glanceText: '',
    glanceAccent: '0C',
    soilLens: false,
  });
  const [compact, setCompact] = useState(false);
  /** The game menu: closed (null), or open with focus on its first or last item ('none' on touch). */
  const [menu, setMenu] = useState<'first' | 'last' | 'none' | null>(null);
  const menuOpenRef = useRef(false);
  const rowPointerRef = useRef<number | null>(null);
  const rowRepeatRef = useRef<ReturnType<typeof createRowRepeat> | null>(null);
  if (!rowRepeatRef.current) {
    rowRepeatRef.current = createRowRepeat(
      () => screenRef.current,
      () => Boolean(gameRef.current?.started && gameRef.current.row && !gameRef.current.modal_depth && !gameRef.current.typing && !menuOpenRef.current),
    );
  }
  const stopRow = useCallback(() => {
    rowPointerRef.current = null;
    rowRepeatRef.current?.stop();
  }, []);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const menuOpenerRef = useRef<HTMLElement | null>(null);
  const [toolbarFocus, setToolbarFocus] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [draft, setDraft] = useState('');
  const draftRef = useRef('');
  const [dpadDir, setDpadDir] = useState<Dir | null>(null);
  const [reducedMotion, setReducedMotionState] = useState(false);
  const reducedMotionRef = useRef(false);
  const [crt, setCrtState] = useState(false);
  const crtRef = useRef(false);
  const [paletteMode, setPaletteModeState] = useState<PaletteMode>('classic');
  const paletteModeRef = useRef<PaletteMode>('classic');
  const [worldArt, setWorldArtState] = useState<WorldArt>('isotope');
  const worldArtRef = useRef<WorldArt>('isotope');
  /** The loaded pixel pack (null while loading, or in ASCII). */
  const pixelAtlasRef = useRef<PixelAtlas | null>(null);
  /** Where the pixel world was last drawn, so taps land on the tile under the finger. */
  const pixelViewRef = useRef<{ view: PixelView; cssW: number; cssH: number } | null>(null);
  const [haptics, setHapticsState] = useState(true);
  const hapticsRef = useRef(true);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [pace, setPaceState] = useState<DayPace>('normal');
  const [textScale, setTextScaleState] = useState<TextScale>('normal');
  const textScaleRef = useRef<TextScale>('normal');
  const [highContrast, setHighContrastState] = useState(false);
  const highContrastRef = useRef(false);
  const [sfxOn, setSfxOnState] = useState(true);
  const [musicOn, setMusicOnState] = useState(true);
  const [soilLens, setSoilLensState] = useState(false);
  const [assist, setAssistState] = useState<AssistSettings>(defaultAssist());
  const keyBindingsRef = useRef<KeyBindings>({});
  const relayoutRef = useRef<(() => void) | null>(null);

  const { user: cloudUser, busy: cloudBusy, queueAutoUpload, syncAllSlots, signIn: cloudSignIn, signOut: cloudSignOut } = useFirebaseCloud();
  const [cloudOpen, setCloudOpen] = useState(false);
  const cloudOpenRef = useRef(false);
  const queueAutoUploadRef = useRef(queueAutoUpload);
  useEffect(() => {
    queueAutoUploadRef.current = queueAutoUpload;
  }, [queueAutoUpload]);
  useEffect(() => {
    cloudOpenRef.current = cloudOpen;
  }, [cloudOpen]);

  // Send a key to the game engine
  const sendKey = useCallback((name: string) => {
    if (screenRef.current) {
      screenRef.current.pushKey(name);
    }
  }, []);

  /** A short tick on phones that support it (Android); silently does nothing elsewhere. */
  const buzz = useCallback((ms: number) => {
    if (!hapticsRef.current) return;
    try {
      navigator.vibrate?.(ms);
    } catch {
      // vibration unsupported or blocked
    }
  }, []);

  // ---- Held directions (keyboard and D-pad): one walking rhythm, owned by the game (held.ts).
  const held = useRef(new HeldDirections());
  const heldTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const heldCtx = useCallback((): HeldContext | null => {
    const game = gameRef.current;
    const screen = screenRef.current;
    if (!game || !screen) return null;
    return { modal: game.modal_depth > 0 || !game.started, idle: screen.keyQueue.length === 0, face: [game.face[0], game.face[1]] };
  }, []);
  const heldRelease = useCallback((name: string) => held.current.release(name, performance.now()), []);
  const heldReleaseAll = useCallback(() => held.current.releaseAll(), []);

  // ---- Tap-to-walk: re-plans one step at a time so NPCs and the horse can't derail it.
  const walkRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelWalk = useCallback(() => {
    if (walkRef.current) clearTimeout(walkRef.current);
    walkRef.current = null;
  }, []);

  const heldPress = useCallback(
    (name: string, dir: Dir, key: string = name) => {
      const ctx = heldCtx();
      if (!ctx) return;
      cancelWalk();
      sendKey(held.current.press(name, dir, performance.now(), ctx, key));
      if (heldTimer.current) return;
      heldTimer.current = setInterval(() => {
        const h = held.current;
        if (!h.active) {
          if (heldTimer.current) clearInterval(heldTimer.current);
          heldTimer.current = null;
          return;
        }
        const now = heldCtx();
        const key = now && h.tick(performance.now(), now);
        if (key) sendKey(key);
      }, 16);
    },
    [heldCtx, cancelWalk, sendKey],
  );

  const walkTo = useCallback(
    (gx: number, gy: number) => {
      const game = gameRef.current;
      const screen = screenRef.current;
      if (!game || !screen) return;
      cancelWalk();
      const map = game.mapname;
      const m = game.map;
      const special = (x: number, y: number) => {
        const k = `${x},${y}`;
        const t = m.tile(x, y);
        return k in m.doors || k in m.warps || t === 'down' || t === 'up';
      };
      const passable = (x: number, y: number) => game.walkable(map, x, y) && !game.npc_at(x, y) && !special(x, y);
      // Walk onto open ground; for anything else (crop, NPC, door, bin) stop beside it and face it.
      const onto = passable(gx, gy) && !(map === 'farm' && `${gx},${gy}` in game.crops);
      const isGoal = onto
        ? (x: number, y: number) => x === gx && y === gy
        : (x: number, y: number) => Math.abs(x - gx) + Math.abs(y - gy) === 1 && passable(x, y);
      let budget = 160;
      const tick = () => {
        walkRef.current = null;
        if (game.mapname !== map || game.modal_depth > 0 || budget-- <= 0) return;
        if (screen.keyQueue.length) {
          walkRef.current = setTimeout(tick, REPEAT_MS / 2);
          return;
        }
        const step = firstStep([game.px, game.py], isGoal, passable);
        if (!step) return;
        if (step.dir === null) {
          if (!onto) sendKey(dirToward(game.px, game.py, gx, gy));
          return;
        }
        // On horseback each key moves two tiles; stop rather than overshoot the last one.
        if (game.riding_horse && step.dist === 1 && onto && map === 'farm') {
          return;
        }
        sendKey(step.dir);
        walkRef.current = setTimeout(tick, REPEAT_MS);
      };
      tick();
    },
    [cancelWalk, sendKey],
  );

  // ---- D-pad: one surface; slide the thumb between directions, hold to keep walking.
  const dpad = useRef<{ pointer: number | null; dir: Dir | null }>({
    pointer: null,
    dir: null,
  });

  const dpadSet = useCallback(
    (dir: Dir | null) => {
      const d = dpad.current;
      if (dir === d.dir) return;
      if (d.dir) heldRelease(`pad-${d.dir}`);
      d.dir = dir;
      setDpadDir(dir);
      if (!dir) return;
      // the pad sends the plain direction key; its hold name keeps it apart from a held arrow key
      buzz(8);
      heldPress(`pad-${dir}`, dir, dir);
    },
    [buzz, heldPress, heldRelease],
  );

  const dpadStop = useCallback(() => {
    const d = dpad.current;
    if (d.dir) heldRelease(`pad-${d.dir}`);
    d.dir = null;
    d.pointer = null;
    setDpadDir(null);
  }, [heldRelease]);

  const dpadAt = (e: React.PointerEvent) => {
    const el = dpadRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return dpadDirection(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2), r.width * 0.12, dpad.current.dir);
  };

  const press = useCallback(
    (key: string) => {
      cancelWalk();
      buzz(10);
      sendKey(key);
    },
    [buzz, cancelWalk, sendKey],
  );

  const pressAction = useCallback(() => {
    const key = gameRef.current?.context_action().key || 'space';
    if (key === 'enter') {
      draftRef.current = '';
      setDraft('');
      inputRef.current?.blur();
    }
    cancelWalk();
    buzz(14);
    sendKey(key);
  }, [buzz, cancelWalk, sendKey]);

  // ---- Name entry on touch: mirror a real text field into the engine's text prompt.
  const onDraft = useCallback(
    (value: string) => {
      const next = value.replace(/[^\x20-\x7E]/g, '').slice(0, 12);
      const prev = draftRef.current;
      let p = 0;
      while (p < prev.length && p < next.length && prev[p] === next[p]) p++;
      for (let i = prev.length; i > p; i--) sendKey('backspace');
      for (const c of next.slice(p)) sendKey(c === ' ' ? 'space' : c);
      draftRef.current = next;
      setDraft(next);
    },
    [sendKey],
  );

  const submitDraft = useCallback(() => {
    draftRef.current = '';
    setDraft('');
    inputRef.current?.blur();
    sendKey('enter');
  }, [sendKey]);

  const toggleMotion = useCallback(() => {
    const next = !reducedMotionRef.current;
    reducedMotionRef.current = next;
    if (screenRef.current) {
      screenRef.current.reducedMotion = next;
      gameRef.current?.render();
      screenRef.current.onRender?.();
    }
    setReducedMotionState(next);
    try {
      window.localStorage.setItem('hrvstmn-motion', next ? 'off' : 'on');
    } catch {
      // storage unavailable; the choice still applies this session
    }
  }, []);

  const toggleCrt = useCallback(() => {
    // Screen.setCrt -> onCrtChange (set up with the screen) updates the checkbox and storage
    screenRef.current?.setCrt(!crtRef.current);
    screenRef.current?.onRender?.();
  }, []);

  const selectPalette = useCallback((mode: PaletteMode) => {
    paletteModeRef.current = mode;
    setPaletteModeState(mode);
    if (screenRef.current) {
      screenRef.current.setPaletteMode(mode);
      gameRef.current?.render();
      screenRef.current.onRender?.();
    }
    try {
      window.localStorage.setItem('hrvstmn-palette', mode);
    } catch {
      // storage unavailable; the choice still applies this session
    }
  }, []);

  const selectWorldArt = useCallback((art: WorldArt) => {
    worldArtRef.current = art;
    setWorldArtState(art);
    try {
      window.localStorage.setItem(WORLD_ART_KEY, art);
    } catch {
      // storage unavailable; the choice still applies this session
    }
    if (art === 'ascii') {
      pixelAtlasRef.current = null;
      pixelViewRef.current = null;
      screenRef.current?.onRender?.();
      return;
    }
    if (pixelAtlasRef.current?.palette === art) return;
    loadPixelAtlas(art)
      .then((atlas) => {
        if (worldArtRef.current !== art) return;
        pixelAtlasRef.current = atlas;
        screenRef.current?.onRender?.();
      })
      .catch(() => {
        // the pack didn't load: stay on the ASCII world
        pixelAtlasRef.current = null;
      });
  }, []);

  const toggleHaptics = useCallback(() => {
    const next = !hapticsRef.current;
    hapticsRef.current = next;
    setHapticsState(next);
    buzz(12);
    try {
      window.localStorage.setItem('hrvstmn-haptics', next ? 'on' : 'off');
    } catch {
      // storage unavailable; the choice still applies this session
    }
  }, [buzz]);

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => {});
      else void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    } catch {
      // fullscreen unavailable
    }
  }, []);

  // ---- Game menu. Opening pauses the farm clock; closing hands the keyboard back: Escape to
  // whatever opened the menu, a command to the game itself.
  const focusGame = useCallback(() => canvasRef.current?.focus({ preventScroll: true }), []);
  const openMenu = useCallback((focus: 'first' | 'last' | 'none', opener: Element | null) => {
    stopRow();
    if (gameRef.current) gameRef.current.row = null;
    menuOpenRef.current = true;
    menuOpenerRef.current = opener instanceof HTMLElement && opener !== document.body ? opener : null;
    setMenu(focus);
  }, [stopRow]);
  const closeMenu = useCallback(
    (why: MenuClose) => {
      menuOpenRef.current = false;
      setMenu(null);
      if (why === 'escape') (menuOpenerRef.current ?? canvasRef.current)?.focus({ preventScroll: true });
      else if (why === 'command') focusGame();
    },
    [focusGame],
  );

  useEffect(() => {
    if (gameRef.current) gameRef.current.paused = menu !== null || cloudOpen;
  }, [menu, cloudOpen]);

  const openCloudModal = useCallback(() => {
    stopRow();
    if (gameRef.current) gameRef.current.row = null;
    if (menu) {
      menuOpenRef.current = false;
      setMenu(null);
    }
    setCloudOpen(true);
  }, [menu, stopRow]);

  const closeCloudModal = useCallback(() => {
    setCloudOpen(false);
    focusGame();
  }, [focusGame]);

  const handleLoadedCloudSave = useCallback((slot: SaveSlot, data: Record<string, any>) => {
    const game = gameRef.current;
    if (!game) return;
    game.loadCloudSnapshot(data, slot);
    if (game.started) {
      setCloudOpen(false);
      focusGame();
    }
  }, [focusGame]);

  const onToolbarKey = (e: React.KeyboardEvent<HTMLElement>) => {
    if ((e.target as Element).closest('[role="menu"]')) return; // the open menu handles its own keys
    if (e.key === 'Escape') {
      e.preventDefault();
      focusGame();
      return;
    }
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(':scope > button'));
    const i = buttons.indexOf(e.target as HTMLElement);
    const to =
      e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? -1 : null;
    if (i < 0 || to === null) return;
    e.preventDefault();
    buttons[(to + buttons.length) % buttons.length].focus();
  };

  // F10 opens and closes the menu from anywhere, as in desktop applications.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'F10' || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (menu) closeMenu('escape');
      else openMenu('first', document.activeElement);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu, openMenu, closeMenu]);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const saveNow = useCallback(() => {
    const game = gameRef.current;
    if (!game) return;
    if (game.save(1)) game.msg('Saved game in Diary Slot 1.', '0B');
    else game.msg('Could not write save to browser storage.', '08');
    game.render();
    screenRef.current?.onRender?.();
  }, []);

  /** Everything the menu offers, built from live state each time it opens. */
  const menuSections = (): MenuSection[] => {
    const busy = !hud.idle;
    const key = (id: string, label: string, k: string, shortcut: string): MenuItem => ({
      id,
      label,
      shortcut,
      disabled: busy,
      run: () => press(k),
    });
    const accountLabel = cloudUser
      ? (cloudUser.displayName || cloudUser.email?.split('@')[0] || 'Google').slice(0, 14)
      : '';
    const sections: MenuSection[] = [
      {
        title: 'Account',
        items: cloudUser
          ? [
              { id: 'cloud-open', label: `Cloud saves (${accountLabel})`, run: openCloudModal },
              {
                id: 'cloud-sync',
                label: cloudBusy ? 'Syncing cloud…' : 'Sync saves now',
                disabled: cloudBusy,
                run: () => {
                  void syncAllSlots().then((r) => {
                    const g = gameRef.current;
                    if (g?.started) {
                      g.msg(
                        r.uploaded || r.downloaded
                          ? `Cloud sync: ${r.uploaded} up, ${r.downloaded} down.`
                          : 'Cloud saves already up to date.',
                        '0C',
                      );
                      g.render();
                      screenRef.current?.onRender?.();
                    }
                  });
                },
              },
              { id: 'cloud-signout', label: 'Sign out of Google', disabled: cloudBusy, run: () => void cloudSignOut() },
            ]
          : [
              { id: 'cloud-signin', label: 'Sign in with Google', disabled: cloudBusy, run: () => void cloudSignIn() },
              { id: 'cloud-open', label: 'Cloud saves & sync', run: openCloudModal },
            ],
      },
      {
        title: 'Game',
        items: [
          key('diary', 'Diary & pause', 'esc', 'Esc'),
          { id: 'save', label: 'Save (slot 1)', disabled: busy, run: saveNow },
          { id: 'export', label: 'Export save file', disabled: busy, run: () => gameRef.current?.export_save() },
          key('quit', 'Save & quit to title', 'Q', 'Shift+Q'),
        ],
      },
      {
        title: 'Farm',
        items: [
          key('map', 'Minimap', 'n', 'N'),
          key('valley', 'Valley map', 'g', 'G'),
          key('horse', 'Call horse', 'H', 'Shift+H'),
          key('bell', 'Grazing bell', 'b', 'B'),
          key('memo', 'Ranch memo', 'm', 'M'),
          {
            id: 'soil-lens',
            label: 'Soil moisture lens',
            shortcut: 'Shift+L',
            kind: 'checkbox',
            checked: soilLens,
            disabled: busy,
            run: () => press('L'),
          },
          ...(compact ? [key('panel', 'Status panel', 'p', 'P')] : []),
        ],
      },
      {
        title: 'Tools',
        items: TOOLS.map((t, i) => ({
          ...key(`tool-${i}`, t, String(i + 1), String(i + 1)),
          kind: 'radio' as const,
          checked: hud.tool === t,
        })),
      },
      {
        title: 'View',
        items: [
          {
            id: 'art-isotope',
            label: 'World art: Pixel (Isotope Glade)',
            kind: 'radio',
            checked: worldArt === 'isotope',
            run: () => selectWorldArt('isotope'),
          },
          {
            id: 'art-zx',
            label: 'World art: Pixel (ZX Spectrum)',
            kind: 'radio',
            checked: worldArt === 'zx',
            run: () => selectWorldArt('zx'),
          },
          {
            id: 'art-ascii',
            label: 'World art: ASCII',
            kind: 'radio',
            checked: worldArt === 'ascii',
            run: () => selectWorldArt('ascii'),
          },
          {
            id: 'pal-classic',
            label: 'Palette: Classic',
            shortcut: 'Shift+V',
            kind: 'radio',
            checked: paletteMode === 'classic',
            run: () => selectPalette('classic'),
          },
          {
            id: 'pal-isotope',
            label: 'Palette: Seasonal Isotope',
            kind: 'radio',
            checked: paletteMode === 'isotope',
            run: () => selectPalette('isotope'),
          },
          {
            id: 'pal-duotone',
            label: 'Palette: Seasonal Duotone',
            kind: 'radio',
            checked: paletteMode === 'duotone',
            run: () => selectPalette('duotone'),
          },
          {
            id: 'pal-mono',
            label: 'Palette: Contour Mono',
            kind: 'radio',
            checked: paletteMode === 'mono',
            run: () => selectPalette('mono'),
          },
          ...(Object.keys(DAY_PACES) as DayPace[]).map((p) => ({
            id: `pace-${p}`,
            label: `Day pace: ${DAY_PACES[p].label}`,
            kind: 'radio' as const,
            checked: pace === p,
            run: () => gameRef.current?.set_pace(p),
          })),
          ...(Object.keys(TEXT_SCALES) as TextScale[]).map((sc) => ({
            id: `text-${sc}`,
            label: `Text size: ${TEXT_SCALES[sc].label}`,
            kind: 'radio' as const,
            checked: textScale === sc,
            run: () => gameRef.current?.set_text_scale(sc),
          })),
          { id: 'contrast', label: 'High contrast', kind: 'checkbox', checked: highContrast, run: () => gameRef.current?.set_high_contrast(!highContrastRef.current) },
          { id: 'music', label: 'Music', kind: 'checkbox', checked: musicOn, run: () => gameRef.current?.set_music(!musicOn) },
          { id: 'sfx', label: 'Sound effects', kind: 'checkbox', checked: sfxOn, run: () => gameRef.current?.set_sfx(!sfxOn) },
          { id: 'crt', label: 'CRT scanlines', kind: 'checkbox', checked: crt, run: toggleCrt },
          { id: 'motion', label: 'Motion', kind: 'checkbox', checked: !reducedMotion, run: toggleMotion },
          ...(isTouch
            ? [{ id: 'buzz', label: 'Haptics', kind: 'checkbox' as const, checked: haptics, run: toggleHaptics }]
            : []),
          ...(canFullscreen
            ? [{ id: 'full', label: 'Full screen', kind: 'checkbox' as const, checked: fullscreen, run: toggleFullscreen }]
            : []),
        ],
      },
      {
        title: 'Assist',
        items: [
          { id: 'nofaint', label: 'No-faint mode', kind: 'checkbox', checked: assist.noFaint, run: () => gameRef.current?.set_assist({ noFaint: !assist.noFaint }) },
          { id: 'easyfish', label: 'Easier fishing', kind: 'checkbox', checked: assist.easyFishing, run: () => gameRef.current?.set_assist({ easyFishing: !assist.easyFishing }) },
          { id: 'confirmdest', label: 'Confirm destructive', kind: 'checkbox', checked: assist.confirmDestructive, run: () => gameRef.current?.set_assist({ confirmDestructive: !assist.confirmDestructive }) },
        ],
      },
      { title: 'Help', items: [key('help', 'Help & controls', '?', '?')] },
    ];
    if (!isTouch) return sections;
    // Phones already have the utility row for these.
    return sections.map((s) => ({ ...s, items: s.items.filter((i) => !ON_PAD.has(i.id)) }));
  };

  useEffect(() => {
    // Detect touch
    const hasTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    const touchLayout = wantsTouchLayout(hasTouch, window.innerWidth);
    setInputMode(touchLayout ? 'touch' : 'desktop');
    setCanFullscreen(Boolean(document.fullscreenEnabled));
    try {
      hapticsRef.current = window.localStorage.getItem('hrvstmn-haptics') !== 'off';
    } catch {
      hapticsRef.current = true;
    }
    setHapticsState(hapticsRef.current);

    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    let isMounted = true;
    let farmSymbolsReady = false;

    let fontPx = 16;
    let cw = 9.6;
    let ch = 19;

    const screen = new Screen(80, 24);
    let motionOff = false;
    try {
      const savedMotion = window.localStorage.getItem('hrvstmn-motion');
      motionOff = savedMotion ? savedMotion === 'off' : window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      motionOff = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    screen.reducedMotion = motionOff;
    reducedMotionRef.current = motionOff;
    setReducedMotionState(motionOff);
    let crtOn = false;
    try {
      crtOn = window.localStorage.getItem('hrvstmn-crt') === 'on';
    } catch {
      crtOn = false;
    }
    screen.crt = crtOn;
    crtRef.current = crtOn;
    setCrtState(crtOn);
    screen.onCrtChange = (next) => {
      crtRef.current = next;
      setCrtState(next);
      try {
        window.localStorage.setItem('hrvstmn-crt', next ? 'on' : 'off');
      } catch {
        // storage unavailable; the choice still applies this session
      }
    };
    // v3: the Classic look became the default, so earlier saved choices start over on it
    let savedPalette: PaletteMode = 'classic';
    try {
      const rawPalette = window.localStorage.getItem('hrvstmn-palette-v3');
      if (rawPalette === 'classic' || rawPalette === 'mono' || rawPalette === 'duotone' || rawPalette === 'isotope') {
        savedPalette = rawPalette;
      }
    } catch {
      savedPalette = 'classic';
    }
    screen.paletteMode = savedPalette;
    paletteModeRef.current = savedPalette;
    setPaletteModeState(savedPalette);
    selectWorldArt(readWorldArt());
    screen.onPaletteChange = (next) => {
      paletteModeRef.current = next;
      setPaletteModeState(next);
      try {
        window.localStorage.setItem('hrvstmn-palette-v3', next);
      } catch {
        // storage unavailable; the choice still applies this session
      }
      screen.onRender?.();
    };
    const savedScale = readTextScale(window.localStorage);
    textScaleRef.current = savedScale;
    setTextScaleState(savedScale);
    const savedHc = readHighContrast(window.localStorage);
    screen.highContrast = savedHc;
    highContrastRef.current = savedHc;
    setHighContrastState(savedHc);
    screen.onHighContrastChange = (next) => {
      highContrastRef.current = next;
      setHighContrastState(next);
      screen.onRender?.();
    };
    loadSfxPreference(window.localStorage);
    setSfxOnState(isSfxEnabled());
    loadMusicPreference(window.localStorage);
    setMusicOnState(isMusicEnabled());
    setAssistState(readAssistSettings(window.localStorage));
    keyBindingsRef.current = readKeyBindings(window.localStorage);
    screenRef.current = screen;

    function measureCell(px: number) {
      if (!ctx) return px * 0.6;
      ctx.font = `${px}px ${FONT}`;
      return ctx.measureText('M').width;
    }

    // Desktop: readable Contour grid, shrunk to fit 80x24. Touch: the full layout down to 12px, else the compact
    // phone layout (no side panel, >= 50 columns) at the largest readable size. See viewport.ts.
    let lastRoom = '';
    function layout() {
      if (!stage) return;
      const W = stage.clientWidth || 800;
      const H = stage.clientHeight || 500;
      const gm = gameRef.current?.started ? gameRef.current.map : null;
      const room: [number, number] | null = gm && gm.indoor && gm.name !== 'mine' ? [gm.w, gm.h] : null;
      lastRoom = room ? gm!.name : '';
      const g = chooseGrid(W, H, measureCell, touchLayout, textScaleRef.current, room);
      fontPx = g.fontPx;
      cw = measureCell(fontPx);
      ch = lineHeight(fontPx);
      if (g.cols !== screen.w || g.rows !== screen.h) screen.setSize(g.cols, g.rows);
      if (canvas) canvas.dataset.grid = `${screen.w}x${screen.h}@${fontPx}px`;
      setCompact(isCompact(screen.w));
    }

    let lastDpr = 0;
    // The screen's own pixel density. Rendering a normal screen at 2x and letting the browser
    // shrink it blurred every glyph and pushed textures into their illegible 3x3 level.
    const getRenderDpr = () => window.devicePixelRatio || 1;

    function sizeCanvas(w: number, h: number) {
      if (!canvas || !ctx || !stage) return;
      const dpr = getRenderDpr();
      lastDpr = dpr;
      canvas.width = Math.ceil(w * cw * dpr);
      canvas.height = Math.ceil(h * ch * dpr);
      const fit = Math.min(1, stage.clientWidth / (w * cw), stage.clientHeight / (h * ch));
      canvas.style.width = `${w * cw * fit}px`;
      canvas.style.height = `${h * ch * fit}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textBaseline = 'middle';
      ctx.fillStyle = `#${PALETTE['00']}`;
      ctx.fillRect(0, 0, w * cw, h * ch);
      // the Classic look paints its map here first, then copies it onto the visible canvas
      layer.width = canvas.width;
      layer.height = canvas.height;
      layerCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (layerCtx) layerCtx.textBaseline = 'middle';
      prevClassic = null;
    }

    function drawCell(x: number, y: number, c: string, fg: string, bg: string, bold: boolean) {
      if (!ctx) return;
      const px = x * cw;
      const py = y * ch;
      const bgColor = PALETTE[bg] ? `#${PALETTE[bg]}` : '#000000';
      const fgColor = PALETTE[fg] ? `#${PALETTE[fg]}` : '#ffffff';
      ctx.fillStyle = bgColor;
      ctx.fillRect(Math.floor(px), py, Math.ceil(cw) + 1, ch);
      if (c !== ' ') {
        ctx.font = `${bold ? 'bold ' : ''}${fontPx}px ${FONT}`;
        ctx.fillStyle = fgColor;
        ctx.fillText(c, px, py + ch / 2 + 1);
      }
    }

    let prevBuf: Cell[][] | null = null;
    let prevFrame: OutCell[][] | null = null;
    // the Classic look's map layer (an offscreen canvas the size of the visible one)
    const layer = document.createElement('canvas');
    const layerCtx = layer.getContext('2d', { alpha: false });
    let prevClassic: classicRender.OutCell[][] | null = null;
    // the render-mode prefix (palette/crt/contrast) of the last painted frame; '' forces a full repaint
    let lastMode = '';

    let shaking = false;
    let stepFrame = 0;
    let wipeFrame = 0;
    const wipeClock = new WipeClock();
    const renderEnhanced = () => {
      if (!canvas || !ctx) return;
      // heavy hits nudge the whole canvas for a moment; a CSS transform, so nothing repaints
      const [sx, sy] = shakeOffset(screen.ctx?.shake, screen.reducedMotion);
      if (sx || sy || shaking) {
        canvas.style.transform = sx || sy ? `translate(${sx}px, ${sy}px)` : '';
        shaking = !!(sx || sy);
      }
      const dpr = getRenderDpr();
      if (!prevBuf || prevBuf.length !== screen.h || (prevBuf[0] && prevBuf[0].length !== screen.w) || dpr !== lastDpr) {
        sizeCanvas(screen.w, screen.h);
        prevBuf = screen.buf.map((row) => [...row]);
        prevFrame = null;
        lastMode = '';
      }
      const now = performance.now() / 1000;
      // the map-change iris opens at the display's frame rate, then lets go
      if (wipeClock.sync(screen.ctx, now, screen.reducedMotion) && !wipeFrame) {
        wipeFrame = requestAnimationFrame(() => {
          wipeFrame = 0;
          renderEnhanced();
        });
      }
      const frame = computeFrame(screen, screen.reducedMotion ? 0 : now);
      // a step's slide or bump runs at the display's frame rate, not the 10 fps ambient timer
      if (!screen.reducedMotion && !stepFrame && stepOffset(screen.ctx?.step, now)) {
        stepFrame = requestAnimationFrame(() => {
          stepFrame = 0;
          renderEnhanced();
        });
      }
      // Pixel look: the map comes from the Glade 8×8 pack, drawn on the layer (Classic steps aside)
      const atlas = pixelAtlasRef.current;
      const game = gameRef.current;
      const pixelOn = !!(layerCtx && atlas && game?.started && worldArtRef.current !== 'ascii' &&
        screen.scene !== 'title' && screen.ctx && !screen.highContrast);
      const pview = pixelOn ? pixelView(screen, cw, ch, screen.reducedMotion ? null : stepOffset(screen.ctx?.step, now)) : null;
      pixelViewRef.current = pview ? { view: pview, cssW: screen.w * cw, cssH: screen.h * ch } : null;
      // mode changes (palette, CRT, high contrast, world art) force a full repaint
      const mode = `${screen.paletteMode}:${screen.crt ? 'c' : ''}:${screen.highContrast ? 'hc' : ''}:${pview ? 'px' : ''}`;
      const modeChanged = mode !== lastMode;
      const full = { x0: 0, y0: 0, x1: screen.w, y1: screen.h };
      const fresh = modeChanged || !prevFrame;
      const dirty = fresh ? full : frameDirtyRect(prevFrame, frame);
      // Classic look: the map comes from the launch-era renderer, drawn on its own layer
      const classic = !pview && layerCtx && usesClassicWorld(screen) ? classicRender.computeFrame(screen, screen.reducedMotion ? 0 : now) : null;
      const classicDirty = classic ? (fresh || !prevClassic ? full : classicRender.frameDirtyRect(prevClassic, classic)) : null;
      if (!dirty && !classicDirty && !pview) return;
      lastMode = mode;
      if (dirty) {
        drawFrame(ctx, frame, {
          cw, ch, fontPx, font: FONT, displayFont: DISPLAY_FONT, dpr,
          crt: screen.crt, farmSymbols: farmSymbolsReady,
        }, dirty);
      }
      if (classic && layerCtx) {
        // the classic painter overlaps cell edges, so a change repaints its whole layer (no seams)
        if (classicDirty) classicRender.drawFrame(layerCtx, classic, { cw, ch, fontPx, font: FONT, dpr, hires: true, crt: screen.crt });
        // a cell wider: both painters lay backgrounds 1px past their dirty rect
        const changed = unionRect(dirty, classicDirty);
        const rect = changed && { x0: changed.x0 - 1, y0: changed.y0 - 1, x1: changed.x1 + 1, y1: changed.y1 + 1 };
        if (rect) blitClassic(ctx, layer, classicMask(screen, frame), screen.w, rect, cw, ch, dpr);
      }
      if (pview && layerCtx && atlas && game) {
        // the pixel world animates on its own (walk cycles, water, weather): repaint it every frame
        const m = game.map;
        const forage = game.forage[game.mapname];
        const world: PixelWorld = {
          name: game.mapname,
          w: m.w,
          h: m.h,
          indoor: !!m.indoor,
          tile: (x, y) => m.tile(x, y),
          doors: m.doors,
          deco: m.deco,
          signs: m.signs,
          forageAt: (x, y) => forage?.[`${x},${y}`],
          cacheKey: m,
        };
        drawPixelWorld(layerCtx, screen, world, atlas, pview, { dpr, t: screen.reducedMotion ? 0 : now, font: FONT });
        blitClassic(ctx, layer, classicMask(screen, frame), screen.w, full, cw, ch, dpr);
      }
      prevClassic = classic;
      prevFrame = frame;
    };

    screen.onRender = () => {
      // A dialog can open and close between repeat ticks; a new press must start any later row.
      if (gameRef.current?.modal_depth) {
        gameRef.current.row = null;
        if (rowPointerRef.current !== null) stopRow();
      }
      if (!canvas || !ctx) return;
      if (screen.style !== 'classic') {
        renderEnhanced();
        return;
      }
      lastMode = '';
      prevFrame = null;
      if (!prevBuf || prevBuf.length !== screen.h || (prevBuf[0] && prevBuf[0].length !== screen.w)) {
        sizeCanvas(screen.w, screen.h);
        prevBuf = screen.buf.map((row) => [...row]);
        for (let y = 0; y < screen.h; y++) {
          for (let x = 0; x < screen.w; x++) {
            const cell = screen.buf[y][x];
            drawCell(x, y, cell[0], cell[1], cell[2], cell[3]);
          }
        }
        return;
      }

      for (let y = 0; y < screen.h; y++) {
        const row = screen.buf[y];
        const prow = prevBuf[y];
        for (let x = 0; x < screen.w; x++) {
          const cell = row[x];
          const pcell = prow[x];
          if (
            cell[0] !== pcell[0] ||
            cell[1] !== pcell[1] ||
            cell[2] !== pcell[2] ||
            cell[3] !== pcell[3]
          ) {
            drawCell(x, y, cell[0], cell[1], cell[2], cell[3]);
            prow[x] = [...cell];
          }
        }
      }
    };

    layout();
    sizeCanvas(screen.w, screen.h);
    setReady(true);

    // Re-measure, rebuild the canvas and repaint (the engine redraws a resized grid itself;
    // outside dialogs we ask for that right away so the screen never flashes blank).
    const relayout = () => {
      if (!isMounted) return;
      layout();
      prevBuf = null;
      prevFrame = null;
      lastMode = '';
      const game = gameRef.current;
      if (game && game.modal_depth === 0) game.render();
      if (screen.onRender) screen.onRender();
    };
    relayoutRef.current = relayout;

    // The bundled font may arrive after first paint: re-measure and repaint once it's ready.
    if (document.fonts && document.fonts.load) {
      Promise.all([FONT, DISPLAY_FONT].flatMap((f) => [document.fonts.load(`16px ${f}`), document.fonts.load(`bold 16px ${f}`)]))
        .then(relayout)
        .catch(() => {});
      document.fonts.load(`16px ${FARM_FONT}`, FARM_SYMBOLS.fir)
        .then((faces) => {
          if (!isMounted || !faces.length) return;
          farmSymbolsReady = true;
          // The grid metrics are unchanged. Repaint any fallback glyphs now that the font is ready.
          prevFrame = null;
          lastMode = '';
          screen.onRender?.();
        })
        .catch(() => {}); // The canvas keeps using the fallback glyphs.
    }

    // Keyboard handling
    const onKeyDown = (e: KeyboardEvent) => {
      if (cloudOpenRef.current) return;
      if (e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      // The toolbar and menu handle their own keys while they have focus.
      if ((e.target as Element | null)?.closest?.('[data-ui]')) return;
      let name: string | undefined;

      if (e.ctrlKey) {
        if (e.key === 'c') name = 'ctrl-c';
        else return;
      } else if (e.key === 'Tab') {
        name = e.shiftKey ? 'btab' : 'tab';
      } else if (KEYMAP[e.key]) {
        name = KEYMAP[e.key];
      } else if ([...e.key].length === 1) {
        name = e.key;
      } else {
        return;
      }

      e.preventDefault();
      name = rowKeyboardKey(name, e.repeat, Boolean(gameRef.current?.typing), keyBindingsRef.current);
      // Walking keys keep the game's own rhythm: the OS key repeat is ignored (held.ts).
      const dir = WALK_KEYS[name];
      if (dir) {
        if (!e.repeat) heldPress(name, dir);
        return;
      }
      if (name === 'row-repeat' && (!gameRef.current?.row || screen.keyQueue.length > 0)) return;
      sendKey(name);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const name = KEYMAP[e.key] ?? e.key;
      if (WALK_KEYS[name]) heldRelease(name);
      const command = resolveKeyBinding(name, keyBindingsRef.current, false);
      if ((command === 'c' || command === 'C') && rowPointerRef.current === null) {
        rowRepeatRef.current?.stop();
      }
    };
    // Keys released in another window never send their keyup here.
    const onBlur = () => {
      heldReleaseAll();
      stopRow();
      if (gameRef.current) gameRef.current.row = null;
    };
    const onFirstAudioGesture = () => unlockAudio();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('pointerdown', onFirstAudioGesture, { passive: true });
    window.addEventListener('keydown', onFirstAudioGesture, { passive: true });

    // Window resizes, phone rotation, browser toolbars sliding away and the touch pad appearing
    // all change the stage size; the observer catches every one of them.
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(relayout, 80);
    };
    window.addEventListener('resize', onResize);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    observer?.observe(stage);

    // Touch screens: no pinch/double-tap zoom, page bounce or long-press menus on the game.
    const inField = (e: Event) => Boolean((e.target as Element | null)?.closest?.('input, textarea, .game-menu'));
    const noDefault = (e: Event) => {
      if (!inField(e)) e.preventDefault();
    };
    if (touchLayout) {
      document.addEventListener('gesturestart', noDefault);
      document.addEventListener('touchmove', noDefault, { passive: false });
      document.addEventListener('contextmenu', noDefault);
    }

    // Keep Enhanced animations (water, weather, smoke, title sky) moving even while the engine
    // is waiting in a menu or dialog. Cheap: the renderer skips the paint when nothing changed.
    const animTimer = setInterval(() => {
      // the eased camera keeps gliding to rest after the last step (the engine only draws on input)
      const g = gameRef.current;
      if (g?.camera_settling()) {
        g.render();
        screen.onRender?.();
        return;
      }
      if (!screen.reducedMotion && screen.style !== 'classic' && screen.onRender) screen.onRender();
    }, 100);

    // Check for ?autostart=1 query param
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    // Initialize Game engine
    const game = new Game(screen, autostart);
    gameRef.current = game;
    setPaceState(game.pace);
    setSoilLensState(game.soil_lens);
    game.onPace = (p) => setPaceState(p);
    game.onSoilLens = (on) => setSoilLensState(on);
    game.onTextScale = (sc) => {
      textScaleRef.current = sc;
      setTextScaleState(sc);
      relayoutRef.current?.();
    };
    game.onAssist = (a) => setAssistState({ ...a });
    game.onKeyBindings = (b) => {
      keyBindingsRef.current = { ...b };
    };
    game.onSfx = (on) => setSfxOnState(on);
    game.onMusic = (on) => setMusicOnState(on);
    game.onSave = (slot, data) => queueAutoUploadRef.current(slot, data);
    // Focus the name field (touch only; it stays mounted) inside the tap that opened the prompt,
    // so the phone keyboard comes up without a second tap.
    game.onTyping = () => {
      const input = inputRef.current;
      if (!input) return;
      input.focus({ preventScroll: true });
      setHud((prev) => (prev.typing ? prev : { ...prev, label: 'DONE', modal: true, typing: true }));
    };

    const hudTimer = setInterval(() => {
      const a = game.context_action();
      const modal = game.modal_depth > 0;
      // A phone re-sizes the grid when it enters or leaves a small room.
      if (hasTouch && game.started && !modal) {
        const gm = game.map;
        const room = gm.indoor && gm.name !== 'mine' ? gm.name : '';
        if (room !== lastRoom) relayoutRef.current?.();
      }
      const glance = game.started ? game.today_glance_strip(screen.w) : { text: '', accent: '0C', target: 'today' as const };
      const next: Hud = {
        label: a.label,
        modal,
        typing: game.typing,
        tool: game.tool,
        idle: game.started && !modal,
        started: game.started,
        glanceText: glance.text,
        glanceAccent: glance.accent,
        soilLens: game.soil_lens,
      };
      setHud((prev) => (sameHud(prev, next) ? prev : next));
      if (canvas && game.started) {
        canvas.dataset.map = game.mapname;
        canvas.dataset.pos = `${game.px},${game.py}`;
        canvas.dataset.day = `${game.season_name} ${game.day} Y${game.year}`;
        canvas.dataset.gold = String(game.gold);
        canvas.dataset.items = String(Object.keys(game.inv).length);
        canvas.dataset.crops = String(Object.keys(game.crops).length);
        canvas.dataset.tilled = String(game.tilled.size);
        canvas.dataset.soilLens = game.soil_lens ? '1' : '0';
      }
    }, 200);

    const flushSave = () => {
      game.flushAutosave();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        onBlur();
        flushSave();
      }
    };
    window.addEventListener('pagehide', flushSave);
    window.addEventListener('beforeunload', flushSave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Start game loop in background
    (async () => {
      try {
        await game.run();
      } catch (err) {
        console.error('Game error:', err);
        stopRow();
        if (isMounted) setCrashed(true);
      }
    })();

    return () => {
      isMounted = false;
      game.flushAutosave();
      game.running = false;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      heldReleaseAll();
      stopRow();
      if (heldTimer.current) clearInterval(heldTimer.current);
      heldTimer.current = null;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pagehide', flushSave);
      window.removeEventListener('beforeunload', flushSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer?.disconnect();
      document.removeEventListener('gesturestart', noDefault);
      document.removeEventListener('touchmove', noDefault);
      document.removeEventListener('contextmenu', noDefault);
      window.removeEventListener('pointerdown', onFirstAudioGesture);
      window.removeEventListener('keydown', onFirstAudioGesture);
      stopAmbientAudio();
      clearTimeout(resizeTimer);
      clearInterval(animTimer);
      clearInterval(hudTimer);
      cancelWalk();
    };
  }, [sendKey, cancelWalk, heldPress, heldRelease, heldReleaseAll, stopRow]);

  // Leaving the name prompt (by any button) clears the field and drops the keyboard; iOS can
  // leave the page scrolled after its keyboard closes, so snap back.
  useEffect(() => {
    if (!hud.typing) {
      draftRef.current = '';
      setDraft('');
      inputRef.current?.blur();
      if (window.scrollY) window.scrollTo(0, 0);
    }
  }, [hud.typing]);

  useEffect(() => {
    document.body.dataset.state = !hud.started ? 'title' : hud.modal || Boolean(menu) ? 'paused' : 'playing';
  }, [hud.started, hud.modal, menu]);

  // Tap/click modal targets (on any device) or tap the map to walk there (touch only, outside menus).
  const tapRef = useRef<{ id: number; x: number; y: number; t: number } | null>(null);
  const onStagePointerDown = (e: React.PointerEvent) => {
    if (menu) {
      closeMenu('outside');
      tapRef.current = null;
      return;
    }
    tapRef.current = e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() } : null;
  };
  const onStagePointerUp = (e: React.PointerEvent) => {
    const tap = tapRef.current;
    tapRef.current = null;
    if (!tap || tap.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12 || performance.now() - tap.t > 600) return;
    const canvas = canvasRef.current;
    const screen = screenRef.current;
    const game = gameRef.current;
    if (!canvas || !screen || !game || !game.started) return;
    const r = canvas.getBoundingClientRect();
    let x = Math.floor(((e.clientX - r.left) / r.width) * screen.w);
    let y = Math.floor(((e.clientY - r.top) / r.height) * screen.h);
    // the pixel world lays tiles out on its own grid: find the map cell under the finger
    const pv = pixelViewRef.current;
    const pane = screen.tags[y]?.[x];
    if (pv && game.modal_depth === 0 && pane && pane.t !== 'ui') {
      const at = pixelPick(pv.view, ((e.clientX - r.left) / r.width) * pv.cssW, ((e.clientY - r.top) / r.height) * pv.cssH);
      if (!at) return;
      [x, y] = at;
    }
    const tag = screen.tags[y]?.[x];
    if (game.modal_depth > 0) {
      if (tag?.hit) {
        buzz(6);
        sendKey(tag.hit);
        if (!isTouch) focusGame();
      }
      return;
    }
    if (!isTouch || !tag || tag.t === 'ui' || tag.wx === undefined || tag.wy === undefined) return;
    if (tag.wx === game.px && tag.wy === game.py) return;
    buzz(6);
    walkTo(tag.wx, tag.wy);
  };

  const rootBase = 'game-root bg-[#000000] text-[#d0d0d0] overflow-hidden select-none';
  return (
    <div
      className={isTouch ? `${rootBase} touch-ui` : `${rootBase} flex flex-col`}
      data-text-scale={textScale}
      data-opening={!hud.started ? '1' : undefined}
    >
      {/* Canvas Area */}
      <div
        ref={stageRef}
        id="stage"
        className={
          isTouch
            ? 't-stage flex items-center justify-center overflow-hidden'
            : 'flex-1 min-h-0 flex items-center justify-center p-1 overflow-hidden'
        }
        onPointerDown={onStagePointerDown}
        onPointerUp={onStagePointerUp}
        onPointerCancel={() => (tapRef.current = null)}
      >
        <canvas
          ref={canvasRef}
          id="term"
          aria-label="GLADE game screen"
          aria-description="Move with WASD or arrow keys. Space uses the tool. X interacts. Question mark opens keyboard help."
          aria-busy={!ready}
          tabIndex={0}
          className="block"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Name entry: a real text field so the phone keyboard can type into the engine prompt.
            Mounted (but hidden) whenever touch is on, so it can take focus the moment a prompt opens. */}
        {isTouch && (
          <form
            className={hud.typing ? 'type-bar' : 'type-bar type-off'}
            aria-hidden={!hud.typing}
            onSubmit={(e) => {
              e.preventDefault();
              submitDraft();
            }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => onDraft(e.target.value)}
              maxLength={12}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="done"
              placeholder="Type here (blank = default)"
              aria-label="Type your answer"
              tabIndex={hud.typing ? 0 : -1}
            />
            <button type="submit" className="pad-btn type-done" tabIndex={hud.typing ? 0 : -1}>
              DONE
            </button>
          </form>
        )}

        {/* Touch Title Screen: compact Google Cloud Sign-In signboard in top-right corner */}
        {isTouch && !hud.started && !hud.typing && (
          <button
            type="button"
            className={`touch-cloud-btn${cloudUser ? ' is-signed-in' : ''}`}
            data-ui=""
            aria-label={cloudUser ? 'Open Google cloud saves' : 'Sign in with Google for cloud saves'}
            onClick={openCloudModal}
          >
            <PixelIcon icon="cloud" className="game-icon-cloud" />
            <span>{cloudUser ? 'CLOUD ✓' : 'SIGN IN'}</span>
          </button>
        )}

        {/* Touch: "Today at a Glance" single-line tappable HUD strip docked cleanly along the stage bottom */}
        {isTouch && hud.started && !hud.modal && !hud.typing && hud.glanceText && (
          <button
            type="button"
            className="glance-strip glance-strip-touch"
            data-ui=""
            data-accent={hud.glanceAccent}
            title="Open Today's Plan (Y)"
            aria-label={`Today at a glance: ${hud.glanceText}. Tap to open Today's Plan.`}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={() => press('y')}
          >
            <span className="glance-strip-text">{hud.glanceText}</span>
            {hud.soilLens && <span className="glance-lens-tag">LENS</span>}
          </button>
        )}

        {/* Touch: the game menu as a sheet over the map */}
        {isTouch && menu && (
          <GameMenu id={MENU_ID} variant="sheet" sections={menuSections()} focus={menu === 'none' ? null : menu} onClose={closeMenu} />
        )}
      </div>

      {/* Desktop: "Today at a Glance" single-line clickable HUD strip (Task 69) */}
      {inputMode === 'desktop' && hud.started && !hud.modal && hud.glanceText && (
        <button
          type="button"
          className="glance-strip"
          data-ui=""
          data-accent={hud.glanceAccent}
          title="Click to jump straight to Today's Plan (Y)"
          aria-label={`Today at a glance: ${hud.glanceText}. Click to open Today's Plan.`}
          onClick={() => {
            sendKey('y');
            focusGame();
          }}
        >
          <span className="glance-strip-label">TODAY</span>
          <span className="glance-strip-text">{hud.glanceText}</span>
          {hud.soilLens && <span className="glance-lens-tag">SOIL LENS</span>}
          <kbd className="glance-strip-key">Y</kbd>
        </button>
      )}

      {/* Desktop toolbar (WAI-ARIA toolbar: one Tab stop, arrow keys between controls, Escape back
          to the game). Each command returns focus to the game so its keys keep working. */}
      {inputMode === 'desktop' && (
        <div role="toolbar" aria-label="Game controls" className="game-toolbar" data-ui="" onKeyDown={onToolbarKey}>
          {hud.started ? (
            TOOLBAR.map((group, g) => (
              <React.Fragment key={g}>
                {g > 0 && <span role="separator" aria-orientation="vertical" className="game-sep" />}
                {group.map((entry) => {
                  const [key, shortcut, label, title, defaultIcon] = entry;
                  const i = TOOLBAR_FLAT.indexOf(entry);
                  const iconId: ToolbarIconId = key === 'space' ? toolIconId(hud.tool) : defaultIcon;
                  return (
                    <button
                      key={key}
                      type="button"
                      title={title}
                      tabIndex={toolbarFocus === i ? 0 : -1}
                      onFocus={() => setToolbarFocus(i)}
                      onClick={() => {
                        sendKey(key);
                        focusGame();
                      }}
                      className={`game-control${key === 'space' ? ' game-control-primary' : ''}`}
                      aria-keyshortcuts={key === 'space' ? 'Space' : key === 'esc' ? 'Escape' : shortcut}
                    >
                      <kbd className="game-shortcut">{shortcut}</kbd>
                      <PixelIcon icon={iconId} className={`game-icon-${key}`} />
                      <span className="game-label">{label}</span>
                    </button>
                  );
                })}
              </React.Fragment>
            ))
          ) : (
            TITLE_TOOLBAR.map(([key, shortcut, label, title, defaultIcon], i) => (
              <button
                key={key}
                type="button"
                title={title}
                tabIndex={toolbarFocus === i ? 0 : -1}
                onFocus={() => setToolbarFocus(i)}
                onClick={() => {
                  sendKey(key);
                  focusGame();
                }}
                className={`game-control${key === 'enter' ? ' game-control-primary' : ''}`}
                aria-keyshortcuts={key === 'enter' ? 'Enter' : 'ArrowDown'}
              >
                <kbd className="game-shortcut">{hud.typing && key === 'down' ? 'type' : shortcut}</kbd>
                <PixelIcon icon={defaultIcon} className={`game-icon-${key === 'enter' ? 'x' : 'tab'}`} />
                <span className="game-label">{hud.typing ? (key === 'down' ? 'TYPE' : 'DONE') : label}</span>
              </button>
            ))
          )}
          <span role="separator" aria-orientation="vertical" className="game-sep game-sep-end" />
          <button
            type="button"
            title={cloudUser ? `Google Cloud Saves (${cloudUser.email || cloudUser.displayName})` : 'Sign in with Google for Cloud Saves'}
            className={`game-control game-cloud-btn${cloudUser ? ' is-signed-in' : ''}`}
            aria-haspopup="dialog"
            aria-expanded={cloudOpen}
            tabIndex={toolbarFocus === (hud.started ? TOOLBAR_FLAT.length : TITLE_TOOLBAR.length) ? 0 : -1}
            onFocus={() => setToolbarFocus(hud.started ? TOOLBAR_FLAT.length : TITLE_TOOLBAR.length)}
            onClick={openCloudModal}
          >
            <PixelIcon icon="cloud" className="game-icon-cloud" />
            <span className="game-label">
              {cloudUser
                ? (cloudUser.displayName?.split(' ')[0] || 'CLOUD').slice(0, 10).toUpperCase()
                : 'SIGN IN'}
            </span>
          </button>
          <button
            ref={menuBtnRef}
            type="button"
            title="Game menu: tools, saving, settings and help (F10)"
            className="game-control game-menu-btn"
            aria-haspopup="menu"
            aria-expanded={menu !== null}
            aria-controls={MENU_ID}
            aria-keyshortcuts="F10"
            tabIndex={toolbarFocus === (hud.started ? TOOLBAR_FLAT.length + 1 : TITLE_TOOLBAR.length + 1) ? 0 : -1}
            onFocus={() => setToolbarFocus(hud.started ? TOOLBAR_FLAT.length + 1 : TITLE_TOOLBAR.length + 1)}
            onClick={(e) => (menu ? closeMenu('escape') : openMenu('first', e.currentTarget))}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
              e.preventDefault();
              openMenu(e.key === 'ArrowUp' ? 'last' : 'first', e.currentTarget);
            }}
          >
            <kbd className="game-shortcut">F10</kbd>
            <PixelIcon icon="menu" className="game-icon-menu" />
            <span className="game-label">{hud.started ? 'MENU' : 'SETTINGS'}</span>
          </button>
          {menu && (
            <GameMenu id={MENU_ID} variant="pop" sections={menuSections()} focus={menu === 'none' ? null : menu} onClose={closeMenu} />
          )}
        </div>
      )}

      {/* Touch controls: utility row, D-pad (left thumb) and action cluster (right thumb).
          Portrait stacks them under the map; short landscape screens put them either side. */}
      {isTouch && (
        <>
          <div className="t-util">
            <div className="t-util-a">
              {UTIL_A.map((b) => (
                <PadButton
                  key={b.key}
                  label={b.label}
                  icon={b.icon}
                  iconColor={b.color}
                  title={b.title}
                  className="pad-util"
                  onPress={() => press(b.key)}
                />
              ))}
            </div>
            <div className="t-util-b">
              <PadButton
                label={HORSE.label}
                icon={HORSE.icon}
                iconColor={HORSE.color}
                title={HORSE.title}
                className="pad-util"
                onPress={() => press(HORSE.key)}
              />
              <button
                type="button"
                className="pad-btn pad-util"
                title="Work a row: tap to preview or step, hold to continue (C)"
                aria-label="Work a row: tap to preview or step, hold to continue"
                onPointerDown={(e) => {
                  if (rowPointerRef.current !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
                  const game = gameRef.current;
                  if (!game?.started || game.modal_depth || game.typing || menuOpenRef.current) return;
                  e.preventDefault();
                  rowPointerRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Without capture, leaving the button stops the hold.
                  }
                  press('c');
                  rowRepeatRef.current?.start();
                }}
                onPointerUp={(e) => { if (rowPointerRef.current === e.pointerId) stopRow(); }}
                onPointerCancel={(e) => { if (rowPointerRef.current === e.pointerId) stopRow(); }}
                onLostPointerCapture={(e) => { if (rowPointerRef.current === e.pointerId) stopRow(); }}
                onPointerLeave={(e) => {
                  if (rowPointerRef.current === e.pointerId && !e.currentTarget.hasPointerCapture?.(e.pointerId)) stopRow();
                }}
                onClick={(e) => {
                  const game = gameRef.current;
                  if (e.detail === 0 && game?.started && !game.modal_depth && !game.typing && !menuOpenRef.current) press('c');
                }}
              >
                <span className="pad-ico" style={{ color: '#33ff00' }} aria-hidden="true">
                  <PixelIcon icon="row" className="pad-pixel" />
                </span>
                <span className="pad-lbl">ROW</span>
              </button>
              {compact && (
                <PadButton
                  label={INFO.label}
                  icon={INFO.icon}
                  iconColor={INFO.color}
                  title={INFO.title}
                  className="pad-util"
                  onPress={() => press(INFO.key)}
                />
              )}
              <PadButton
                label="MENU"
                icon="menu"
                iconColor="#00ffff"
                title="Game menu: tools, saving, settings and help (F10)"
                className="pad-util pad-menu"
                menu={menu !== null}
                onPress={() => {
                  buzz(8);
                  if (menu) closeMenu('outside');
                  else openMenu('none', null);
                }}
              />
            </div>
          </div>

          <div className="t-move">
            <div
              ref={dpadRef}
              className="dpad"
              role="group"
              aria-label="Move"
              onPointerDown={(e) => {
                e.preventDefault();
                if (dpad.current.pointer !== null) return;
                dpad.current.pointer = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // capture unsupported; pointerleave below still ends the hold
                }
                dpadSet(dpadAt(e));
              }}
              onPointerMove={(e) => {
                if (e.pointerId === dpad.current.pointer) dpadSet(dpadAt(e));
              }}
              onPointerUp={(e) => {
                if (e.pointerId === dpad.current.pointer) dpadStop();
              }}
              onPointerCancel={(e) => {
                if (e.pointerId === dpad.current.pointer) dpadStop();
              }}
              onLostPointerCapture={(e) => {
                if (e.pointerId === dpad.current.pointer) dpadStop();
              }}
            >
              {(['up', 'left', 'right', 'down'] as Dir[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  tabIndex={-1}
                  className={`dpad-arm dpad-${d}`}
                  data-on={dpadDir === d ? '1' : undefined}
                  aria-label={d}
                  onClick={(e) => {
                    if (e.detail === 0) sendKey(d);
                  }}
                >
                  {d === 'up' ? '▲' : d === 'down' ? '▼' : d === 'left' ? '◀' : '▶'}
                </button>
              ))}
              <span className="dpad-hub" aria-hidden="true">◇</span>
            </div>
          </div>

          <div className="t-act">
            <div className="act-grid">
              <PadButton
                label="TOOL"
                icon="swap"
                iconColor="#c0c0c0"
                title="Next tool (Tab)"
                className="act-tool"
                onPress={() => press('tab')}
              />
              <PadButton
                label="USE"
                icon={hud.tool ? toolIconId(hud.tool) : 'hoe'}
                iconColor="#ff9900"
                title="Use the equipped tool (Space)"
                className="act-use"
                onPress={() => press('space')}
              />
              <PadButton
                label={hud.typing ? 'SKIP' : hud.modal ? 'BACK' : 'DIARY'}
                icon="diary"
                iconColor="#e0e0e0"
                title={hud.modal ? 'Back / cancel (Esc)' : 'Diary & pause menu (Esc)'}
                className="act-menu"
                onPress={() => press('esc')}
              />
              <PadButton
                label={hud.label}
                icon={hud.label === 'WATER' ? 'watering_can' : 'act'}
                iconColor="#00ffff"
                title={`${hud.label} (context action)`}
                className="act-a"
                onPress={pressAction}
              />
            </div>
          </div>
        </>
      )}

      <CloudSavesModal
        open={cloudOpen}
        gameStarted={hud.started}
        onClose={closeCloudModal}
        onLoadedCloudSave={handleLoadedCloudSave}
      />

      {/* Only an engine error ends up here. Nothing was saved by it, so say what is still safe. */}
      {crashed && (
        <div role="alert" className="fixed inset-0 bg-[#000000]/95 flex flex-col items-center justify-center p-6 text-center z-50">
          <div className="text-[#ff9900] text-xl font-bold mb-4 font-mono">The game hit an error</div>
          <p className="text-[#c0c0c0] max-w-md mb-6 font-mono text-sm">
            Your last save is still in this browser. Reload, then choose Continue to pick up from it.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="bg-[#404040] hover:bg-[#606060] text-[#d0d0d0] border border-[#606060] px-6 py-2.5 rounded-lg font-mono"
          >
            Reload
          </button>
        </div>
      )}
    </div>
  );
}
