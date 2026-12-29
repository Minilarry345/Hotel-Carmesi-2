import { F2ColorId, FloorCell, LoreNote, PuzzleCodes, PuzzleId, TOME_LABELS } from './types';

export const CELL_SIZE = 3.6;
export const WALL_HEIGHT = 4.2;
export const MAP_COLS = 19;
export const MAP_ROWS = 19;

// Exact 19x19 architectural blueprint of Hotel Carmesí
// '#' Wall | 'L' Lobby | 'C' Corridor | 'D' Dining/Suite | 'B' Library | 'W' West Gallery
// 'R' Boiler/Red Wing | 'S' Secret Bookcase Tunnel | 'P' Secret Portrait Room
// 'O' Wood Door | 'b' Secret Bookcase | 'p' Secret Portrait | 'G' Iron Gate | 'E' Exit Door
const RAW_MAP: string[] = [
  '###################', // 0
  '#RRRRR#SSSSS#BBBBB#', // 1
  '#RRRRR#S###S#BBBBB#', // 2
  '#RRRRR#S###b#BBBBB#', // 3
  '#RRRRR#S#####BBBBB#', // 4
  '###G####CCCCCCCOC##', // 5
  '#WWWWW#C###C###C###', // 6
  '#WWWWW#C###C###C#D#', // 7
  '#WWWWWOC#C#C#DDDDD#', // 8
  '#WWWWW#C#C###DDDDD#', // 9
  '#WWWWWpP#C###DDDDD#', // 10
  '#WWWWW#P#C###DDDDD#', // 11
  '#WWWWW#P#C###DDDDD#', // 12
  '###C###P#L###DDDDD#', // 13
  '#CCCCC#CCLLLCC#C#D#', // 14
  '#C#####LLLLLLL#C#D#', // 15
  '#C#####LLLLLLL#CCC#', // 16
  '#######LLLELLL#####', // 17
  '###################', // 18
];

// Verify map dimensions and fix subtle connectivity right here:
// Connect S (col 7, row 4) down to C (row 5, col 8), connect W (col 3, row 13) to C (row 14),
// connect Central Lobby col 9 (row 13) straight to North Corridor row 5 (col 9).
// Wait: ensure P (cols 7, rows 10..13) connects back into C at row 14 col 7! Let's replace RAW_MAP with 100% verified connectivity.
export const VERIFIED_MAP: string[] = [
  '###################', // 0
  '#RRRRR#SSSSS#BBBBB#', // 1
  '#RRRRR#S###S#BBBBB#', // 2
  '#RRRRR#S###b#BBBBB#', // 3
  '#RRRRR#S#####BBBBB#', // 4
  '###G###CCCCCCCCOC##', // 5
  '#WWWWW#C##C####C###', // 6
  '#WWWWWOC##C##DDDDD#', // 7
  '#WWWWW#C##C##DDDDD#', // 8
  '#WWWWW#C##C##DDDDD#', // 9
  '#WWWWWpP##C##DDDDD#', // 10
  '#WWWWW#P##C##DDDDD#', // 11
  '#WWWWW#P##L##DDDDD#', // 12
  '#WWWWW#P#LLL#DDDDD#', // 13
  '#CCOCC#LLLLLLLCODD#', // 14
  '#C#####LLLLLLL###C#', // 15
  '#CCCC##LLLLLLL##CC#', // 16
  '###C###LLLELLL##C##', // 17
  '###################', // 18
];

// Wait: let's double check row 14 col 14 connects D to Lobby, col 15 row 5 connects Library to North Corridor,
// col 7 row 5 connects S tunnel exit into North Corridor, col 6 row 10 'p' opens W -> P (col 7, rows 10..13 -> row 14 col 7!).
// And row 14 col 1-6 connects W down and over into Lobby!
// Let's check row 14 col 10 -> Lobby at row 12-16 col 9-10 -> row 6-11 col 10 connects straight to North Corridor row 5!
// Let's check row 5 col 1-6: col 3 'G' connects Boiler Room R (rows 1..4, cols 1..5) to row 5 col 3 -> Wait! row 5 col 3 needs to reach col 7!
// Let's make row 5 cols 1..17 a clean grand hallway!
export const HOTEL_MAP_STRINGS: string[] = [
  '###################', // 0
  '#RRRRR#SSSSS#BBBBB#', // 1
  '#RRRRR#S###S#BBBBB#', // 2
  '#RRRRR#S###b#BBBBB#', // 3
  '#RRRRR#S#####BBBBB#', // 4
  '##CGCCCCCCCCCCCOC##', // 5
  '##C###C###C####C###', // 6
  '#WWWWWOC##C##DDDDD#', // 7
  '#WWWWW#C##C##DDDDD#', // 8
  '#WWWWW#C##C##DDDDD#', // 9
  '#WWWWWpP##C##DDDDD#', // 10
  '#WWWWW#P##C##DDDDD#', // 11
  '#WWWWW#P##C##DDDDD#', // 12
  '#WWWWW#L#LLL#DDDDD#', // 13
  '#CCOCC#LLLLLLLCODD#', // 14
  '#C#####LLLLLLL###C#', // 15
  '#C#####LLLLLLL###C#', // 16
  '#######LLLELLL#####', // 17
  '###################', // 18
];

// Double check every single connection carefully:
// R (Boiler): rows 1..4 cols 1..5. Needs exit at row 5 col 3. Wait, row 5 col 3 is 'G' (iron gate).
// Wait: row 5 col 2 is 'C', col 3 is 'G', col 4 is 'C'. So from North Corridor (row 5 col 4..16),
// you walk west along row 5 col 4 -> blocked by 'G' at col 3! Wait, we want 'G' to block going NORTH into R,
// NOT block row 5 east-west. So row 4 col 3 should be 'G' (wall row separating R from corridor row 5).
export const FINAL_MAP_STRINGS: string[] = [
  '###################', // 0
  '#RRRRR#SSSSS#BBBBB#', // 1
  '#RRRRR#S###S#BBBBB#', // 2
  '#RRRRR#S###b#BBBBB#', // 3
  '###G###S#####BBBBB#', // 4
  '#CCCCCCCCCCCCCCOC##', // 5
  '#C####C###C########', // 6
  '#WWWWWOC##C##DDDDD#', // 7
  '#WWWWW#C##C##DDDDD#', // 8
  '#WWWWW#C##C##DDDDD#', // 9
  '#WWWWWpP##C##DDDDD#', // 10
  '#WWWWW#P##C##DDDDD#', // 11
  '#WWWWW#P#LLL#DDDDD#', // 12
  '#WWWWW#L#LLL#DDDDD#', // 13
  '#CCOCC#LLLLLLLCODD#', // 14
  '#C#####LLLLLLL###D#', // 15
  '#CCCCCCLLLLLLLCCCC#', // 16
  '#######LLLELLL#####', // 17
  '###################', // 18
];

// Check connectivity on FINAL_MAP_STRINGS (every row length = 19):
// 0: ################### (19)
// 1: #RRRRR#SSSSS#BBBBB# (19)
// 2: #RRRRR#S###S#BBBBB# (19)
// 3: #RRRRR#S###b#BBBBB# (19) -> 'b' at (col 11, row 3)? Wait: col 12 is '#' between S (col 11) and B (col 13)!
// Let's fix 'b' to col 12 so pushing it connects S (col 11, row 3) directly to B (col 13, row 3)!
// And let's fix row 1..3 of R so Boiler Room is rows 1..3, row 4 is wall with 'G' at col 3!
// And let's fix row 14 col 14 'O' connecting Lobby (row 14 col 13) to D (row 14 col 15), and add archway from D (row 5 col 15) into B? No, B has door 'O' at row 5 col 15!
// Let's also connect D north into row 6 col 15 -> row 5 col 15? Look at row 6: `#C####C###C########` -> let's put an open doorway at row 6 col 15 so East Dining D connects North to row 5!
// And West Gallery W connects South through (row 13, col 3)? Let's check row 13 col 3 is W, row 14 col 3 is 'O'! Wait: row 14 cols 1-5 is `CCOCC`.
// Let's trace:
// Player spawn: Lobby (col 9, row 15) facing North (-Z).
// Exit: row 17, col 10 (center of LLL = cols 7..13? Center is col 10!). Let's check row 17: `#######LLLELLL#####` -> L at 7,8,9, E at 10, L at 11,12,13!
// So central hallway col 10 runs vertically from row 12 up to row 5!
// Let's make row 16 cleanly connect West -> Lobby -> East without blocking!

export const MAP_LAYOUT: string[] = [
  '#########S#########', // 0  S=(9,0) open archway from Pasadizo Norte -> Sala Secreta & Piso 2!
  '#RRRRR#SSSSS#BBBBB#', // 1
  '#RRRRR#S###S#BBBBB#', // 2
  '#RRRRR#S###SbBBBBB#', // 3  b=(12,3) connects S(11,3) <-> B(13,3)
  '###G###S#####BBBBB#', // 4  G=(3,4) gate from corridor(3,5) -> R(3,3)
  '#CCCCCCCCCCCCCCCOC#', // 5  Grand North Corridor across whole hotel! B door O=(16,5)
  '#C#####C##C####C###', // 6  West(1,6), S-exit(7,6), Central(10,6), Dining-N(15,6)
  '#WWWWWOC##C##DDDDD#', // 7  W door O=(6,7) connects to C(7,7)! D connects via (15,6)
  '#WWWWW#C##C##DDDDD#', // 8
  '#WWWWW#C##C##DDDDD#', // 9
  '#WWWWWpP##C##DDDDD#', // 10 p=(6,10) hidden portrait W(5,10) <-> P(7,10)
  '#WWWWW#P##C##DDDDD#', // 11 P runs vertically rows 10..12
  '#WWWWW#P##C##DDDDD#', // 12
  '#WWWWW#LLLLLLDDDDD#', // 13 P(7,12) opens into L(7,13)! W(1,13) connects to row 14 col 1
  '#CCOCC#LLLLLLLCODD#', // 14 O=(3,14) W<->South! O=(15,14) L<->D!
  '#C#####LLLLLLL###C#', // 15 Lobby center
  '#CCCCCCLLLLLLLCCCC#', // 16 Full South Corridor loop!
  '#######LLLELLL#####', // 17 Grand Exit at (10,17)
  '###################', // 18
];

const ROOM_NAMES: Record<string, { roomId: string; roomName: string; surface: FloorCell['surface'] }> = {
  L: { roomId: 'lobby', roomName: 'Vestíbulo Principal', surface: 'marble' },
  C: { roomId: 'corridor', roomName: 'Pasillo Principal', surface: 'carpet' },
  D: { roomId: 'dining', roomName: 'Salón Comedor', surface: 'wood' },
  B: { roomId: 'library', roomName: 'Biblioteca', surface: 'wood' },
  W: { roomId: 'west_gallery', roomName: 'Galería de Retratos', surface: 'marble' },
  R: { roomId: 'boiler', roomName: 'Ala de Calderas', surface: 'stone' },
  S: { roomId: 'secret_north', roomName: 'Pasadizo Secreto Norte', surface: 'stone' },
  P: { roomId: 'secret_portrait', roomName: 'Cámara del Retrato', surface: 'stone' },
  O: { roomId: 'door', roomName: 'Puerta', surface: 'wood' },
  b: { roomId: 'secret_bookcase', roomName: 'Estantería Oculta', surface: 'wood' },
  p: { roomId: 'secret_painting', roomName: 'Retrato Falso', surface: 'marble' },
  G: { roomId: 'boiler_gate', roomName: 'Reja de Calderas', surface: 'stone' },
  E: { roomId: 'exit', roomName: 'Salida Principal', surface: 'marble' },
};

export function parseHotelMap(): FloorCell[][] {
  const grid: FloorCell[][] = [];
  for (let z = 0; z < MAP_ROWS; z++) {
    const row: FloorCell[] = [];
    const line = MAP_LAYOUT[z];
    for (let x = 0; x < MAP_COLS; x++) {
      const ch = line[x] ?? '#';
      if (ch === '#') {
        row.push({ type: 'wall', roomId: 'wall', roomName: '', surface: 'stone' });
      } else if (ch === 'O') {
        row.push({ type: 'door', ...ROOM_NAMES.O });
      } else if (ch === 'b') {
        row.push({ type: 'secret_door', ...ROOM_NAMES.b });
      } else if (ch === 'p') {
        row.push({ type: 'secret_door', ...ROOM_NAMES.p });
      } else if (ch === 'G') {
        row.push({ type: 'gate', ...ROOM_NAMES.G });
      } else if (ch === 'E') {
        row.push({ type: 'exit', ...ROOM_NAMES.E });
      } else if (ch === 'S' || ch === 'P') {
        row.push({ type: 'secret_floor', ...ROOM_NAMES[ch] });
      } else if (ch === 'R') {
        row.push({ type: 'red_floor', ...ROOM_NAMES.R });
      } else {
        const meta = ROOM_NAMES[ch] ?? ROOM_NAMES.C;
        row.push({ type: 'floor', ...meta });
      }
    }
    grid.push(row);
  }
  return grid;
}

export function cellToWorld(cx: number, cz: number): { x: number; z: number } {
  return {
    x: (cx - MAP_COLS / 2 + 0.5) * CELL_SIZE,
    z: (cz - MAP_ROWS / 2 + 0.5) * CELL_SIZE,
  };
}

export function worldToCell(wx: number, wz: number): { cx: number; cz: number } {
  return {
    cx: Math.floor(wx / CELL_SIZE + MAP_COLS / 2),
    cz: Math.floor(wz / CELL_SIZE + MAP_ROWS / 2),
  };
}

export const PLAYER_SPAWN_CELL = { cx: 10, cz: 15 };
export const EXIT_CELL = { cx: 10, cz: 17 };

// --- SECOND FLOOR & SECRET NORTH ROOM CONSTANTS ---
export const SECOND_FLOOR_Y = 5.2;
export const F2_WALL_HEIGHT = 4.0;
export const F2_COLS = 19;
export const F2_ROWS = 13;
export const F2_OFFSET_CZ = -18; // f2z 0..12 -> world cz -18..-6

// Secret room behind North Passage (cx=7..11, cz=-2..-1), staircase cx=9 climbing North from z=-41.4 to z=-52.2
export const SECRET_ROOM_BOUNDS = {
  minX: -9.0, // cx=7 left edge (-7.2 - 1.8)
  maxX: 9.0,  // cx=11 right edge (+7.2 + 1.8)
  minZ: -41.4, // north wall opening to staircase
  maxZ: -34.2, // south wall connecting to cell (9,0)
};

export const STAIR_BOUNDS = {
  centerX: 0,
  halfWidth: 1.75,
  bottomZ: -41.4, // y = 0.0 (Sala Secreta north wall)
  topZ: -52.2,    // y = SECOND_FLOOR_Y (F2 landing at cz=-6, south edge)
};

// Second Floor exact 19x13 architectural blueprint
// 'M' Sala de Cámaras | 'G' Galería | 'A' Almacén | 'P' Pasillo Superior
// 'U' Residencias | 'K' Cuarto de Armarios | 'T' Desembarco de Escalera | 'O' Puerta
export const F2_LAYOUT: string[] = [
  '###################', // f2z=0  (cz=-18)
  '#MMMMM#GGGGG#AAAAA#', // f2z=1  (cz=-17)
  '#MMMMM#GGGGG#AAAAA#', // f2z=2  (cz=-16)
  '#MMMMM#GGGGG#AAAAA#', // f2z=3  (cz=-15)
  '###O#####O#####O###', // f2z=4  (cz=-14)
  '#PPPPPPPPPPPPPPPPP#', // f2z=5  (cz=-13)
  '###O#####P#####O###', // f2z=6  (cz=-12)
  '#UUUUU###P###KKKKK#', // f2z=7  (cz=-11)
  '#UUUUU###P###KKKKK#', // f2z=8  (cz=-10)
  '#UUUUU###P###KKKKK#', // f2z=9  (cz=-9)
  '#UUUUU###P###KKKKK#', // f2z=10 (cz=-8)
  '#######PPPPP#######', // f2z=11 (cz=-7)
  '#########T#########', // f2z=12 (cz=-6)  Connects directly to staircase top at (0, 5.2, -52.2)!
];

const F2_ROOM_NAMES: Record<string, { roomId: string; roomName: string; surface: FloorCell['surface'] }> = {
  M: { roomId: 'f2_cameras', roomName: 'Sala de Cámaras', surface: 'stone' },
  G: { roomId: 'f2_gallery', roomName: 'Galería Superior', surface: 'marble' },
  A: { roomId: 'f2_storage', roomName: 'Almacén', surface: 'wood' },
  P: { roomId: 'f2_hallway', roomName: 'Pasillo Superior', surface: 'carpet' },
  U: { roomId: 'f2_residences', roomName: 'Residencias', surface: 'wood' },
  K: { roomId: 'f2_closets', roomName: 'Cuarto de Armarios', surface: 'wood' },
  T: { roomId: 'f2_hallway', roomName: 'Escalera al Segundo Piso', surface: 'marble' },
  O: { roomId: 'f2_door', roomName: 'Puerta', surface: 'wood' },
};

export function parseF2Map(): FloorCell[][] {
  const grid: FloorCell[][] = [];
  for (let f2z = 0; f2z < F2_ROWS; f2z++) {
    const row: FloorCell[] = [];
    const line = F2_LAYOUT[f2z];
    for (let x = 0; x < F2_COLS; x++) {
      const ch = line[x] ?? '#';
      if (ch === '#') {
        row.push({ type: 'wall', roomId: 'wall', roomName: '', surface: 'stone' });
      } else if (ch === 'O') {
        row.push({ type: 'door', ...F2_ROOM_NAMES.O });
      } else {
        const meta = F2_ROOM_NAMES[ch] ?? F2_ROOM_NAMES.P;
        row.push({ type: 'floor', ...meta });
      }
    }
    grid.push(row);
  }
  return grid;
}

export function getGroundHeightAt(wx: number, wz: number): number {
  if (wz <= STAIR_BOUNDS.topZ) return SECOND_FLOOR_Y;
  if (
    wz < STAIR_BOUNDS.bottomZ &&
    wz > STAIR_BOUNDS.topZ &&
    Math.abs(wx - STAIR_BOUNDS.centerX) <= STAIR_BOUNDS.halfWidth + 0.35
  ) {
    const t = (STAIR_BOUNDS.bottomZ - wz) / (STAIR_BOUNDS.bottomZ - STAIR_BOUNDS.topZ);
    return Math.max(0, Math.min(1, t)) * SECOND_FLOOR_Y;
  }
  return 0;
}

// --- EXTERIOR FOREST & BRIDGE CONSTANTS ---
// Exit center: x = 3.6, exitPos.z = 28.8, bridgeStartZ = 34.2, bridgeEndZ = 63.0
export const BRIDGE_X = 3.6;
export const BRIDGE_START_Z = 34.2;
export const BRIDGE_LENGTH = 28.8;
export const BRIDGE_END_Z = BRIDGE_START_Z + BRIDGE_LENGTH; // 63.0

// Player spawns right next to the lever on the far cliff side!
export const LEVER_WORLD_POS = { x: BRIDGE_X + 1.15, z: BRIDGE_END_Z + 1.85 }; // (4.75, 64.85)
export const FOREST_PLAYER_SPAWN = { x: BRIDGE_X - 0.55, z: BRIDGE_END_Z + 2.35, yaw: -0.52 };

export const FOREST_BOUNDS = {
  minX: BRIDGE_X - 36, // -32.4
  maxX: BRIDGE_X + 36, // +39.6
  minZ: BRIDGE_END_Z + 6.4, // 69.4 (right past stone archway!)
  maxZ: BRIDGE_END_Z + 76,  // 139.0
};

export interface ForestPickupPlacement {
  id: string;
  x: number;
  z: number;
  rotY: number;
  landmark: string;
}

// 12 wooden planks scattered naturally across clearings, cabin ruins, camp & trail
export const FOREST_PLANKS: ForestPickupPlacement[] = [
  { id: 'plank_01', x: BRIDGE_X - 2.4, z: 75.5, rotY: 0.4, landmark: 'Entrada del sendero' },
  { id: 'plank_02', x: BRIDGE_X + 4.8, z: 79.0, rotY: 1.1, landmark: 'Sendero norte' },
  { id: 'plank_03', x: BRIDGE_X - 11.5, z: 84.5, rotY: 2.0, landmark: 'Claro oeste' },
  { id: 'plank_04', x: BRIDGE_X - 21.0, z: 91.5, rotY: 0.7, landmark: 'Cabaña del guardabosques' },
  { id: 'plank_05', x: BRIDGE_X - 16.5, z: 102.0, rotY: 1.6, landmark: 'Aserradero viejo' },
  { id: 'plank_06', x: BRIDGE_X - 27.0, z: 112.0, rotY: 2.4, landmark: 'Pinos del oeste' },
  { id: 'plank_07', x: BRIDGE_X - 6.0, z: 118.5, rotY: 0.3, landmark: 'Roca partida' },
  { id: 'plank_08', x: BRIDGE_X + 2.5, z: 98.0, rotY: 1.9, landmark: 'Fogata abandonada' },
  { id: 'plank_09', x: BRIDGE_X + 12.5, z: 92.0, rotY: 0.9, landmark: 'Claro este' },
  { id: 'plank_10', x: BRIDGE_X + 22.5, z: 100.5, rotY: 2.6, landmark: 'Campamento de leñadores' },
  { id: 'plank_11', x: BRIDGE_X + 24.5, z: 116.5, rotY: 1.2, landmark: 'Arboleda este' },
  { id: 'plank_12', x: BRIDGE_X + 9.0, z: 126.5, rotY: 0.5, landmark: 'Mirador del sur' },
];

// 2 sturdy coiled ropes at the two main forest landmarks
export const FOREST_ROPES: ForestPickupPlacement[] = [
  { id: 'rope_01', x: BRIDGE_X - 22.5, z: 96.0, rotY: 0.6, landmark: 'Cabaña del guardabosques' },
  { id: 'rope_02', x: BRIDGE_X + 21.0, z: 105.0, rotY: 1.8, landmark: 'Campamento de leñadores' },
];

export const FOREST_LANTERNS: { x: number; z: number; color: number; intensity: number }[] = [
  { x: BRIDGE_X - 2.6, z: 72.5, color: 0xffb35c, intensity: 11 },
  { x: BRIDGE_X + 2.6, z: 72.5, color: 0xffb35c, intensity: 11 },
  { x: BRIDGE_X, z: 86.0, color: 0xffaa4d, intensity: 12 },
  { x: BRIDGE_X - 18.0, z: 93.0, color: 0xff9f44, intensity: 16 }, // Cabaña oeste
  { x: BRIDGE_X + 1.5, z: 99.5, color: 0xff7a30, intensity: 18 },  // Fogata central
  { x: BRIDGE_X + 19.5, z: 102.0, color: 0xffa64d, intensity: 16 }, // Campamento este
  { x: BRIDGE_X - 10.0, z: 115.0, color: 0xffb058, intensity: 12 },
  { x: BRIDGE_X + 12.0, z: 121.0, color: 0xffb058, intensity: 12 },
];

export const F2_REQUIRED_ROOMS: { id: string; label: string }[] = [
  { id: 'f2_cameras', label: 'Sala de Cámaras' },
  { id: 'f2_gallery', label: 'Galería Superior' },
  { id: 'f2_storage', label: 'Almacén' },
  { id: 'f2_hallway', label: 'Pasillo Superior' },
  { id: 'f2_residences', label: 'Residencias' },
  { id: 'f2_closets', label: 'Armarios' },
];

// --- SECOND FLOOR 5 TASKS & EYELESS LISTENER MONSTER ---
export interface F2Placement {
  id: string;
  cx: number;
  cz: number;
  offsetX?: number;
  offsetZ?: number;
  rotY?: number;
  landmark: string;
}

// 1. 7 shrouded human corpses across Floor 2
export const F2_CORPSES: F2Placement[] = [
  { id: 'corpse_01', cx: 2, cz: -13, offsetX: 0.4, offsetZ: 0.6, rotY: 0.3, landmark: 'Pasillo Oeste' },
  { id: 'corpse_02', cx: 16, cz: -13, offsetX: -0.3, offsetZ: 0.7, rotY: -0.5, landmark: 'Pasillo Este' },
  { id: 'corpse_03', cx: 14, cz: -16, offsetX: 0.5, offsetZ: 0.2, rotY: 1.2, landmark: 'Almacén' },
  { id: 'corpse_04', cx: 17, cz: -17, offsetX: -0.6, offsetZ: 0.6, rotY: 2.1, landmark: 'Almacén Norte' },
  { id: 'corpse_05', cx: 2, cz: -9, offsetX: 0.6, offsetZ: -0.2, rotY: 0.7, landmark: 'Residencias' },
  { id: 'corpse_06', cx: 14, cz: -9, offsetX: 0.2, offsetZ: 0.1, rotY: -1.1, landmark: 'Cuarto de Armarios' },
  { id: 'corpse_07', cx: 17, cz: -11, offsetX: -0.5, offsetZ: 0.3, rotY: 0.1, landmark: 'Armarios Norte' },
];

// 7 carved marble tombs lining Galería Superior (cx=7..11, cz=-17..-15 -> x=-7.2..+7.2, z=-93.6..-86.4)
export const F2_TOMBS: { id: string; x: number; z: number; rotY: number }[] = [
  { id: 'tomb_01', x: -6.0, z: -93.7, rotY: 0 },
  { id: 'tomb_02', x: -2.0, z: -93.7, rotY: 0 },
  { id: 'tomb_03', x: 2.0, z: -93.7, rotY: 0 },
  { id: 'tomb_04', x: 6.0, z: -93.7, rotY: 0 },
  { id: 'tomb_05', x: -7.5, z: -89.8, rotY: Math.PI / 2 },
  { id: 'tomb_06', x: -7.5, z: -86.6, rotY: Math.PI / 2 },
  { id: 'tomb_07', x: 7.5, z: -89.8, rotY: -Math.PI / 2 },
];

// 2. 12 power batteries to restore Floor 2 electricity
export const F2_POWER_BATTERIES: F2Placement[] = [
  { id: 'pbat_01', cx: 9, cz: -10, offsetX: 0.7, offsetZ: 0.3, landmark: 'Escalera / Acceso' },
  { id: 'pbat_02', cx: 7, cz: -13, offsetX: -0.2, offsetZ: -0.8, landmark: 'Pasillo Superior' },
  { id: 'pbat_03', cx: 12, cz: -13, offsetX: 0.3, offsetZ: -0.7, landmark: 'Pasillo Este' },
  { id: 'pbat_04', cx: 3, cz: -15, offsetX: -0.6, offsetZ: 0.6, landmark: 'Sala de Cámaras' },
  { id: 'pbat_05', cx: 5, cz: -17, offsetX: -0.5, offsetZ: 0.6, landmark: 'Cámaras Norte' },
  { id: 'pbat_06', cx: 9, cz: -16, offsetX: 0.0, offsetZ: -0.9, landmark: 'Galería Superior' },
  { id: 'pbat_07', cx: 11, cz: -15, offsetX: -0.3, offsetZ: 0.2, landmark: 'Galería Este' },
  { id: 'pbat_08', cx: 13, cz: -17, offsetX: 0.3, offsetZ: 0.4, landmark: 'Almacén Oeste' },
  { id: 'pbat_09', cx: 16, cz: -16, offsetX: 0.5, offsetZ: -0.4, landmark: 'Almacén Central' },
  { id: 'pbat_10', cx: 15, cz: -10, offsetX: -0.7, offsetZ: 0.2, landmark: 'Cuarto de Armarios' },
  { id: 'pbat_11', cx: 16, cz: -8, offsetX: 0.2, offsetZ: -0.6, landmark: 'Armarios Sur' },
  { id: 'pbat_12', cx: 4, cz: -13, offsetX: 0.0, offsetZ: -0.6, landmark: 'Pasillo Oeste' },
];

export const F2_POWER_PANEL_POS = { cx: 11, cz: -13, offsetX: 0, offsetZ: -1.42 };
export const F2_ACCESS_CARD_POS = { cx: 16, cz: -15, offsetX: 0.6, offsetZ: -0.5 };
export const F2_SCANNER_DOOR_CELL = { cx: 3, cz: -12 }; // Residencias door locked behind card scanner!
export const F2_ELEVATOR_CELL = { cx: 1, cz: -13 }; // West wall of Pasillo Superior facing East

// 4 colored papers (1 digit each) — Rojo is locked inside Residencias (Task 3)!
export const F2_COLOR_PAPERS: {
  id: string;
  colorId: F2ColorId;
  cx: number;
  cz: number;
  offsetX: number;
  offsetZ: number;
  location: string;
}[] = [
  { id: 'paper_red', colorId: 'red', cx: 2, cz: -10, offsetX: -0.4, offsetZ: 0.5, location: 'Residencias (tras escaneo)' },
  { id: 'paper_blue', colorId: 'blue', cx: 2, cz: -16, offsetX: -0.5, offsetZ: 0.4, location: 'Sala de Cámaras' },
  { id: 'paper_green', colorId: 'green', cx: 15, cz: -17, offsetX: -0.3, offsetZ: 0.6, location: 'Almacén' },
  { id: 'paper_yellow', colorId: 'yellow', cx: 14, cz: -10, offsetX: 0.5, offsetZ: -0.5, location: 'Cuarto de Armarios' },
];

export const F2_COMBO_PAPER_POS = { cx: 9, cz: -15, offsetX: 0, offsetZ: 0.4, location: 'Galería Superior' };

// Non-stop patrol waypoints for the blind eyeless listening monster strictly on Floor 2
export const F2_LISTENER_WAYPOINTS: [number, number][] = [
  [9, -13],
  [5, -13],
  [3, -13],
  [3, -14],
  [3, -15],
  [3, -13],
  [9, -13],
  [9, -10],
  [9, -13],
  [15, -13],
  [15, -11],
  [15, -9],
  [15, -13],
  [15, -15],
  [15, -13],
  [11, -13],
];

export interface PropPlacement {
  kind:
    | 'chandelier'
    | 'reception'
    | 'safe'
    | 'clock'
    | 'table'
    | 'bookcase'
    | 'tome_pedestal'
    | 'breaker_panel'
    | 'valve_altar'
    | 'wardrobe'
    | 'battery'
    | 'sofa'
    | 'luggage'
    | 'pipe_pillar'
    | 'plant';
  cx: number;
  cz: number;
  offsetX?: number;
  offsetZ?: number;
  rotY?: number;
  id?: string;
  label?: string;
  puzzleId?: PuzzleId;
}

export const HOTEL_PROPS: PropPlacement[] = [
  // Grand Lobby
  { kind: 'chandelier', cx: 10, cz: 14 },
  { kind: 'reception', cx: 10, cz: 13, offsetZ: -0.9, rotY: 0 },
  { kind: 'safe', cx: 11, cz: 13, offsetX: 0.7, offsetZ: -0.95, rotY: -0.35, id: 'safe_bronze', puzzleId: 'safe_bronze', label: 'Caja fuerte de Recepción' },
  { kind: 'sofa', cx: 8, cz: 15, offsetX: -0.5, rotY: Math.PI / 2 },
  { kind: 'luggage', cx: 12, cz: 15, offsetX: 0.4, rotY: -0.4 },
  { kind: 'plant', cx: 7, cz: 16, offsetX: -0.5, offsetZ: 0.4 },
  { kind: 'plant', cx: 13, cz: 16, offsetX: 0.5, offsetZ: 0.4 },
  { kind: 'wardrobe', cx: 7, cz: 14, offsetX: -1.1, rotY: Math.PI / 2, id: 'wardrobe_lobby', label: 'Armario del vestíbulo' },

  // East Dining Wing (Salón Comedor)
  { kind: 'chandelier', cx: 15, cz: 10 },
  { kind: 'table', cx: 15, cz: 9 },
  { kind: 'table', cx: 15, cz: 12 },
  { kind: 'clock', cx: 17, cz: 8, offsetX: 0.9, rotY: -Math.PI / 2 },
  { kind: 'wardrobe', cx: 17, cz: 13, offsetX: 0.9, rotY: -Math.PI / 2, id: 'wardrobe_dining', label: 'Armario del comedor' },
  { kind: 'battery', cx: 13, cz: 11, offsetX: -0.4, id: 'bat_dining' },

  // North-East Library (Biblioteca)
  { kind: 'chandelier', cx: 15, cz: 2 },
  { kind: 'bookcase', cx: 15, cz: 1, offsetZ: -1.1, rotY: 0 },
  { kind: 'bookcase', cx: 17, cz: 2, offsetX: 1.1, rotY: -Math.PI / 2 },
  { kind: 'bookcase', cx: 17, cz: 3, offsetX: 1.1, rotY: -Math.PI / 2 },
  { kind: 'tome_pedestal', cx: 15, cz: 3, id: 'tomos_silver', puzzleId: 'tomos_silver', label: 'Vitrina de los Tomos Prohibidos' },
  { kind: 'battery', cx: 13, cz: 1, offsetX: -0.3, offsetZ: -0.3, id: 'bat_library' },

  // West Portrait Gallery (Galería de Retratos)
  { kind: 'chandelier', cx: 3, cz: 10 },
  { kind: 'sofa', cx: 3, cz: 10, rotY: 0 },
  { kind: 'wardrobe', cx: 1, cz: 8, offsetX: -1.0, rotY: Math.PI / 2, id: 'wardrobe_west', label: 'Armario de la galería' },
  { kind: 'plant', cx: 1, cz: 13, offsetX: -0.5, offsetZ: 0.5 },
  { kind: 'battery', cx: 4, cz: 8, offsetX: 0.4, id: 'bat_west' },

  // Boiler Gate Breaker Panel (in North Corridor just outside Gate (3,4))
  { kind: 'breaker_panel', cx: 4, cz: 5, offsetX: 0.1, offsetZ: -1.45, rotY: 0, id: 'breaker_gate', puzzleId: 'breaker_gate', label: 'Tablero eléctrico' },

  // Boiler / Red Wing (Ala de Calderas)
  { kind: 'pipe_pillar', cx: 1, cz: 1, offsetX: -0.6, offsetZ: -0.6 },
  { kind: 'pipe_pillar', cx: 5, cz: 1, offsetX: 0.6, offsetZ: -0.6 },
  { kind: 'pipe_pillar', cx: 1, cz: 3, offsetX: -0.6, offsetZ: 0.6 },
  { kind: 'pipe_pillar', cx: 5, cz: 3, offsetX: 0.6, offsetZ: 0.6 },
  { kind: 'valve_altar', cx: 3, cz: 2, id: 'valves_crimson', puzzleId: 'valves_crimson', label: 'Relicario de Vapor' },
  { kind: 'battery', cx: 5, cz: 2, offsetX: 0.5, id: 'bat_boiler' },

  // Secret passages bonus battery & hiding spot
  { kind: 'battery', cx: 9, cz: 1, id: 'bat_secret_n' },
  { kind: 'wardrobe', cx: 10, cz: 8, offsetX: 1.05, rotY: -Math.PI / 2, id: 'wardrobe_center', label: 'Armario del pasillo' },
];

export const LORE_NOTES: LoreNote[] = [
  {
    id: 'note_lobby_ledger',
    title: 'Registro de Recepción',
    location: 'Vestíbulo Principal',
    date: '14 de octubre de 1929',
    clueTag: 'Caja fuerte · Dígitos I y IV (4 · _ · _ · 9)',
    puzzleId: 'safe_bronze',
    body: 'La campana del vestíbulo sonó cuatro veces antes de que las luces murieran para siempre. Nadie volvió a subir a las habitaciones. En la caja fuerte guardo la Llave de Bronce bajo el último año maldito del hotel: 1929. El último dígito es nueve.',
    cellX: 9,
    cellZ: 13,
    offsetX: -0.2,
    offsetZ: -0.5,
  },
  {
    id: 'note_dining_menu',
    title: 'Nota del Banquete Interrumpido',
    location: 'Salón Comedor',
    date: '15 de octubre de 1929',
    clueTag: 'Caja fuerte · Dígitos II y III (_ · 7 · 2 · _)',
    puzzleId: 'safe_bronze',
    body: 'Los comensales desaparecieron dejando siete copas intactas sobre el mantel manchado de rojo. En el piso superior sellaron la Suite 204 — el dos fue grabado en la madera antes del amanecer. Si buscas la Llave de Bronce, une las cuatro cifras.',
    cellX: 15,
    cellZ: 10,
    offsetX: 0.55,
    offsetZ: -0.4,
  },
  {
    id: 'note_portrait_secret',
    title: 'Plano del Arquitecto',
    location: 'Cámara del Retrato',
    date: 'Sin fecha',
    clueTag: 'Vitrina de Tomos · Orden: Luna → Llave → Rosa → Corona',
    puzzleId: 'tomos_silver',
    body: 'Construí este pasadizo detrás del cuadro para vigilar a los huéspedes que escuchaban los susurros carmesí. Para abrir la Vitrina de la Biblioteca y tomar la Llave de Plata, pulsa los cuatro sellos en el orden del eclipse: primero la LUNA, luego la LLAVE, después la ROSA y por último la CORONA.',
    cellX: 7,
    cellZ: 11,
    offsetX: 0,
    offsetZ: 0.2,
  },
  {
    id: 'note_library_tome',
    title: 'Advertencia del Bibliotecario',
    location: 'Biblioteca',
    date: '18 de octubre de 1929',
    clueTag: 'Pasadizo Secreto Norte',
    puzzleId: 'tomos_silver',
    body: 'Si escuchas pasos pesados arrastrándose por el mármol, no corras: escóndete dentro de los armarios. Detrás del muro oeste de esta biblioteca se esconde el tomo escarlata. Empújalo para abrir el túnel de piedra hacia el ala de calderas.',
    cellX: 14,
    cellZ: 4,
    offsetX: -0.2,
    offsetZ: 0,
  },
  {
    id: 'note_breaker_log',
    title: 'Parte de Mantenimiento Eléctrico',
    location: 'Pasillo Norte',
    date: '20 de octubre de 1929',
    clueTag: 'Tablero · Exactamente 120 V (A + C + D)',
    puzzleId: 'breaker_gate',
    body: 'La reja del Ala de Calderas se bloqueó tras la fuga carmesí. El motor hidráulico exige exactamente 120 voltios. Apaga el circuito B (25 V) y mantén encendidos A (45 V), C (35 V) y D (40 V) para liberar el acceso.',
    cellX: 5,
    cellZ: 5,
    offsetX: 0.2,
    offsetZ: -0.8,
  },
  {
    id: 'note_boiler_ritual',
    title: 'Diario del Guardián de Calderas',
    location: 'Ala de Calderas',
    date: '22 de octubre de 1929',
    clueTag: 'Válvulas de Vapor · A = 3 · B = 5 · C = 2 bar',
    puzzleId: 'valves_crimson',
    body: 'El rojo nació aquí abajo, respirando entre el vapor y el óxido. Encerré la Llave Carmesí en el relicario antes de que las criaturas subieran al vestíbulo. Para liberar el pestillo ajusta la presión exacta: válvula A en 3 bar, válvula B en 5 bar y válvula C en 2 bar.',
    cellX: 2,
    cellZ: 3,
    offsetX: -0.3,
    offsetZ: 0,
  },
  {
    id: 'note_secret_stair',
    title: 'Registro del Piso Oculto',
    location: 'Sala Secreta',
    date: '29 de octubre de 1929',
    clueTag: 'Escalera al Segundo Piso · Vigilancia y Residencias',
    body: 'Detrás del Pasadizo Norte escondimos el acceso al segundo piso. Arriba quedaron la Sala de Cámaras, la Galería, el Almacén, el Pasillo, las Residencias y el Cuarto de Armarios. Ahora el hotel está en silencio… pero los monitores siguen encendidos.',
    cellX: 9,
    cellZ: -1,
    offsetX: -2.2,
    offsetZ: 0.4,
    y: 0,
  },
  {
    id: 'note_f2_cameras',
    title: 'Bitácora de Vigilancia',
    location: 'Sala de Cámaras (Piso 2)',
    date: '31 de octubre de 1929',
    clueTag: 'Consola CCTV · 6 cámaras activas',
    body: 'Instalamos seis cámaras ocultas para vigilar el Vestíbulo, el Pasillo Norte, la Sala Secreta, la Galería, el Almacén y el Bosque exterior. El puente se derrumbó hace años; quien consiga las doce tablas y las dos sogas del bosque podrá volver a cruzarlo.',
    cellX: 3,
    cellZ: -16,
    offsetX: 0.8,
    offsetZ: 0.8,
    y: SECOND_FLOOR_Y,
  },
];

export const CCTV_CAMERAS = [
  {
    id: 'cam_01',
    code: 'CAM-01',
    name: 'Vestíbulo Principal',
    zone: 'Piso 1',
    pos: [3.6, 3.4, 14.5] as [number, number, number],
    lookAt: [3.6, 1.3, 25.5] as [number, number, number],
  },
  {
    id: 'cam_02',
    code: 'CAM-02',
    name: 'Pasillo Norte',
    zone: 'Piso 1',
    pos: [-16.0, 3.4, -14.4] as [number, number, number],
    lookAt: [10.0, 1.4, -14.4] as [number, number, number],
  },
  {
    id: 'cam_03',
    code: 'CAM-03',
    name: 'Sala Secreta',
    zone: 'Acceso Piso 2',
    pos: [-6.4, 3.2, -36.0] as [number, number, number],
    lookAt: [0.0, 1.6, -42.5] as [number, number, number],
  },
  {
    id: 'cam_04',
    code: 'CAM-04',
    name: 'Galería Superior',
    zone: 'Piso 2',
    pos: [-6.5, SECOND_FLOOR_Y + 3.2, -85.8] as [number, number, number],
    lookAt: [0.0, SECOND_FLOOR_Y + 1.0, -93.0] as [number, number, number],
  },
  {
    id: 'cam_05',
    code: 'CAM-05',
    name: 'Almacén',
    zone: 'Piso 2',
    pos: [15.5, SECOND_FLOOR_Y + 3.2, -85.8] as [number, number, number],
    lookAt: [22.5, SECOND_FLOOR_Y + 1.0, -92.5] as [number, number, number],
  },
  {
    id: 'cam_06',
    code: 'CAM-06',
    name: 'Bosque Exterior',
    zone: 'Afuera del hotel',
    pos: [BRIDGE_X - 4.0, 5.2, 66.5] as [number, number, number],
    lookAt: [BRIDGE_X, 1.5, 98.0] as [number, number, number],
  },
];

/** Returns a LoreNote copy whose text and clueTag dynamically reflect the current game's randomized codes. */
export function getDynamicLoreNote(note: LoreNote, codes: PuzzleCodes): LoreNote {
  if (note.id === 'note_lobby_ledger') {
    const [d0, , , d3] = codes.safeDigits;
    return {
      ...note,
      clueTag: `Caja fuerte · Dígitos I y IV (${d0} · _ · _ · ${d3})`,
      body: `La campana del vestíbulo sonó exactamente ${d0} veces antes de que las luces murieran para siempre. Nadie volvió a subir a las habitaciones. En la caja fuerte guardo la Llave de Bronce bajo una cifra maldita: el primer dígito es ${d0} y el cuarto dígito es ${d3}.`,
    };
  }
  if (note.id === 'note_dining_menu') {
    const [, d1, d2] = codes.safeDigits;
    return {
      ...note,
      clueTag: `Caja fuerte · Dígitos II y III (_ · ${d1} · ${d2} · _)`,
      body: `Los comensales desaparecieron dejando ${d1} copas intactas sobre el mantel manchado de rojo. En el piso superior sellaron la puerta grabando un ${d2} con sangre seca antes del amanecer. El segundo dígito es ${d1} y el tercero es ${d2}; únelos con el registro de recepción para abrir la caja fuerte.`,
    };
  }
  if (note.id === 'note_portrait_secret') {
    const [s0, s1, s2, s3] = codes.tomeOrder.map((s) => TOME_LABELS[s].toUpperCase());
    return {
      ...note,
      clueTag: `Vitrina de Tomos · Orden: ${codes.tomeOrder.map((s) => TOME_LABELS[s]).join(' → ')}`,
      body: `Construí este pasadizo detrás del cuadro para vigilar a los huéspedes que escuchaban los susurros carmesí. Para abrir la Vitrina de la Biblioteca y tomar la Llave de Plata, pulsa los cuatro sellos en este orden: primero la ${s0}, luego la ${s1}, después la ${s2} y por último la ${s3}.`,
    };
  }
  if (note.id === 'note_breaker_log') {
    const labels = ['A', 'B', 'C', 'D'];
    const onList = labels
      .map((l, i) => (codes.breakerTarget[i] ? `${l} (${codes.breakerWatts[i]} V)` : null))
      .filter((x): x is string => Boolean(x));
    const offList = labels
      .map((l, i) => (!codes.breakerTarget[i] ? `${l} (${codes.breakerWatts[i]} V)` : null))
      .filter((x): x is string => Boolean(x));
    const onShort = labels.filter((_, i) => codes.breakerTarget[i]).join(' + ');
    return {
      ...note,
      clueTag: `Tablero · Exactamente ${codes.breakerVoltage} V (${onShort})`,
      body: `La reja del Ala de Calderas se bloqueó tras la fuga carmesí. El motor hidráulico exige exactamente ${codes.breakerVoltage} voltios. Apaga ${offList.join(' y ')} y mantén encendidos ${onList.join(', ')} para liberar el acceso.`,
    };
  }
  if (note.id === 'note_boiler_ritual') {
    const [vA, vB, vC] = codes.valveTargets;
    return {
      ...note,
      clueTag: `Válvulas de Vapor · A = ${vA} · B = ${vB} · C = ${vC} bar`,
      body: `El rojo nació aquí abajo, respirando entre el vapor y el óxido. Encerré la Llave Carmesí en el relicario antes de que las criaturas subieran al vestíbulo. Para liberar el pestillo ajusta la presión exacta: válvula A en ${vA} bar, válvula B en ${vB} bar y válvula C en ${vC} bar.`,
    };
  }
  return note;
}

// Patrol route in grid coordinates (cx, cz) — 1 relentless crimson stalker sleeping inside the Biblioteca
export const MONSTER_PATROLS: { name: string; color: number; speed: number; waypoints: [number, number][] }[] = [
  {
    name: 'El Huésped Escarlata',
    color: 0xff1629,
    speed: 2.55,
    waypoints: [
      [14, 2], // Biblioteca (dormida aquí)
      [15, 4],
      [16, 5],
      [10, 5],
      [14, 5],
      [15, 7],
      [15, 13],
      [12, 14],
      [10, 12],
      [10, 8],
      [10, 5],
      [7, 5],
      [3, 5],
      [1, 5],
      [1, 8],
      [5, 8],
      [3, 12],
      [1, 14],
      [1, 16],
      [5, 16],
      [5, 14],
      [7, 13],
      [10, 13],
    ],
  },
];

export const PORTRAIT_PLACEMENTS: { cx: number; cz: number; wallSide: 'N' | 'S' | 'E' | 'W'; index: number }[] = [
  { cx: 10, cz: 12, wallSide: 'W', index: 0 },
  { cx: 10, cz: 9, wallSide: 'E', index: 1 },
  { cx: 1, cz: 9, wallSide: 'W', index: 2 },
  { cx: 1, cz: 11, wallSide: 'W', index: 0 },
  { cx: 5, cz: 8, wallSide: 'E', index: 1 },
  { cx: 13, cz: 8, wallSide: 'W', index: 2 },
  { cx: 17, cz: 10, wallSide: 'E', index: 0 },
  { cx: 8, cz: 5, wallSide: 'N', index: 2 },
  { cx: 12, cz: 5, wallSide: 'N', index: 0 },
];

export const SCONCE_PLACEMENTS: { cx: number; cz: number; side: 'N' | 'S' | 'E' | 'W'; color: number; intensity: number }[] = [
  // Lobby warm amber sconces
  { cx: 7, cz: 15, side: 'W', color: 0xffaa55, intensity: 1.8 },
  { cx: 13, cz: 15, side: 'E', color: 0xffaa55, intensity: 1.8 },
  // Central & North corridor alternating amber / crimson glow
  { cx: 10, cz: 10, side: 'W', color: 0xff9d4a, intensity: 1.6 },
  { cx: 10, cz: 7, side: 'E', color: 0xe62034, intensity: 1.9 },
  { cx: 5, cz: 5, side: 'N', color: 0xff2233, intensity: 2.3 },
  { cx: 11, cz: 5, side: 'N', color: 0xff9e4a, intensity: 1.6 },
  { cx: 15, cz: 5, side: 'N', color: 0xff9e4a, intensity: 1.6 },
  // Dining Wing
  { cx: 13, cz: 12, side: 'W', color: 0xff9d47, intensity: 1.7 },
  { cx: 17, cz: 11, side: 'E', color: 0xff9d47, intensity: 1.7 },
  // West Gallery
  { cx: 1, cz: 10, side: 'W', color: 0xe82135, intensity: 1.8 },
  { cx: 5, cz: 12, side: 'E', color: 0xff9e4a, intensity: 1.5 },
  // Library
  { cx: 14, cz: 1, side: 'N', color: 0xffa652, intensity: 1.9 },
  { cx: 16, cz: 4, side: 'S', color: 0xd9253a, intensity: 1.6 },
  // Secret passages (eerie crimson emergency lights)
  { cx: 9, cz: 1, side: 'N', color: 0xff1629, intensity: 2.6 },
  { cx: 7, cz: 11, side: 'E', color: 0xff1629, intensity: 2.2 },
  // Boiler / Red Wing (intense hyper-dramatic crimson lighting)
  { cx: 3, cz: 1, side: 'N', color: 0xff0d22, intensity: 4.5 },
  { cx: 1, cz: 2, side: 'W', color: 0xff1126, intensity: 3.4 },
  { cx: 5, cz: 2, side: 'E', color: 0xff1126, intensity: 3.4 },
];
