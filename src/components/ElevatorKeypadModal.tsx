import { useState } from 'react';
import { Delete, KeyRound, X } from 'lucide-react';
import { F2_COLOR_META, HudSnapshot } from '../game/types';

interface ElevatorKeypadModalProps {
  hud: HudSnapshot;
  onSubmit: (digits: number[]) => boolean;
  onClose: () => void;
}

export function ElevatorKeypadModal({ hud, onSubmit, onClose }: ElevatorKeypadModalProps) {
  const [digits, setDigits] = useState<number[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasCombo = hud.f2PapersFound.includes('paper_combo');
  const foundColors = (['red', 'blue', 'green', 'yellow'] as const).filter((c) =>
    hud.f2PapersFound.includes(`paper_${c}`)
  );

  const pressDigit = (d: number) => {
    setErrorMsg(null);
    if (digits.length < 4) {
      setDigits((prev) => [...prev, d]);
    }
  };

  const handleConfirm = () => {
    if (digits.length !== 4) {
      setErrorMsg('Introduce los 4 dígitos.');
      return;
    }
    const ok = onSubmit(digits);
    if (!ok) {
      if (!hud.f2PowerRestored) {
        setErrorMsg('Sin electricidad: instala las 12 baterías en el cuadro eléctrico.');
      } else if (hud.f2CorpsesPlaced < hud.f2CorpsesTotal) {
        setErrorMsg(`Faltan ${hud.f2CorpsesTotal - hud.f2CorpsesPlaced} cadáveres en las tumbas.`);
      } else {
        setErrorMsg('Código incorrecto. El ruido alertó al monstruo sin ojos.');
      }
      setDigits([]);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060304]/88 p-4">
      <div className="relative w-full max-w-md border border-[#8e6d3b]/65 bg-[#120d0a] p-6">
        <button
          onClick={onClose}
          aria-label="Cerrar teclado"
          className="absolute right-4 top-4 p-2 text-[#a89886] hover:text-[#f0e6d6] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 text-[#e2b462]">
          <KeyRound className="h-5 w-5" />
          <h2 className="font-[var(--font-display)] text-xl font-semibold text-[#f3eadb]">
            Ascensor · Siguiente Capítulo
          </h2>
        </div>

        {/* Status checks */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className={hud.f2CorpsesPlaced >= hud.f2CorpsesTotal ? 'text-[#61c984]' : 'text-[#d4a46a]'}>
            Tumbas: {hud.f2CorpsesPlaced} / {hud.f2CorpsesTotal}
          </span>
          <span className={hud.f2PowerRestored ? 'text-[#61c984]' : 'text-[#d4a46a]'}>
            Electricidad: {hud.f2PowerRestored ? 'Activa' : `${hud.f2BatteriesCollected} / ${hud.f2BatteriesTotal}`}
          </span>
        </div>

        {/* Found color papers & order reference */}
        <div className="mt-4 border border-[#3a2b20] bg-[#0b0706] p-3">
          <p className="text-[11px] font-medium text-[#b8a58f]">Papeles de color encontrados</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {foundColors.length === 0 ? (
              <span className="text-[11px] text-[#78685a]">Ninguno aún</span>
            ) : (
              foundColors.map((c) => {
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
              })
            )}
          </div>
          {hasCombo && (
            <p className="mt-2.5 border-t border-[#2a1f18] pt-2 text-[11px] text-[#f0c975]">
              Orden:{' '}
              {hud.puzzleCodes.f2ColorCombo.map((c) => F2_COLOR_META[c].name).join(' → ')}
            </p>
          )}
        </div>

        {/* Display slots */}
        <div className="mt-5 grid grid-cols-4 gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex h-14 items-center justify-center border border-[#7c6139]/70 bg-[#080504] font-[var(--font-mono)] text-2xl font-bold text-[#f6d992]"
            >
              {digits[i] !== undefined ? digits[i] : '–'}
            </div>
          ))}
        </div>

        {errorMsg && (
          <p className="mt-3 text-center text-xs font-medium text-[#ff707c]">{errorMsg}</p>
        )}

        {/* Numeric keypad */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              onClick={() => pressDigit(n)}
              className="h-11 border border-[#4a3626] bg-[#1a130f] font-[var(--font-mono)] text-base font-semibold text-[#efe2cd] hover:border-[#b89253] hover:bg-[#261b14] cursor-pointer"
            >
              {n}
            </button>
          ))}
          <button
            onClick={() => {
              setErrorMsg(null);
              setDigits((prev) => prev.slice(0, -1));
            }}
            aria-label="Borrar"
            className="flex h-11 items-center justify-center border border-[#4a3626] bg-[#1a130f] text-[#cbb79e] hover:border-[#b89253] cursor-pointer"
          >
            <Delete className="h-4 w-4" />
          </button>
          <button
            onClick={() => pressDigit(0)}
            className="h-11 border border-[#4a3626] bg-[#1a130f] font-[var(--font-mono)] text-base font-semibold text-[#efe2cd] hover:border-[#b89253] hover:bg-[#261b14] cursor-pointer"
          >
            0
          </button>
          <button
            onClick={handleConfirm}
            className="h-11 border border-[#4a8559] bg-[#1d4a2b] text-xs font-bold tracking-wide text-[#e2ffea] hover:bg-[#256338] cursor-pointer"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
