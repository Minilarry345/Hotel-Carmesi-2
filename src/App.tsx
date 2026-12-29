import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  ClipboardList,
  FileText,
  Flashlight,
  Home,
  KeyRound,
  Map as MapIcon,
  Music,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { HotelHorrorEngine } from './game/engine';
import { GameSettings, HudSnapshot, F2_COLOR_META, PuzzleId } from './game/types';
import { PuzzleModal } from './components/PuzzleModals';
import { MapOverlay } from './components/MapOverlay';
import { TasksOverlay } from './components/TasksOverlay';
import { SoundtrackModal } from './components/SoundtrackModal';
import { TouchControls } from './components/TouchControls';
import { CameraFeedModal } from './components/CameraFeedModal';
import { ElevatorKeypadModal } from './components/ElevatorKeypadModal';
import { SettingsModal } from './components/SettingsModal';

const SETTINGS_STORAGE_KEY = 'hotel_carmesi_2_settings';
const TOUCH_STORAGE_KEY = 'hotel_carmesi_2_touch';

const INITIAL_SETTINGS: GameSettings = {
  muted: false,
  volume: 0.75,
  graphicsQuality: 'auto',
  sensitivity: 1.0,
  exposureBoost: 1.08,
  showControls: true,
};

function loadSavedSettings(): GameSettings {
  if (typeof window === 'undefined') return INITIAL_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return INITIAL_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const validQualities = ['auto', 'high', 'medium', 'low', 'very_low'];
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : INITIAL_SETTINGS.muted,
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : INITIAL_SETTINGS.volume,
      graphicsQuality:
        typeof parsed.graphicsQuality === 'string' && validQualities.includes(parsed.graphicsQuality)
          ? (parsed.graphicsQuality as GameSettings['graphicsQuality'])
          : INITIAL_SETTINGS.graphicsQuality,
      sensitivity:
        typeof parsed.sensitivity === 'number' && Number.isFinite(parsed.sensitivity)
          ? Math.max(0.4, Math.min(2.0, parsed.sensitivity))
          : INITIAL_SETTINGS.sensitivity,
      exposureBoost:
        typeof parsed.exposureBoost === 'number' && Number.isFinite(parsed.exposureBoost)
          ? Math.max(0.85, Math.min(1.55, parsed.exposureBoost))
          : INITIAL_SETTINGS.exposureBoost,
      showControls:
        typeof parsed.showControls === 'boolean' ? parsed.showControls : INITIAL_SETTINGS.showControls,
    };
  } catch {
    return INITIAL_SETTINGS;
  }
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HotelHorrorEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [settings, setSettings] = useState<GameSettings>(() => loadSavedSettings());
  const [showMap, setShowMap] = useState(false);
  const [showTasks, setShowTasks] = useState(false);
  const [showSoundtrack, setShowSoundtrack] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [touchEnabled, setTouchEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = window.localStorage.getItem(TOUCH_STORAGE_KEY);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {
      // ignore storage errors
    }
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0
    );
  });

  const handleTouchMove = useCallback((x: number, y: number) => {
    engineRef.current?.setTouchMove(x, y);
  }, []);
  const handleTouchLook = useCallback((dx: number, dy: number) => {
    engineRef.current?.addTouchLook(dx, dy);
  }, []);
  const handleTouchSprint = useCallback((active: boolean) => {
    engineRef.current?.setTouchSprint(active);
  }, []);
  const handleTouchInteract = useCallback(() => {
    engineRef.current?.triggerPrimaryAction();
  }, []);
  const handleTouchFlashlight = useCallback(() => {
    engineRef.current?.toggleFlashlight();
  }, []);
  const handleTouchCrouch = useCallback(() => {
    engineRef.current?.toggleCrouch();
  }, []);

  useEffect(() => {
    engineRef.current?.setMusicSuppressed(showSoundtrack);
  }, [showSoundtrack]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const engine = new HotelHorrorEngine(mount, loadSavedSettings(), (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && hud?.phase === 'playing') {
        setShowTasks(false);
        setShowMap((prev) => !prev);
      } else if (e.code === 'KeyT' && hud?.phase === 'playing') {
        setShowMap(false);
        setShowTasks((prev) => !prev);
      } else if (e.code === 'KeyH' && hud?.phase === 'playing') {
        setSettings((prev) => ({ ...prev, showControls: !prev.showControls }));
      } else if (e.code === 'Escape' && (showMap || showTasks || showSettings)) {
        setShowMap(false);
        setShowTasks(false);
        setShowSettings(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud?.phase, showMap, showTasks, showSettings]);

  const updateSetting = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: val };
      engineRef.current?.updateSettings(next);
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleToggleTouch = (enabled: boolean) => {
    setTouchEnabled(enabled);
    try {
      window.localStorage.setItem(TOUCH_STORAGE_KEY, String(enabled));
    } catch {
      // ignore storage errors
    }
  };

  const handleResetSettings = () => {
    setSettings(INITIAL_SETTINGS);
    engineRef.current?.updateSettings(INITIAL_SETTINGS);
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(INITIAL_SETTINGS));
    } catch {
      // ignore storage errors
    }
  };

  const handleSolvePuzzle = (id: PuzzleId) => {
    engineRef.current?.completePuzzle(id);
  };

  const phase = hud?.phase ?? 'title';
  const isPlaying = phase === 'playing' && !showMap && !showTasks;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#060405] text-[#ebe3d7]">
      {/* Dedicated WebGL container isolated from React HUD updates */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Hiding wardrobe vertical slats + oxygen suffocation bar */}
      {hud?.hiding && phase === 'playing' && (
        <>
          <div
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                'linear-gradient(90deg, rgba(4,2,3,0.96) 0%, rgba(4,2,3,0.94) 18%, rgba(4,2,3,0.12) 26%, rgba(4,2,3,0.1) 46%, rgba(4,2,3,0.92) 48%, rgba(4,2,3,0.92) 52%, rgba(4,2,3,0.1) 54%, rgba(4,2,3,0.12) 74%, rgba(4,2,3,0.94) 82%, rgba(4,2,3,0.96) 100%)',
            }}
          />
          {/* Suffocation darkness tightening when oxygen drops below 10s */}
          {hud.oxygen < 10 && (
            <div
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background: `radial-gradient(circle, rgba(0,0,0,0) ${Math.max(8, hud.oxygen * 5)}%, rgba(18,2,4,${Math.min(0.95, (10 - hud.oxygen) * 0.11)}) 100%)`,
              }}
            />
          )}
          <div className="pointer-events-none absolute bottom-20 left-1/2 z-20 flex w-64 -translate-x-1/2 flex-col gap-1.5 bg-[#0c0607]/90 px-4 py-3 border border-[#6e3a32]/70">
            <div className="flex items-center justify-between text-xs">
              <span className={hud.oxygen <= 6 ? 'font-semibold text-[#ff5b69]' : 'text-[#e3d2bf]'}>
                Oxígeno
              </span>
              <span className="font-[var(--font-mono)] tabular-nums text-[#f4eadb]">
                {Math.ceil(hud.oxygen)} s / 20 s
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#241618]">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.max(0, (hud.oxygen / 20) * 100)}%`,
                  backgroundColor: hud.oxygen <= 6 ? '#e52437' : hud.oxygen <= 12 ? '#e09a43' : '#b7d4e8',
                }}
              />
            </div>
          </div>
        </>
      )}

      {/* Subtle crimson edge fear overlay synced to monster distance */}
      {phase === 'playing' && hud && hud.fearLevel > 0.12 && (
        <div
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-150"
          style={{
            opacity: Math.min(0.75, hud.fearLevel * 0.72),
            boxShadow: 'inset 0 0 130px 42px rgba(150, 8, 22, 0.85)',
          }}
        />
      )}

      {/* Title Screen floating over live animated 3D Hotel Lobby */}
      {phase === 'title' && (
        <div
          className="relative z-20 flex h-full w-full flex-col justify-between p-8 sm:p-14"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,3,4,0.68) 0%, rgba(8,3,4,0.18) 46%, rgba(8,3,4,0.88) 100%)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs tracking-wide text-[#cbbba8]">1929 · Residencia Abandonada</span>
            <div className="flex items-center gap-5">
              <button
                onClick={() => setShowSoundtrack(true)}
                className="flex items-center gap-2 text-xs text-[#d49a45] hover:text-[#f7efe3] transition-colors cursor-pointer"
              >
                <Music className="h-4 w-4" />
                <span>Canciones</span>
              </button>
              <button
                onClick={() => updateSetting('muted', !settings.muted)}
                aria-label={settings.muted ? 'Activar sonido' : 'Silenciar sonido'}
                className="flex items-center gap-2 text-xs text-[#cbbba8] hover:text-[#f7efe3] transition-colors cursor-pointer"
              >
                {settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                <span>{settings.muted ? 'Sin audio' : 'Audio'}</span>
              </button>
            </div>
          </div>

          <div className="max-w-xl">
            <h1 className="font-[var(--font-display)] text-5xl font-semibold tracking-wide text-[#f6eee2] sm:text-7xl">
              Hotel Carmesí 2
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#d1c3b2] sm:text-base">
              Reúne 12 tablas y 2 sogas en el bosque para reconstruir el puente y volver solo al hotel. Cruza la Sala Secreta norte hacia el segundo piso… y camina agachado: allí arriba caza un monstruo sin ojos que escucha cada paso.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4 sm:gap-5">
              <button
                onClick={() => engineRef.current?.startGame()}
                className="bg-[#9f1927] px-8 py-3.5 text-sm font-semibold tracking-wide text-[#fcf5ee] hover:bg-[#be2131] transition-colors cursor-pointer whitespace-nowrap"
              >
                Comenzar en el bosque
              </button>
              <button
                onClick={() => setShowSettings(true)}
                className="flex items-center gap-2 border border-[#7c5d36]/80 bg-[#120b0b]/90 px-6 py-3.5 text-sm font-medium text-[#f2e5d2] hover:border-[#d49a45] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings className="h-4 w-4 text-[#d49a45]" />
                <span>Configuración</span>
              </button>
              {hud?.bestTimeSeconds != null && (
                <span className="text-xs text-[#b8a795] tabular-nums">
                  Mejor marca · {formatTime(hud.bestTimeSeconds)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#b3a392]">
            <span>
              {touchEnabled
                ? 'Joystick Mover · Arrastrar derecha Mirar · Botones Usar / Correr / Agacharse'
                : 'WASD Mover · Ratón Mirar · E Interactuar · F Linterna · C Agacharse (sigilo)'}
            </span>
            <span>Bosque sin monstruos · Segundo Piso: 5 tareas y ascensor</span>
          </div>
        </div>
      )}

      {/* Active Gameplay Minimal HUD */}
      {hud && phase === 'playing' && (
        <>
          {/* Center Reticle + Interactive Prompt */}
          {!showMap && !showTasks && (
            <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
              <div
                className={`transition-transform duration-150 ${
                  hud.promptText
                    ? 'h-3.5 w-3.5 rotate-45 border border-[#e5b864] bg-[#e5b864]/20'
                    : 'h-1.5 w-1.5 rounded-full bg-[#efe7da]/65'
                }`}
              />
              {hud.promptText && (
                <div className="mt-4 flex flex-col items-center bg-[#0d0708]/88 px-4 py-2 text-center border border-[#7c5d36]/50">
                  <span className="text-xs font-semibold text-[#f5ebd8]">
                    [E] {hud.promptText}
                  </span>
                  {hud.promptSubtext && (
                    <span className="mt-0.5 text-[11px] text-[#bda892]">{hud.promptSubtext}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Top-Left Contextual Objective Counter (Forest / Hotel F1 / Floor 2 Stealth) */}
          <div className="pointer-events-none absolute left-5 top-5 z-20 flex flex-col gap-1.5 bg-[#0c0708]/82 px-4 py-3 border border-[#3a2822]">
            {hud.currentFloor === 'forest' && !hud.bridgeBuilt ? (
              <div className="flex items-center gap-3 text-xs text-[#e8dccb] tabular-nums">
                <span className="font-medium text-[#f5b553]">Tablas {hud.planksCollected}/{hud.planksTotal}</span>
                <span className="text-[#69554a]">·</span>
                <span className="font-medium text-[#67e8f9]">Sogas {hud.ropesCollected}/{hud.ropesTotal}</span>
              </div>
            ) : hud.currentFloor === 'f2' ? (
              <>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#e8dccb] tabular-nums">
                  <span>Tumbas {hud.f2CorpsesPlaced}/{hud.f2CorpsesTotal}</span>
                  <span className="text-[#69554a]">·</span>
                  <span className={hud.f2PowerRestored ? 'text-[#61c984]' : 'text-[#7dd3fc]'}>
                    {hud.f2PowerRestored ? 'Luz OK' : `Bat. ${hud.f2BatteriesCollected}/${hud.f2BatteriesTotal}`}
                  </span>
                  <span className="text-[#69554a]">·</span>
                  <span className={hud.f2CardScanned ? 'text-[#61c984]' : 'text-[#e5c17d]'}>
                    {hud.f2CardScanned ? 'Tarjeta OK' : hud.f2HasAccessCard ? 'Tarjeta lista' : 'Sin tarjeta'}
                  </span>
                  <span className="text-[#69554a]">·</span>
                  <span>Papeles {hud.f2PapersFound.length}/5</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className={hud.crouching ? 'text-[#7ce0a8]' : hud.f2NoiseLevel > 0.25 ? 'font-semibold text-[#ff737d]' : 'text-[#d4c2ad]'}>
                    {hud.crouching
                      ? 'Sigilo · en silencio'
                      : hud.f2NoiseLevel > 0.25
                        ? '¡Haciendo ruido!'
                        : 'De pie · pulsa C para agacharte'}
                  </span>
                  {hud.f2CorpsesCarried > 0 && (
                    <span className="text-[#f4a261] tabular-nums">· Llevando {hud.f2CorpsesCarried}</span>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3 text-xs text-[#e8dccb] tabular-nums">
                <KeyRound className="h-3.5 w-3.5 text-[#d49a45]" />
                <span className="font-medium">
                  {hud.bridgeBuilt ? 'Puente listo · Ve al Norte' : `Salas P2: ${hud.f2RoomsVisited.length}/6`}
                </span>
                <span className="text-[#69554a]">·</span>
                <FileText className="h-3.5 w-3.5 text-[#a99886]" />
                <span>{hud.notesFound.length}/8</span>
              </div>
            )}
            <div className="text-[11px] text-[#9b8c7d]">{hud.currentRoom}</div>
          </div>

          {/* Top-Right Compact Utility Controls */}
          <div className="absolute right-5 top-5 z-20 flex items-center gap-2">
            <button
              onClick={() => {
                setShowMap(false);
                setShowTasks((p) => !p);
              }}
              aria-label="Abrir tareas"
              className="flex h-9 items-center gap-1.5 bg-[#0c0708]/80 px-2.5 sm:px-3 text-xs text-[#d6c9b8] border border-[#3a2822] hover:border-[#8e6d3b] cursor-pointer"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tareas</span>
            </button>
            <button
              onClick={() => {
                setShowTasks(false);
                setShowMap((p) => !p);
              }}
              aria-label="Abrir plano"
              className="flex h-9 items-center gap-1.5 bg-[#0c0708]/80 px-2.5 sm:px-3 text-xs text-[#d6c9b8] border border-[#3a2822] hover:border-[#8e6d3b] cursor-pointer"
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Plano</span>
            </button>
            <button
              onClick={() => updateSetting('muted', !settings.muted)}
              aria-label={settings.muted ? 'Activar audio' : 'Silenciar'}
              className="flex h-9 w-9 items-center justify-center bg-[#0c0708]/80 text-[#d6c9b8] border border-[#3a2822] hover:border-[#8e6d3b] cursor-pointer"
            >
              {settings.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={() => engineRef.current?.pauseGame()}
              aria-label="Pausa"
              className="flex h-9 w-9 items-center justify-center bg-[#0c0708]/80 text-[#d6c9b8] border border-[#3a2822] hover:border-[#8e6d3b] cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Escape Bridge Finale Objective Banner */}
          {hud.escapeActive && (
            <div className="pointer-events-none absolute left-1/2 top-5 z-20 flex w-80 max-w-[90vw] -translate-x-1/2 flex-col items-center gap-1 border border-[#ff3850]/85 bg-[#240409]/92 px-5 py-2.5 text-center">
              <span className="text-[11px] font-bold tracking-[0.14em] text-[#ffb8bf] uppercase">
                ¡Corre por el puente y activa la palanca!
              </span>
              <span className="text-[11px] text-[#e8d5d7]">
                Shift para correr · E en la palanca al final
              </span>
            </div>
          )}

          {/* Awake Monster 25-second Survival Timer */}
          {!hud.escapeActive && hud.monsterAwakeTimer > 0 && (
            <div className="pointer-events-none absolute left-1/2 top-5 z-20 flex w-60 -translate-x-1/2 flex-col gap-1 bg-[#1b0508]/90 px-4 py-2 border border-[#a81e2c]/70">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#ffccd1]">
                <span>El Huésped despierto</span>
                <span className="font-[var(--font-mono)] tabular-nums">
                  {Math.ceil(hud.monsterAwakeTimer)} s
                </span>
              </div>
              <div className="h-1 w-full bg-[#360d12]">
                <div
                  className="h-full bg-[#e52437] transition-all duration-100"
                  style={{ width: `${Math.min(100, (hud.monsterAwakeTimer / 25) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Transient Narrative / Event Notification */}
          {hud.statusMessage && (
            <div
              className={`pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 bg-[#14090a]/90 px-5 py-2 text-center text-xs font-medium text-[#f2e2cb] border border-[#7c302e]/60 max-w-md ${
                hud.escapeActive || hud.monsterAwakeTimer > 0 ? 'top-20' : 'top-6'
              }`}
            >
              {hud.statusMessage}
            </div>
          )}

          {/* Bottom-Left Slim Diegetic Meters */}
          <div
            className={`pointer-events-none absolute left-5 z-20 flex flex-col gap-2 bg-[#0c0708]/78 px-3.5 py-2.5 border border-[#3a2822] ${
              touchEnabled ? 'bottom-40 sm:bottom-44 w-36 sm:w-44' : 'bottom-5 w-44'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] text-[#d5c7b4]">
              <span className="flex items-center gap-1.5">
                <Flashlight className="h-3 w-3 text-[#f0be6a]" />
                {!hud.flashlightOn && hud.battery < 100 ? 'Cargando' : 'Linterna'}
              </span>
              <span className="font-[var(--font-mono)] tabular-nums">{hud.battery}%</span>
            </div>
            <div className="h-1 w-full bg-[#241a18]">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${hud.battery}%`,
                  backgroundColor:
                    !hud.flashlightOn && hud.battery < 100
                      ? '#61c984'
                      : hud.battery < 20
                        ? '#e52437'
                        : '#e0a951',
                }}
              />
            </div>

            {hud.stamina < 98 && (
              <div className="h-1 w-full bg-[#241a18]">
                <div
                  className="h-full bg-[#a8c4dc] transition-all duration-100"
                  style={{ width: `${hud.stamina}%` }}
                />
              </div>
            )}

            {hud.health < 100 && (
              <div className="flex items-center gap-2 text-[11px] text-[#eb5d6b]">
                <span>Salud</span>
                <div className="h-1 flex-1 bg-[#2a1214]">
                  <div className="h-full bg-[#d91c2e]" style={{ width: `${hud.health}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* Bottom-Center Discreet Collapsible Controls Bar */}
          {settings.showControls && !touchEnabled && (
            <div className="pointer-events-none absolute bottom-5 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-3 bg-[#0c0708]/75 px-4 py-1.5 text-[11px] text-[#b3a494] border border-[#32221c] md:flex whitespace-nowrap">
              <span>WASD Mover</span>
              <span>·</span>
              <span>Shift Correr</span>
              <span>·</span>
              <span>C Agacharse</span>
              <span>·</span>
              <span>F Linterna</span>
              <span>·</span>
              <span>E Interactuar</span>
              <span>·</span>
              <span>M Plano</span>
              <span>·</span>
              <span>T Tareas</span>
              <span>·</span>
              <span>H Ocultar</span>
            </div>
          )}

          {/* Pointer-lock gentle hint only if unlocked on desktop */}
          {isPlaying && !hud.pointerLocked && !touchEnabled && (
            <div className="pointer-events-none absolute bottom-5 right-5 z-20 hidden bg-[#0c0708]/78 px-3 py-1.5 text-[11px] text-[#b8a795] border border-[#32221c] sm:flex items-center gap-1.5">
              <BatteryCharging className="h-3 w-3 text-[#d49a45]" />
              <span>Haz clic para mirar con el ratón</span>
            </div>
          )}

          {/* Mobile / Tablet Multi-Touch Controls */}
          {touchEnabled && !showMap && !showTasks && !showSoundtrack && !showSettings && (
            <TouchControls
              flashlightOn={hud.flashlightOn}
              crouching={hud.crouching}
              hiding={hud.hiding}
              hasPrompt={Boolean(hud.promptText)}
              battery={hud.battery}
              onMove={handleTouchMove}
              onLook={handleTouchLook}
              onSprint={handleTouchSprint}
              onInteract={handleTouchInteract}
              onToggleFlashlight={handleTouchFlashlight}
              onToggleCrouch={handleTouchCrouch}
            />
          )}
        </>
      )}

      {/* Map Blueprint Modal */}
      {showMap && hud && phase === 'playing' && (
        <MapOverlay hud={hud} onClose={() => setShowMap(false)} />
      )}

      {/* Tasks Checklist Modal */}
      {showTasks && hud && phase === 'playing' && (
        <TasksOverlay hud={hud} onClose={() => setShowTasks(false)} />
      )}

      {/* Aged Parchment Lore Note Reader & Floor 2 Colored Papers */}
      {phase === 'note' && hud?.activeNote && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060304]/86 p-4">
          <div className="relative w-full max-w-lg border border-[#8e6d3b]/65 bg-[#1b1410] p-7 sm:p-9 shadow-2xl">
            <button
              onClick={() => engineRef.current?.closeOverlay()}
              aria-label="Cerrar nota"
              className="absolute right-4 top-4 p-2 text-[#b8a48c] hover:text-[#f7ecdc] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <p className="text-xs text-[#c59a55]">
              {hud.activeNote.location} · {hud.activeNote.date}
            </p>
            <h2 className="mt-1 font-[var(--font-display)] text-2xl font-semibold text-[#f5ead7]">
              {hud.activeNote.title}
            </h2>
            <p className="mt-5 font-[var(--font-letter)] text-lg leading-relaxed text-[#e6d8c3]">
              “{hud.activeNote.body}”
            </p>
            {hud.activeNote.clueTag && (
              <div className="mt-5 border-t border-[#4b3827] pt-3 text-xs font-medium text-[#e0b265]">
                Pista guardada · {hud.activeNote.clueTag}
              </div>
            )}
            <button
              onClick={() => engineRef.current?.closeOverlay()}
              className="mt-6 bg-[#8f1a26] px-6 py-2 text-xs font-semibold text-[#faf2e9] hover:bg-[#b02130] cursor-pointer"
            >
              Continuar explorando
            </button>
          </div>
        </div>
      )}

      {phase === 'note' && hud?.f2ActivePaper && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060304]/86 p-4">
          <div
            className="relative w-full max-w-md border p-7 shadow-2xl"
            style={{
              borderColor: hud.f2ActivePaper.colorId ? F2_COLOR_META[hud.f2ActivePaper.colorId].hex : '#d4a44a',
              backgroundColor: hud.f2ActivePaper.colorId ? F2_COLOR_META[hud.f2ActivePaper.colorId].darkBg : '#1b1410',
            }}
          >
            <button
              onClick={() => engineRef.current?.closeOverlay()}
              aria-label="Cerrar papel"
              className="absolute right-4 top-4 p-2 text-[#e0d2c0] hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <p className="text-xs text-[#e3d2bd]">{hud.f2ActivePaper.location}</p>
            <h2 className="mt-1 font-[var(--font-display)] text-2xl font-semibold text-white">
              {hud.f2ActivePaper.title}
            </h2>
            {hud.f2ActivePaper.digit !== undefined && (
              <div className="my-5 flex items-center justify-center border border-white/25 bg-black/35 py-4 font-[var(--font-mono)] text-5xl font-bold text-white">
                {hud.f2ActivePaper.digit}
              </div>
            )}
            {hud.f2ActivePaper.combo && (
              <div className="my-5 flex flex-wrap items-center justify-center gap-2">
                {hud.f2ActivePaper.combo.map((c, idx) => (
                  <span
                    key={`${c}-${idx}`}
                    className="border px-2.5 py-1 text-xs font-bold uppercase"
                    style={{
                      borderColor: F2_COLOR_META[c].hex,
                      backgroundColor: F2_COLOR_META[c].darkBg,
                      color: F2_COLOR_META[c].hex,
                    }}
                  >
                    {idx + 1}. {F2_COLOR_META[c].name}
                  </span>
                ))}
              </div>
            )}
            <p className="text-sm leading-relaxed text-[#f0e5d7]">{hud.f2ActivePaper.body}</p>
            <button
              onClick={() => engineRef.current?.closeOverlay()}
              className="mt-6 bg-black/50 border border-white/30 px-6 py-2 text-xs font-semibold text-white hover:bg-black/70 cursor-pointer"
            >
              Guardar en tareas
            </button>
          </div>
        </div>
      )}

      {/* Live 3D CCTV Surveillance Switcher */}
      {phase === 'cctv' && hud && (
        <CameraFeedModal
          feeds={hud.cameraFeeds}
          activeIndex={hud.activeCameraIndex}
          onSelect={(idx) => engineRef.current?.setActiveCamera(idx)}
          onClose={() => engineRef.current?.closeOverlay()}
        />
      )}

      {/* Floor 2 Elevator 4-Digit Brass Keypad */}
      {phase === 'elevator_keypad' && hud && (
        <ElevatorKeypadModal
          hud={hud}
          onSubmit={(digits) => engineRef.current?.submitElevatorCode(digits) ?? false}
          onClose={() => engineRef.current?.closeOverlay()}
        />
      )}

      {/* Interactive Puzzle Modals (Keys & Boiler Gate) */}
      {phase === 'puzzle' && hud?.activePuzzle && (
        <PuzzleModal
          puzzleId={hud.activePuzzle}
          notesFound={hud.notesFound}
          codes={hud.puzzleCodes}
          onSolve={handleSolvePuzzle}
          onFeedback={(ok) => engineRef.current?.notifyPuzzleFeedback(ok)}
          onClose={() => engineRef.current?.closeOverlay()}
        />
      )}

      {/* Pause & Accessibility Settings Menu */}
      {phase === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060304]/86 p-4">
          <div className="w-full max-w-md border border-[#6e5231]/60 bg-[#120b0b] p-7">
            <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#f3eadb]">
              Pausa
            </h2>
            <p className="mt-1 text-xs text-[#a99886]">
              Ajusta gráficos, volumen, sensibilidad o controles táctiles desde Configuración.
            </p>
            <div className="mt-6 space-y-3 text-sm">
              <button
                onClick={() => setShowSettings(true)}
                className="flex w-full items-center justify-between border border-[#7c5d36]/80 bg-[#1d1311] px-4 py-3 text-xs font-medium text-[#f3e6d3] hover:border-[#d49a45] hover:bg-[#241715] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Settings className="h-4 w-4 text-[#d49a45]" />
                  <span>Configuración</span>
                </span>
                <span className="text-[#c59a55]">Abrir</span>
              </button>
              <button
                onClick={() => setShowSoundtrack(true)}
                className="flex w-full items-center justify-between border border-[#5a4028] bg-[#1a1110] px-4 py-2.5 text-xs text-[#e9cfa2] hover:border-[#d49a45] cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Music className="h-3.5 w-3.5 text-[#d49a45]" />
                  <span>Banda sonora (escuchar / WAV)</span>
                </span>
                <span className="text-[#b8965d]">Abrir</span>
              </button>
            </div>
            <div className="mt-7 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => engineRef.current?.resumeGame()}
                  className="flex flex-1 items-center justify-center gap-2 bg-[#9f1927] px-5 py-2.5 text-sm font-semibold text-[#faf3eb] hover:bg-[#be2131] cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  <span>Reanudar</span>
                </button>
                <button
                  onClick={() => engineRef.current?.restartGame()}
                  className="flex items-center justify-center gap-2 border border-[#543a2b] bg-[#1a1110] px-4 py-2.5 text-sm text-[#ddd0bf] hover:border-[#9b7644] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reiniciar</span>
                </button>
              </div>
              <button
                onClick={() => {
                  setShowMap(false);
                  setShowTasks(false);
                  engineRef.current?.returnToMainMenu();
                }}
                className="flex w-full items-center justify-center gap-2 border border-[#422e24] bg-[#140d0c] px-4 py-2.5 text-xs font-medium text-[#cbbba8] hover:border-[#8f6c40] hover:text-[#f6eee2] transition-colors cursor-pointer"
              >
                <Home className="h-3.5 w-3.5" />
                <span>Menú principal</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Caught / Listener / Suffocated Ending */}
      {phase === 'caught' && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#280308]/92 p-6 text-center">
          <h2 className="font-[var(--font-display)] text-4xl font-semibold tracking-wide text-[#ffced3] sm:text-6xl">
            {hud?.caughtReason === 'suffocated'
              ? 'Te has asfixiado'
              : hud?.caughtReason === 'listener'
                ? 'Te ha escuchado'
                : 'Has sido encontrado'}
          </h2>
          <p className="mt-3 max-w-md text-sm text-[#e3b5ba]">
            {hud?.caughtReason === 'suffocated'
              ? 'Permaneciste más de 20 segundos encerrado dentro del armario sin aire.'
              : hud?.caughtReason === 'listener'
                ? 'El monstruo sin ojos del Segundo Piso siguió tus pasos. Camina agachado (C) para no hacer ruido.'
                : 'El Huésped Escarlata reclama otra alma en los pasillos de 1929.'}
          </p>
          <button
            onClick={() => engineRef.current?.restartGame()}
            className="mt-8 bg-[#f3e6d6] px-8 py-3 text-sm font-semibold text-[#2a060b] hover:bg-white cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Cinematic letterbox for bridge rebuild & elevator next chapter transition */}
      {(phase === 'building_bridge' || phase === 'elevator_ending' || phase === 'finale_cutscene' || phase === 'bridge_collapse') && (
        <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between">
          <div className="h-[11vh] w-full bg-black" />
          <div className="flex h-[13vh] w-full items-center justify-center bg-black px-6 text-center">
            <p className="font-[var(--font-display)] text-sm tracking-[0.18em] text-[#f6d9a8] uppercase sm:text-base">
              {phase === 'building_bridge'
                ? 'Reconstruyendo el puente hacia el Hotel Carmesí…'
                : phase === 'elevator_ending'
                  ? 'Subiendo en el ascensor hacia el siguiente capítulo…'
                  : phase === 'finale_cutscene'
                    ? 'La puerta se abre…'
                    : 'El puente se derrumba hacia el abismo…'}
            </p>
          </div>
        </div>
      )}

      {/* Next Chapter / Elevator Victory Ending */}
      {phase === 'victory' && hud && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080607]/92 p-6 text-center">
          <p className="text-xs tracking-wide text-[#d49a45]">Capítulo 2 completado · Ascensor activado</p>
          <h2 className="mt-2 font-[var(--font-display)] text-4xl font-semibold tracking-wide text-[#f6eee2] sm:text-6xl">
            Siguiente capítulo
          </h2>
          <p className="mt-3 max-w-md text-sm text-[#cbbba8]">
            Reconstruiste el puente, descansaste los 7 cadáveres en sus tumbas, restauraste la energía y escapaste del Oyente sin Ojos.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm text-[#d4c6b4] tabular-nums">
            <span>Tiempo · {formatTime(hud.elapsedSeconds)}</span>
            <span>·</span>
            <span>Tumbas · {hud.f2CorpsesPlaced}/7</span>
            <span>·</span>
            <span>Baterías · {hud.f2BatteriesCollected}/12</span>
            <span>·</span>
            <span>Papeles · {hud.f2PapersFound.length}/5</span>
          </div>
          {hud.bestTimeSeconds != null && (
            <p className="mt-2 text-xs text-[#9c8c7c] tabular-nums">
              Mejor marca · {formatTime(hud.bestTimeSeconds)}
            </p>
          )}
          <button
            onClick={() => engineRef.current?.restartGame()}
            className="mt-8 bg-[#9f1927] px-8 py-3 text-sm font-semibold text-[#faf3eb] hover:bg-[#be2131] cursor-pointer"
          >
            Jugar de nuevo
          </button>
        </div>
      )}

      {/* Original Soundtrack Preview & WAV Download Modal */}
      {showSoundtrack && (
        <SoundtrackModal onClose={() => setShowSoundtrack(false)} />
      )}

      {/* Graphics, Volume, Sensitivity & Touch Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          effectiveQuality={engineRef.current?.getEffectiveQuality()}
          touchEnabled={touchEnabled}
          onUpdateSetting={updateSetting}
          onToggleTouch={handleToggleTouch}
          onReset={handleResetSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
