import { useState } from 'react';
import { X } from 'lucide-react';
import {
  BRIDGE_END_Z,
  BRIDGE_START_Z,
  BRIDGE_X,
  F2_COLS,
  F2_ELEVATOR_CELL,
  F2_LAYOUT,
  F2_OFFSET_CZ,
  F2_ROWS,
  FOREST_BOUNDS,
  MAP_LAYOUT,
  worldToCell,
} from '../game/hotelMap';
import { HudSnapshot } from '../game/types';

interface MapOverlayProps {
  hud: HudSnapshot;
  onClose: () => void;
}

type MapTab = 'forest' | 'f1' | 'f2';

const F1_ROOM_LABELS = [
  { name: 'Ala de Calderas', xPct: (3.5 / 19) * 100, yPct: (2.5 / 19) * 100, accent: '#ff9ea7' },
  { name: 'Sala Secreta ↑', xPct: (9.5 / 19) * 100, yPct: (0.8 / 19) * 100, accent: '#7ce0a8' },
  { name: 'Biblioteca', xPct: (15.5 / 19) * 100, yPct: (2.8 / 19) * 100 },
  { name: 'Pasillo Norte', xPct: (8.5 / 19) * 100, yPct: (5.5 / 19) * 100 },
  { name: 'Galería', xPct: (3.5 / 19) * 100, yPct: (10.5 / 19) * 100 },
  { name: 'Cámara', xPct: (7.5 / 19) * 100, yPct: (11.2 / 19) * 100, accent: '#e5be84' },
  { name: 'Comedor', xPct: (15.5 / 19) * 100, yPct: (10.8 / 19) * 100 },
  { name: 'Vestíbulo', xPct: (10.5 / 19) * 100, yPct: (15.0 / 19) * 100 },
  { name: 'Puente ↓', xPct: (10.5 / 19) * 100, yPct: (17.5 / 19) * 100, accent: '#a8cbf5' },
];

const F2_ROOM_LABELS = [
  { name: 'Sala de Cámaras', xPct: (3.5 / 19) * 100, yPct: (2.5 / 13) * 100, accent: '#7fd8a6' },
  { name: 'Galería (7 Tumbas)', xPct: (9.5 / 19) * 100, yPct: (2.5 / 13) * 100, accent: '#f0c67a' },
  { name: 'Almacén', xPct: (15.5 / 19) * 100, yPct: (2.5 / 13) * 100 },
  { name: 'Ascensor', xPct: (1.8 / 19) * 100, yPct: (5.5 / 13) * 100, accent: '#93c5fd' },
  { name: 'Pasillo Superior', xPct: (9.5 / 19) * 100, yPct: (5.5 / 13) * 100 },
  { name: 'Residencias', xPct: (3.5 / 19) * 100, yPct: (9.0 / 13) * 100, accent: '#fca5a5' },
  { name: 'Armarios', xPct: (15.5 / 19) * 100, yPct: (9.0 / 13) * 100 },
  { name: 'Escalera ↓', xPct: (9.5 / 19) * 100, yPct: (12.2 / 13) * 100, accent: '#7ce0a8' },
];

export function MapOverlay({ hud, onClose }: MapOverlayProps) {
  const defaultTab: MapTab =
    hud.currentFloor === 'forest' ? 'forest' : hud.currentFloor === 'f2' ? 'f2' : 'f1';
  const [tab, setTab] = useState<MapTab>(defaultTab);

  const playerCell = worldToCell(hud.playerX, hud.playerZ);
  const playerF2Z = playerCell.cz - F2_OFFSET_CZ;

  // Forest projection helper (world X/Z -> %)
  const forestMinZ = BRIDGE_START_Z - 4;
  const forestMaxZ = FOREST_BOUNDS.maxZ + 2;
  const toForestX = (wx: number) => ((wx - FOREST_BOUNDS.minX) / (FOREST_BOUNDS.maxX - FOREST_BOUNDS.minX)) * 100;
  const toForestY = (wz: number) => ((wz - forestMinZ) / (forestMaxZ - forestMinZ)) * 100;

  // Eyeless listener monster position on Floor 2 grid
  const listenerGridX = hud.f2ListenerX / hud.cellSize + F2_COLS / 2;
  const listenerGridZ = hud.f2ListenerZ / hud.cellSize + hud.mapRows / 2 - F2_OFFSET_CZ;
  const listenerLeftPct = Math.max(4, Math.min(96, (listenerGridX / F2_COLS) * 100));
  const listenerTopPct = Math.max(4, Math.min(96, (listenerGridZ / F2_ROWS) * 100));

  const f1CellColor = (ch: string, explored: boolean): string => {
    if (ch === '#') return '#130c0d';
    if (!explored) return '#1d1414';
    if (ch === 'R') return '#5c141c';
    if (ch === 'S' || ch === 'P') return '#382a20';
    if (ch === 'b' || ch === 'p') return '#784824';
    if (ch === 'G') return hud.gateUnlocked ? '#2b5e3c' : '#85222c';
    if (ch === 'E') return '#4b6891';
    if (ch === 'L') return '#3a2b25';
    return '#2b201c';
  };

  const f2CellColor = (ch: string, explored: boolean): string => {
    if (ch === '#') return '#110c0e';
    if (!explored) return '#1b1618';
    if (ch === 'M') return '#173628';
    if (ch === 'G') return '#4a3a21';
    if (ch === 'A') return '#3a2d1f';
    if (ch === 'U') return hud.f2CardScanned ? '#3a2626' : '#572024';
    if (ch === 'K') return '#2e2420';
    if (ch === 'T') return '#264538';
    if (ch === 'O') return '#78502c';
    return '#2a2220';
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060304]/86 p-4">
      <div className="relative w-full max-w-xl border border-[#7c6139]/55 bg-[#120b0b] p-6">
        <button
          onClick={onClose}
          aria-label="Cerrar plano"
          className="absolute right-4 top-4 p-2 text-[#a89886] hover:text-[#f0e6d6] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-[var(--font-display)] text-xl font-semibold text-[#f3eadb]">
          Plano · Hotel Carmesí 2
        </h2>
        <p className="mt-1 text-xs text-[#ab9c8b]">
          Zona actual: {hud.currentRoom} · Pulsa M o Esc para volver
        </p>

        {/* Floor tabs */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 border border-[#3a2822] bg-[#0a0607] p-1">
          {[
            { id: 'forest' as MapTab, label: 'Bosque' },
            { id: 'f1' as MapTab, label: 'Piso 1' },
            { id: 'f2' as MapTab, label: 'Piso 2' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-[#7c2228] text-[#fcf5ee]'
                  : 'text-[#b5a493] hover:bg-[#1e1414]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* BOSQUE TAB */}
        {tab === 'forest' && (
          <div className="relative mx-auto mt-4 aspect-[4/5] w-full max-w-[390px] overflow-hidden border border-[#2f4535] bg-[#0a1610]">
            {/* Trail & bridge corridor */}
            <div
              className="absolute -translate-x-1/2"
              style={{
                left: `${toForestX(BRIDGE_X)}%`,
                top: `${toForestY(BRIDGE_START_Z)}%`,
                width: '8%',
                height: `${toForestY(BRIDGE_END_Z) - toForestY(BRIDGE_START_Z)}%`,
                backgroundColor: hud.bridgeBuilt ? '#8f6338' : '#1b1113',
                border: hud.bridgeBuilt ? '1px solid #d4a36a' : '1px dashed #6b3b3e',
              }}
            />
            <span
              className="absolute -translate-x-1/2 whitespace-nowrap bg-[#0a1610]/80 px-1 text-[10px] text-[#a8cbf5]"
              style={{ left: `${toForestX(BRIDGE_X)}%`, top: '1%' }}
            >
              Hotel Carmesí ↑
            </span>
            <span
              className="absolute -translate-x-1/2 whitespace-nowrap bg-[#0a1610]/85 px-1 text-[10px] text-[#e8b468]"
              style={{ left: `${toForestX(BRIDGE_X + 1.15)}%`, top: `${toForestY(BRIDGE_END_Z + 1.8)}%` }}
            >
              Palanca / Puente
            </span>
            <span
              className="absolute -translate-x-1/2 whitespace-nowrap text-[10px] text-[#9ebca7]"
              style={{ left: `${toForestX(BRIDGE_X - 20)}%`, top: `${toForestY(94)}%` }}
            >
              Cabaña
            </span>
            <span
              className="absolute -translate-x-1/2 whitespace-nowrap text-[10px] text-[#f5b46e]"
              style={{ left: `${toForestX(BRIDGE_X + 1.5)}%`, top: `${toForestY(100)}%` }}
            >
              Fogata
            </span>
            <span
              className="absolute -translate-x-1/2 whitespace-nowrap text-[10px] text-[#9ebca7]"
              style={{ left: `${toForestX(BRIDGE_X + 20)}%`, top: `${toForestY(103)}%` }}
            >
              Campamento
            </span>

            {/* Remaining planks */}
            {hud.remainingPlankPositions.map((p, i) => (
              <div
                key={`plank-${i}`}
                className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 bg-[#f5b553] border border-[#3a220a]"
                style={{ left: `${toForestX(p.x)}%`, top: `${toForestY(p.z)}%` }}
                title="Tabla de madera"
              />
            ))}

            {/* Remaining ropes */}
            {hud.remainingRopePositions.map((r, i) => (
              <div
                key={`rope-${i}`}
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#67e8f9] border border-[#083344]"
                style={{ left: `${toForestX(r.x)}%`, top: `${toForestY(r.z)}%` }}
                title="Soga"
              />
            ))}

            {/* Live player arrow */}
            {hud.currentFloor === 'forest' && (
              <div
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${Math.max(4, Math.min(96, toForestX(hud.playerX)))}%`,
                  top: `${Math.max(4, Math.min(96, toForestY(hud.playerZ)))}%`,
                  transform: `translate(-50%, -50%) rotate(${-hud.playerYaw}rad)`,
                }}
              >
                <div className="h-0 w-0 border-l-[5px] border-r-[5px] border-b-[11px] border-l-transparent border-r-transparent border-b-[#f6cf78]" />
              </div>
            )}
          </div>
        )}

        {/* PISO 1 TAB (sin monstruos!) */}
        {tab === 'f1' && (
          <div className="relative mx-auto mt-4 w-full max-w-[420px] border border-[#3c2b22] bg-[#0a0607] p-1">
            <div className="grid w-full" style={{ gridTemplateColumns: `repeat(${hud.mapCols}, minmax(0, 1fr))` }}>
              {MAP_LAYOUT.map((row, rz) =>
                row.split('').map((ch, rx) => {
                  const explored = hud.exploredCells[rz * hud.mapCols + rx] ?? false;
                  const isPlayer = hud.currentFloor !== 'f2' && hud.currentFloor !== 'forest' && playerCell.cx === rx && playerCell.cz === rz;
                  return (
                    <div
                      key={`${rx}-${rz}`}
                      className="relative aspect-square"
                      style={{ backgroundColor: f1CellColor(ch, explored) }}
                    >
                      {isPlayer && (
                        <div
                          className="absolute inset-0 z-20 flex items-center justify-center"
                          style={{ transform: `rotate(${-hud.playerYaw}rad)` }}
                        >
                          <div className="h-0 w-0 border-l-[4px] border-r-[4px] border-b-[9px] border-l-transparent border-r-transparent border-b-[#f6cf78]" />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            <div className="pointer-events-none absolute inset-1 z-10">
              {F1_ROOM_LABELS.map((room) => (
                <span
                  key={room.name}
                  className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-[#0a0607]/76 px-1 py-0.5 text-[10px] font-medium leading-none"
                  style={{ left: `${room.xPct}%`, top: `${room.yPct}%`, color: room.accent ?? '#ebe0cf' }}
                >
                  {room.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* PISO 2 TAB (con El Oyente sin Ojos!) */}
        {tab === 'f2' && (
          <div className="relative mx-auto mt-4 w-full max-w-[440px] border border-[#3c2b22] bg-[#0a0607] p-1">
            <div className="grid w-full" style={{ gridTemplateColumns: `repeat(${F2_COLS}, minmax(0, 1fr))` }}>
              {F2_LAYOUT.map((row, rz) =>
                row.split('').map((ch, rx) => {
                  const explored = hud.f2ExploredCells[rz * F2_COLS + rx] ?? false;
                  const isPlayer = hud.currentFloor === 'f2' && playerCell.cx === rx && playerF2Z === rz;
                  const isElev = rx === F2_ELEVATOR_CELL.cx && rz === F2_ELEVATOR_CELL.cz - F2_OFFSET_CZ;
                  return (
                    <div
                      key={`f2-${rx}-${rz}`}
                      className="relative aspect-square"
                      style={{ backgroundColor: isElev ? '#1e4a66' : f2CellColor(ch, explored) }}
                    >
                      {isPlayer && (
                        <div
                          className="absolute inset-0 z-20 flex items-center justify-center"
                          style={{ transform: `rotate(${-hud.playerYaw}rad)` }}
                        >
                          <div className="h-0 w-0 border-l-[4px] border-r-[4px] border-b-[9px] border-l-transparent border-r-transparent border-b-[#f6cf78]" />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            <div className="pointer-events-none absolute inset-1 z-10">
              {F2_ROOM_LABELS.map((room) => (
                <span
                  key={room.name}
                  className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-[#0a0607]/82 px-1 py-0.5 text-[10px] font-medium leading-none"
                  style={{ left: `${room.xPct}%`, top: `${room.yPct}%`, color: room.accent ?? '#ebe0cf' }}
                >
                  {room.name}
                </span>
              ))}
              {/* Eyeless Listening Monster Marker (solid diamond, no pulsating dot) */}
              <div
                className="absolute z-30 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{ left: `${listenerLeftPct}%`, top: `${listenerTopPct}%` }}
              >
                <span
                  className="h-2.5 w-2.5 rotate-45 border border-[#ffe5e8]"
                  style={{
                    backgroundColor:
                      hud.f2ListenerAlert === 'chase'
                        ? '#ff1f38'
                        : hud.f2ListenerAlert === 'investigate'
                          ? '#f59e0b'
                          : '#c92a3a',
                  }}
                />
                <span className="mt-0.5 whitespace-nowrap border border-[#541820] bg-[#140507]/90 px-1 py-0.5 text-[9px] font-semibold leading-none text-[#ffb5bd] uppercase">
                  Oyente sin ojos
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#a99b8d]">
          <span>Amarillo: tu posición</span>
          {tab === 'forest' && (
            <>
              <span>·</span>
              <span className="text-[#f5b553]">Ámbar: tablas</span>
              <span>·</span>
              <span className="text-[#67e8f9]">Cian: sogas</span>
            </>
          )}
          {tab === 'f1' && (
            <>
              <span>·</span>
              <span className="text-[#7ce0a8]">Piso 1 despejado (sin monstruos)</span>
            </>
          )}
          {tab === 'f2' && (
            <>
              <span>·</span>
              <span className="text-[#ff9ea7]">Carmesí: Oyente sin ojos (camina agachado)</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
