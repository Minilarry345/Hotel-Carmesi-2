import { useState } from 'react';
import { ChevronDown, ChevronUp, Crown, Flower2, KeyRound, Moon, X } from 'lucide-react';
import { getDynamicLoreNote, LORE_NOTES } from '../game/hotelMap';
import { PuzzleCodes, PuzzleId, TOME_LABELS, TomeSymbol } from '../game/types';

interface PuzzleModalProps {
  puzzleId: PuzzleId;
  notesFound: string[];
  codes: PuzzleCodes;
  onSolve: (id: PuzzleId) => void;
  onFeedback: (success: boolean) => void;
  onClose: () => void;
}

const SYMBOL_ICONS: Record<TomeSymbol, typeof Moon> = {
  luna: Moon,
  llave: KeyRound,
  rosa: Flower2,
  corona: Crown,
};

const TOME_OPTIONS: TomeSymbol[] = ['corona', 'rosa', 'luna', 'llave'];

export function PuzzleModal({ puzzleId, notesFound, codes, onSolve, onFeedback, onClose }: PuzzleModalProps) {
  // 1. Safe puzzle state
  const [digits, setDigits] = useState<number[]>([0, 0, 0, 0]);
  // 2. Tome symbol sequence state
  const [sequence, setSequence] = useState<TomeSymbol[]>([]);
  // 3. Breaker switch state (4 levers)
  const [switches, setSwitches] = useState<boolean[]>([false, true, false, false]);
  // 4. Steam pressure valves state
  const [valves, setValves] = useState<number[]>([0, 0, 0]);
  const [errorText, setErrorText] = useState<string | null>(null);

  const relevantClues = LORE_NOTES.filter((n) => n.puzzleId === puzzleId && notesFound.includes(n.id)).map((n) =>
    getDynamicLoreNote(n, codes)
  );

  const handleSafeSubmit = () => {
    const ok = codes.safeDigits.every((d, i) => digits[i] === d);
    if (ok) {
      setErrorText(null);
      onSolve('safe_bronze');
    } else {
      onFeedback(false);
      setErrorText('La cerradura se resiste. Revisa las notas del vestíbulo y el comedor.');
    }
  };

  const handleTomeClick = (sym: TomeSymbol) => {
    if (sequence.includes(sym)) return;
    const next = [...sequence, sym];
    setSequence(next);
    setErrorText(null);
    const idx = next.length - 1;
    if (next[idx] !== codes.tomeOrder[idx]) {
      onFeedback(false);
      setErrorText('El orden es incorrecto. Los sellos vuelven a cerrarse.');
      setTimeout(() => setSequence([]), 450);
      return;
    }
    if (next.length === 4) {
      onSolve('tomos_silver');
    }
  };

  const totalVolts = switches.reduce((sum, on, i) => sum + (on ? codes.breakerWatts[i] : 0), 0);

  const handleBreakerSubmit = () => {
    if (totalVolts === codes.breakerVoltage && switches.every((s, i) => s === codes.breakerTarget[i])) {
      setErrorText(null);
      onSolve('breaker_gate');
    } else {
      onFeedback(false);
      setErrorText(`Voltaje actual: ${totalVolts} V. El motor requiere exactamente ${codes.breakerVoltage} V.`);
    }
  };

  const handleValvesSubmit = () => {
    const ok = codes.valveTargets.every((t, i) => valves[i] === t);
    if (ok) {
      setErrorText(null);
      onSolve('valves_crimson');
    } else {
      onFeedback(false);
      setErrorText('La presión del vapor no coincide con el diario del guardián.');
    }
  };

  const titles: Record<PuzzleId, { title: string; subtitle: string; reward: string }> = {
    safe_bronze: {
      title: 'Caja fuerte de Recepción',
      subtitle: 'Introduce la combinación de cuatro cifras para abrir la cerradura de bronce.',
      reward: 'Recompensa: Llave de Bronce',
    },
    tomos_silver: {
      title: 'Vitrina de los Tomos Prohibidos',
      subtitle: 'Pulsa los cuatro sellos grabados en el orden exacto del eclipse.',
      reward: 'Recompensa: Llave de Plata',
    },
    breaker_gate: {
      title: 'Tablero eléctrico de Calderas',
      subtitle: `Activa los circuitos necesarios hasta alcanzar exactamente ${codes.breakerVoltage} voltios.`,
      reward: 'Desbloquea: Reja del Ala de Calderas',
    },
    valves_crimson: {
      title: 'Relicario de Vapor',
      subtitle: 'Equilibra la presión de las tres válvulas de hierro para liberar el sello.',
      reward: 'Recompensa: Llave Carmesí',
    },
  };

  const info = titles[puzzleId];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060304]/86 p-4">
      <div className="relative w-full max-w-xl border border-[#8e6d3b]/55 bg-[#120b0b] p-6 sm:p-8 shadow-2xl">
        <button
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 p-2 text-[#a89886] hover:text-[#f0e6d6] transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="pr-8">
          <p className="text-xs tracking-wide text-[#c59a55]">{info.reward}</p>
          <h2 className="mt-1 font-[var(--font-display)] text-2xl font-semibold text-[#f3eadb]">
            {info.title}
          </h2>
          <p className="mt-2 text-sm text-[#c4b7a7]">{info.subtitle}</p>
        </div>

        <div className="my-6 border-t border-b border-[#3a261f] py-6">
          {puzzleId === 'safe_bronze' && (
            <div className="flex flex-col items-center gap-6">
              <div className="flex items-center gap-3 sm:gap-4">
                {digits.map((d, i) => (
                  <div key={i} className="flex flex-col items-center gap-2">
                    <button
                      onClick={() =>
                        setDigits((prev) => prev.map((v, idx) => (idx === i ? (v + 1) % 10 : v)))
                      }
                      aria-label={`Subir dígito ${i + 1}`}
                      className="flex h-9 w-14 items-center justify-center border border-[#5f4627] bg-[#1e1410] text-[#d9b372] hover:bg-[#2c1e16] cursor-pointer"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <div className="flex h-16 w-14 items-center justify-center border border-[#8e6d3b]/70 bg-[#0b0707] font-[var(--font-mono)] text-3xl font-medium tabular-nums text-[#f4e9d6]">
                      {d}
                    </div>
                    <button
                      onClick={() =>
                        setDigits((prev) => prev.map((v, idx) => (idx === i ? (v + 9) % 10 : v)))
                      }
                      aria-label={`Bajar dígito ${i + 1}`}
                      className="flex h-9 w-14 items-center justify-center border border-[#5f4627] bg-[#1e1410] text-[#d9b372] hover:bg-[#2c1e16] cursor-pointer"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={handleSafeSubmit}
                className="bg-[#9d1d29] px-7 py-2.5 text-sm font-semibold text-[#faf3eb] hover:bg-[#b82332] transition-colors cursor-pointer"
              >
                Probar combinación
              </button>
            </div>
          )}

          {puzzleId === 'tomos_silver' && (
            <div className="flex flex-col items-center gap-6">
              <div className="flex items-center gap-3 text-xs text-[#b7a999]">
                {[0, 1, 2, 3].map((slot) => {
                  const chosen = sequence[slot];
                  return (
                    <div
                      key={slot}
                      className={`flex h-10 w-20 items-center justify-center border ${
                        chosen
                          ? 'border-[#d49a45] bg-[#2a1a10] text-[#f3dfb8]'
                          : 'border-[#3b2922] bg-[#0b0707] text-[#6d5e52]'
                      }`}
                    >
                      {chosen ? TOME_LABELS[chosen] : `${slot + 1}.`}
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {TOME_OPTIONS.map((sym) => {
                  const Icon = SYMBOL_ICONS[sym];
                  const active = sequence.includes(sym);
                  return (
                    <button
                      key={sym}
                      onClick={() => handleTomeClick(sym)}
                      disabled={active}
                      className={`flex flex-col items-center justify-center gap-2 border px-5 py-4 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#d49a45] bg-[#2c1c12] text-[#f4d79f]'
                          : 'border-[#543c29] bg-[#1a1110] text-[#d5c8b6] hover:border-[#b48947] hover:bg-[#241614]'
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                      <span className="text-sm font-medium">{TOME_LABELS[sym]}</span>
                    </button>
                  );
                })}
              </div>

              {sequence.length > 0 && (
                <button
                  onClick={() => {
                    setSequence([]);
                    setErrorText(null);
                  }}
                  className="text-xs text-[#b3a494] underline hover:text-[#f0e6d6] cursor-pointer"
                >
                  Reiniciar secuencia
                </button>
              )}
            </div>
          )}

          {puzzleId === 'breaker_gate' && (
            <div className="flex flex-col items-center gap-6">
              <div className="flex items-baseline gap-2 border border-[#4f3827] bg-[#090606] px-6 py-3">
                <span className="text-xs text-[#a59584]">Voltaje total</span>
                <span
                  className={`font-[var(--font-mono)] text-3xl font-medium tabular-nums ${
                    totalVolts === codes.breakerVoltage
                      ? 'text-[#55d980]'
                      : totalVolts > codes.breakerVoltage
                        ? 'text-[#e83446]'
                        : 'text-[#e5b15c]'
                  }`}
                >
                  {totalVolts} V
                </span>
                <span className="text-xs text-[#7c6e60]">/ {codes.breakerVoltage} V</span>
              </div>

              <div className="grid grid-cols-4 gap-3 w-full max-w-md">
                {['A', 'B', 'C', 'D'].map((label, i) => {
                  const on = switches[i];
                  return (
                    <button
                      key={label}
                      onClick={() => {
                        setErrorText(null);
                        setSwitches((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
                      }}
                      className={`flex flex-col items-center gap-2 border py-4 transition-colors cursor-pointer ${
                        on
                          ? 'border-[#d49a45] bg-[#2a1d11] text-[#f5dfb4]'
                          : 'border-[#382924] bg-[#16100f] text-[#8f8276] hover:border-[#624734]'
                      }`}
                    >
                      <span className="font-[var(--font-display)] text-lg">{label}</span>
                      <span className="font-[var(--font-mono)] text-xs tabular-nums">
                        {codes.breakerWatts[i]} V
                      </span>
                      <span className="text-[11px] font-medium">
                        {on ? 'Activo' : 'Apagado'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={handleBreakerSubmit}
                className="bg-[#9d1d29] px-7 py-2.5 text-sm font-semibold text-[#faf3eb] hover:bg-[#b82332] transition-colors cursor-pointer"
              >
                Conectar corriente
              </button>
            </div>
          )}

          {puzzleId === 'valves_crimson' && (
            <div className="flex flex-col items-center gap-6">
              <div className="grid grid-cols-3 gap-5 w-full max-w-md">
                {['Válvula A', 'Válvula B', 'Válvula C'].map((label, i) => {
                  const v = valves[i];
                  return (
                    <div key={label} className="flex flex-col items-center gap-2 border border-[#4f2826] bg-[#170c0d] p-4">
                      <span className="text-xs font-medium text-[#d4b8aa]">{label}</span>
                      <div className="font-[var(--font-mono)] text-3xl tabular-nums text-[#f23d4f]">
                        {v}
                      </div>
                      <span className="text-[11px] text-[#8f7975]">bar</span>
                      <div className="mt-1 flex items-center gap-2">
                        <button
                          onClick={() =>
                            setValves((prev) => prev.map((x, idx) => (idx === i ? Math.max(0, x - 1) : x)))
                          }
                          aria-label={`Reducir ${label}`}
                          className="h-8 w-8 border border-[#613430] bg-[#241213] text-[#e6d5cc] hover:bg-[#36191b] cursor-pointer"
                        >
                          −
                        </button>
                        <button
                          onClick={() =>
                            setValves((prev) => prev.map((x, idx) => (idx === i ? Math.min(6, x + 1) : x)))
                          }
                          aria-label={`Aumentar ${label}`}
                          className="h-8 w-8 border border-[#613430] bg-[#241213] text-[#e6d5cc] hover:bg-[#36191b] cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={handleValvesSubmit}
                className="bg-[#9d1d29] px-7 py-2.5 text-sm font-semibold text-[#faf3eb] hover:bg-[#b82332] transition-colors cursor-pointer"
              >
                Liberar presión
              </button>
            </div>
          )}
        </div>

        {errorText && (
          <p className="mb-4 text-center text-xs font-medium text-[#ff5e6c]">{errorText}</p>
        )}

        {/* Discovered lore clues reminder */}
        <div className="space-y-2">
          <p className="text-xs text-[#9c8c7c]">
            Pistas encontradas en el hotel: {relevantClues.length}
          </p>
          {relevantClues.length > 0 ? (
            <div className="space-y-1.5">
              {relevantClues.map((clue) => (
                <div key={clue.id} className="text-xs text-[#d6c2a2]">
                  {clue.location} · <span className="font-medium text-[#f2dfbe]">{clue.clueTag}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#7d6f62]">
              Aún no has encontrado notas con pistas para este mecanismo. Explora las habitaciones y pasadizos.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
