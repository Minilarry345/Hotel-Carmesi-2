export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'note'
  | 'puzzle'
  | 'cctv'
  | 'elevator_keypad'
  | 'elevator_ending'
  | 'building_bridge'
  | 'finale_cutscene'
  | 'bridge_collapse'
  | 'jumpscare'
  | 'caught'
  | 'victory';

export type KeyId = 'bronze' | 'silver' | 'crimson';

export type PuzzleId = 'safe_bronze' | 'tomos_silver' | 'breaker_gate' | 'valves_crimson';

export type F2ColorId = 'red' | 'blue' | 'green' | 'yellow';

export const F2_COLOR_META: Record<F2ColorId, { name: string; hex: string; darkBg: string }> = {
  red: { name: 'Rojo', hex: '#ef4444', darkBg: '#3b0e12' },
  blue: { name: 'Azul', hex: '#38bdf8', darkBg: '#0b2538' },
  green: { name: 'Verde', hex: '#4ade80', darkBg: '#0d2e1b' },
  yellow: { name: 'Amarillo', hex: '#facc15', darkBg: '#332807' },
};

export interface F2PaperInfo {
  id: string;
  title: string;
  location: string;
  colorId?: F2ColorId;
  digit?: number;
  combo?: [F2ColorId, F2ColorId, F2ColorId, F2ColorId];
  body: string;
}

export interface CameraFeedInfo {
  id: string;
  code: string;
  name: string;
  zone: string;
  pos: [number, number, number];
  lookAt: [number, number, number];
  tint?: string;
}

export interface KeyInfo {
  id: KeyId;
  name: string;
  shortName: string;
  color: string;
  origin: string;
}

export const MASTER_KEYS: Record<KeyId, KeyInfo> = {
  bronze: {
    id: 'bronze',
    name: 'Llave de Bronce',
    shortName: 'Bronce',
    color: '#d49a45',
    origin: 'Caja fuerte de Recepción',
  },
  silver: {
    id: 'silver',
    name: 'Llave de Plata',
    shortName: 'Plata',
    color: '#d2d8e0',
    origin: 'Vitrina de la Biblioteca',
  },
  crimson: {
    id: 'crimson',
    name: 'Llave Carmesí',
    shortName: 'Carmesí',
    color: '#e52437',
    origin: 'Relicario de Calderas',
  },
};

export interface LoreNote {
  id: string;
  title: string;
  location: string;
  date: string;
  body: string;
  clueTag?: string;
  puzzleId?: PuzzleId;
  cellX: number;
  cellZ: number;
  offsetX?: number;
  offsetZ?: number;
  y?: number;
}

export interface SecretPassageInfo {
  id: string;
  name: string;
  discovered: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  keys: KeyId[];
  notesFound: string[];
  passagesFound: string[];
  puzzlesSolved: PuzzleId[];
  activeNote: LoreNote | null;
  activePuzzle: PuzzleId | null;
  battery: number; // 0..100
  flashlightOn: boolean;
  stamina: number; // 0..100
  health: number; // 0..100
  crouching: boolean;
  hiding: boolean;
  oxygen: number; // 0..20 seconds remaining in wardrobe
  caughtReason: 'monster' | 'listener' | 'suffocated' | null;
  pointerLocked: boolean;
  fearLevel: number; // 0..1
  nearestMonsterDist: number;
  promptText: string | null;
  promptSubtext: string | null;
  statusMessage: string | null;
  elapsedSeconds: number;
  currentRoom: string;
  currentFloor: 'forest' | 'f1' | 'secret' | 'f2';
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  exploredCells: boolean[];
  f2ExploredCells: boolean[];
  mapCols: number;
  mapRows: number;
  cellSize: number;
  monsterAlert: 'sleeping' | 'patrol' | 'suspicious' | 'chase' | 'returning';
  monsterAwakeTimer: number; // 0..25 seconds remaining before returning to sleep
  monsterX: number;
  monsterZ: number;
  gateUnlocked: boolean;
  exitUnlocks: number; // 0..3
  escapeActive: boolean;
  bridgeCollapsed: boolean;
  bridgeBuilt: boolean;
  planksCollected: number;
  planksTotal: number;
  ropesCollected: number;
  ropesTotal: number;
  remainingPlankPositions: { x: number; z: number }[];
  remainingRopePositions: { x: number; z: number }[];
  f2RoomsVisited: string[];
  returnedToHotel: boolean;
  secretRoomFound: boolean;
  activeCameraIndex: number;
  cameraFeeds: CameraFeedInfo[];
  f2CorpsesCarried: number;
  f2CorpsesPlaced: number;
  f2CorpsesTotal: number;
  f2BatteriesCollected: number;
  f2BatteriesTotal: number;
  f2PowerRestored: boolean;
  f2HasAccessCard: boolean;
  f2CardScanned: boolean;
  f2PapersFound: string[];
  f2ActivePaper: F2PaperInfo | null;
  f2ElevatorUnlocked: boolean;
  f2ListenerAlert: 'patrol' | 'investigate' | 'chase';
  f2ListenerDist: number;
  f2ListenerX: number;
  f2ListenerZ: number;
  f2NoiseLevel: number;
  puzzleCodes: PuzzleCodes;
  bestTimeSeconds: number | null;
}

export type GraphicsQuality = 'auto' | 'high' | 'medium' | 'low' | 'very_low';

export const GRAPHICS_QUALITY_OPTIONS: ReadonlyArray<{
  id: GraphicsQuality;
  label: string;
  desc: string;
}> = [
  { id: 'auto', label: 'Auto', desc: 'Optimizado automáticamente para celular o computadora' },
  { id: 'high', label: 'Alta', desc: 'Sombras ligeras y brillo suave (PC recomendado)' },
  { id: 'medium', label: 'Medio', desc: 'Fluido sin sombras ni efectos pesados' },
  { id: 'low', label: 'Bajo', desc: 'Muy fluido para celulares y laptops básicas' },
  { id: 'very_low', label: 'Muy bajo', desc: 'Máximo rendimiento con menor resolución' },
];

export interface GameSettings {
  muted: boolean;
  volume: number; // 0..1
  graphicsQuality: GraphicsQuality;
  sensitivity: number; // 0.4..2.0
  exposureBoost: number; // 0.85..1.55
  showControls: boolean;
}

export interface FloorCell {
  type: 'wall' | 'floor' | 'secret_floor' | 'red_floor' | 'door' | 'secret_door' | 'gate' | 'exit';
  roomId: string;
  roomName: string;
  surface: 'marble' | 'wood' | 'stone' | 'carpet';
}

export interface InteractableMeta {
  kind:
    | 'note'
    | 'puzzle'
    | 'door'
    | 'secret_bookcase'
    | 'secret_painting'
    | 'wardrobe'
    | 'battery'
    | 'exit'
    | 'gate_panel'
    | 'bridge_lever'
    | 'bridge_build'
    | 'wood_plank'
    | 'rope'
    | 'cctv_console'
    | 'f2_corpse'
    | 'f2_tomb'
    | 'f2_power_battery'
    | 'f2_power_panel'
    | 'f2_access_card'
    | 'f2_card_scanner'
    | 'f2_color_paper'
    | 'f2_combo_paper'
    | 'f2_elevator_keypad'
    | 'f2_elevator_door';
  id: string;
  label: string;
  sublabel?: string;
}

export type TomeSymbol = 'luna' | 'llave' | 'rosa' | 'corona';

export const TOME_LABELS: Record<TomeSymbol, string> = {
  luna: 'Luna',
  llave: 'Llave',
  rosa: 'Rosa',
  corona: 'Corona',
};

export interface PuzzleCodes {
  safeDigits: [number, number, number, number];
  tomeOrder: [TomeSymbol, TomeSymbol, TomeSymbol, TomeSymbol];
  breakerWatts: [number, number, number, number];
  breakerTarget: [boolean, boolean, boolean, boolean];
  breakerVoltage: number;
  valveTargets: [number, number, number];
  f2ColorDigits: Record<F2ColorId, number>;
  f2ColorCombo: [F2ColorId, F2ColorId, F2ColorId, F2ColorId];
}

/** Generate fresh random, uniquely solvable codes for every puzzle on each new game. */
export function generateRandomPuzzleCodes(): PuzzleCodes {
  // 1. Safe: 4 random digits (avoid all identical)
  let safeDigits: [number, number, number, number] = [0, 0, 0, 0];
  do {
    safeDigits = [
      Math.floor(Math.random() * 10),
      Math.floor(Math.random() * 10),
      Math.floor(Math.random() * 10),
      Math.floor(Math.random() * 10),
    ];
  } while (safeDigits.every((d) => d === safeDigits[0]));

  // 2. Tome symbols: Fisher-Yates shuffle
  const syms: TomeSymbol[] = ['luna', 'llave', 'rosa', 'corona'];
  for (let i = syms.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [syms[i], syms[j]] = [syms[j], syms[i]];
  }
  const tomeOrder = syms as [TomeSymbol, TomeSymbol, TomeSymbol, TomeSymbol];

  // 3. Breaker switches: pick 4 distinct wattages + target subset with a UNIQUE matching sum
  const pool = [15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
  let breakerWatts: [number, number, number, number] = [45, 25, 35, 40];
  let breakerTarget: [boolean, boolean, boolean, boolean] = [true, false, true, true];
  let breakerVoltage = 120;

  for (let attempt = 0; attempt < 120; attempt++) {
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    const watts: [number, number, number, number] = [copy[0], copy[1], copy[2], copy[3]];
    const targetMask = 1 + Math.floor(Math.random() * 14);
    const onCount =
      ((targetMask >> 0) & 1) +
      ((targetMask >> 1) & 1) +
      ((targetMask >> 2) & 1) +
      ((targetMask >> 3) & 1);
    if (onCount < 2 || onCount > 3) continue;

    let targetSum = 0;
    for (let b = 0; b < 4; b++) {
      if ((targetMask >> b) & 1) targetSum += watts[b];
    }

    // Verify uniqueness across all 16 combinations
    let matchCount = 0;
    for (let m = 0; m < 16; m++) {
      let s = 0;
      for (let b = 0; b < 4; b++) {
        if ((m >> b) & 1) s += watts[b];
      }
      if (s === targetSum) matchCount++;
    }

    if (matchCount === 1) {
      breakerWatts = watts;
      breakerTarget = [
        Boolean((targetMask >> 0) & 1),
        Boolean((targetMask >> 1) & 1),
        Boolean((targetMask >> 2) & 1),
        Boolean((targetMask >> 3) & 1),
      ];
      breakerVoltage = targetSum;
      break;
    }
  }

  // 4. Steam pressure valves: 3 values in 1..6 bar (avoid all identical)
  let valveTargets: [number, number, number] = [3, 5, 2];
  do {
    valveTargets = [
      1 + Math.floor(Math.random() * 6),
      1 + Math.floor(Math.random() * 6),
      1 + Math.floor(Math.random() * 6),
    ];
  } while (valveTargets[0] === valveTargets[1] && valveTargets[1] === valveTargets[2]);

  // 5. Floor 2 color-coded elevator digits & sequence
  const f2ColorDigits: Record<F2ColorId, number> = {
    red: Math.floor(Math.random() * 10),
    blue: Math.floor(Math.random() * 10),
    green: Math.floor(Math.random() * 10),
    yellow: Math.floor(Math.random() * 10),
  };
  if (
    f2ColorDigits.red === f2ColorDigits.blue &&
    f2ColorDigits.blue === f2ColorDigits.green &&
    f2ColorDigits.green === f2ColorDigits.yellow
  ) {
    f2ColorDigits.yellow = (f2ColorDigits.yellow + 3) % 10;
  }
  const colorOrder: F2ColorId[] = ['red', 'blue', 'green', 'yellow'];
  for (let i = colorOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [colorOrder[i], colorOrder[j]] = [colorOrder[j], colorOrder[i]];
  }
  const f2ColorCombo = colorOrder as [F2ColorId, F2ColorId, F2ColorId, F2ColorId];

  return {
    safeDigits,
    tomeOrder,
    breakerWatts,
    breakerTarget,
    breakerVoltage,
    valveTargets,
    f2ColorDigits,
    f2ColorCombo,
  };
}
