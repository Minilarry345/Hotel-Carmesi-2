import { Check, Circle, X } from 'lucide-react';
import { F2_COLOR_META, HudSnapshot } from '../game/types';

interface TasksOverlayProps {
  hud: HudSnapshot;
  onClose: () => void;
}

interface TaskItem {
  id: string;
  title: string;
  detail: string;
  done: boolean;
}

export function TasksOverlay({ hud, onClose }: TasksOverlayProps) {
  const colorPapersFound = (['red', 'blue', 'green', 'yellow'] as const).filter((c) =>
    hud.f2PapersFound.includes(`paper_${c}`)
  );
  const hasComboPaper = hud.f2PapersFound.includes('paper_combo');

  const forestTasks: TaskItem[] = [
    {
      id: 'bridge',
      title: 'Reconstruir el puente del bosque',
      detail: hud.bridgeBuilt
        ? 'Puente reconstruido. Puedes cruzar libremente al hotel sin monstruos.'
        : `Tablas: ${hud.planksCollected}/${hud.planksTotal} · Sogas: ${hud.ropesCollected}/${hud.ropesTotal}. Regresa junto a la palanca.`,
      done: hud.bridgeBuilt,
    },
    {
      id: 'secret',
      title: 'Descubrir la Sala Secreta Norte y subir al Piso 2',
      detail: hud.secretRoomFound
        ? 'Sala Secreta descubierta.'
        : 'Cruza el puente al Hotel Carmesí y entra por el Pasadizo Secreto Norte.',
      done: hud.secretRoomFound,
    },
  ];

  const f2Tasks: TaskItem[] = [
    {
      id: 't1_tombs',
      title: '1. Poner 7 cadáveres humanos en 7 tumbas',
      detail: `Colocados: ${hud.f2CorpsesPlaced}/${hud.f2CorpsesTotal} · Llevando: ${hud.f2CorpsesCarried}. Tumbas en la Galería Superior.`,
      done: hud.f2CorpsesPlaced >= hud.f2CorpsesTotal,
    },
    {
      id: 't2_power',
      title: '2. Restaurar la electricidad con 12 baterías',
      detail: hud.f2PowerRestored
        ? 'Electricidad del Segundo Piso restaurada.'
        : `Baterías recogidas: ${hud.f2BatteriesCollected}/${hud.f2BatteriesTotal}. Instálalas en el cuadro del Pasillo Superior.`,
      done: hud.f2PowerRestored,
    },
    {
      id: 't3_card',
      title: '3. Escanear la tarjeta de acceso en Residencias',
      detail: hud.f2CardScanned
        ? 'Residencias desbloqueada. Busca el papel de color Rojo adentro.'
        : hud.f2HasAccessCard
          ? 'Tienes la tarjeta. Escanéala junto a la puerta de Residencias (requiere luz).'
          : 'Encuentra la tarjeta de acceso en el Almacén.',
      done: hud.f2CardScanned,
    },
    {
      id: 't4_colors',
      title: '4. Encontrar los 4 papeles de color (código de 4 dígitos)',
      detail: `Encontrados: ${colorPapersFound.length}/4 (Rojo, Azul, Verde, Amarillo).`,
      done: colorPapersFound.length === 4,
    },
    {
      id: 't5_elevator',
      title: '5. Buscar la combinación de colores y subir al ascensor',
      detail: hud.f2ElevatorUnlocked
        ? '¡Ascensor abierto! Entra en la cabina del Pasillo Oeste.'
        : hasComboPaper
          ? `Orden: ${hud.puzzleCodes.f2ColorCombo.map((c) => F2_COLOR_META[c].name).join(' → ')}.`
          : 'Busca el papel con el orden en la Galería Superior y usa el teclado del ascensor.',
      done: hud.phase === 'victory',
    },
  ];

  const allTasks = [...forestTasks, ...f2Tasks];
  const completedCount = allTasks.filter((t) => t.done).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060304]/86 p-4">
      <div className="relative max-h-[88vh] w-full max-w-xl overflow-y-auto border border-[#8e6d3b]/55 bg-[#120b0b] p-6 sm:p-7">
        <button
          onClick={onClose}
          aria-label="Cerrar tareas"
          className="absolute right-4 top-4 p-2 text-[#a89886] hover:text-[#f0e6d6] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-[var(--font-display)] text-xl font-semibold text-[#f3eadb]">
          Tareas pendientes
        </h2>
        <p className="mt-1 text-xs text-[#ab9c8b] tabular-nums">
          Completadas: {completedCount} / {allTasks.length} · Pulsa T o Esc para volver
        </p>

        {/* Bosque & Puente */}
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-[#9dbba6]">
          Bosque y entrada (sin monstruos)
        </p>
        <div className="mt-1.5 divide-y divide-[#2f201b] border-t border-b border-[#2f201b]">
          {forestTasks.map((task) => (
            <div key={task.id} className="flex items-start gap-3 py-2.5">
              {task.done ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#61c984]" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#9c8057]" />
              )}
              <div className="min-w-0">
                <p className={`text-sm font-medium ${task.done ? 'text-[#8c8175] line-through' : 'text-[#f2e8d8]'}`}>
                  {task.title}
                </p>
                <p className="mt-0.5 text-xs text-[#a89989]">{task.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Segundo Piso */}
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-[#f0a3a8]">
          Segundo Piso · Oyente sin ojos (camina agachado con C)
        </p>
        <div className="mt-1.5 divide-y divide-[#2f201b] border-t border-b border-[#2f201b]">
          {f2Tasks.map((task) => (
            <div key={task.id} className="flex items-start gap-3 py-2.5">
              {task.done ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#61c984]" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#9c8057]" />
              )}
              <div className="min-w-0">
                <p className={`text-sm font-medium ${task.done ? 'text-[#8c8175] line-through' : 'text-[#f2e8d8]'}`}>
                  {task.title}
                </p>
                <p className="mt-0.5 text-xs text-[#a89989]">{task.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Color papers badges */}
        {colorPapersFound.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {colorPapersFound.map((c) => {
              const meta = F2_COLOR_META[c];
              return (
                <span
                  key={c}
                  className="inline-flex items-center gap-1.5 border px-2 py-0.5 text-[11px] font-semibold"
                  style={{ borderColor: meta.hex, backgroundColor: meta.darkBg, color: meta.hex }}
                >
                  {meta.name}: {hud.puzzleCodes.f2ColorDigits[c]}
                </span>
              );
            })}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#c7b6a1] tabular-nums">
          <span>Salas del Piso 2 · {hud.f2RoomsVisited.length} / 6</span>
          <span>Archivos · {hud.notesFound.length} / 8</span>
        </div>
      </div>
    </div>
  );
}
