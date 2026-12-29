import { useEffect } from 'react';
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CameraFeedInfo } from '../game/types';

interface CameraFeedModalProps {
  feeds: CameraFeedInfo[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}

export function CameraFeedModal({ feeds, activeIndex, onSelect, onClose }: CameraFeedModalProps) {
  const active = feeds[activeIndex] ?? feeds[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft') {
        onSelect((activeIndex - 1 + feeds.length) % feeds.length);
      } else if (e.code === 'ArrowRight') {
        onSelect((activeIndex + 1) % feeds.length);
      } else if (e.code === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, feeds.length, onSelect, onClose]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-5 sm:p-8">
      {/* Subtle CRT phosphor vignette & scanlines over live 3D camera feed (no backdrop-filter) */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(16, 48, 28, 0.16) 0px, rgba(16, 48, 28, 0.16) 1px, transparent 1px, transparent 4px)',
          boxShadow: 'inset 0 0 120px 36px rgba(4, 16, 10, 0.72)',
        }}
      />

      {/* Top surveillance header */}
      <div className="pointer-events-auto flex items-center justify-between border border-[#3f7a53]/65 bg-[#06110b]/90 px-4 py-3">
        <div className="flex items-center gap-3">
          <Camera className="h-4 w-4 text-[#6ee7a0]" />
          <div>
            <p className="font-[var(--font-mono)] text-xs font-semibold tracking-wider text-[#9bf0bc]">
              {active.code} · {active.name.toUpperCase()}
            </p>
            <p className="text-[11px] text-[#74a988]">{active.zone} · Señal analógica 1929</p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Cerrar cámaras"
          className="flex items-center gap-1.5 border border-[#3f7a53]/70 bg-[#0b1f14] px-3 py-1.5 text-xs text-[#b9f3cf] hover:bg-[#143322] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
          <span>Salir (Esc)</span>
        </button>
      </div>

      {/* Bottom channel selector bar */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-2xl flex-col gap-2.5 border border-[#3f7a53]/65 bg-[#06110b]/92 p-3">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => onSelect((activeIndex - 1 + feeds.length) % feeds.length)}
            className="flex items-center gap-1 border border-[#3a6c4c] bg-[#0b1f14] px-2.5 py-1.5 text-xs text-[#aef0c8] hover:bg-[#143322] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Anterior</span>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {feeds.map((feed, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={feed.id}
                  onClick={() => onSelect(idx)}
                  className={`border px-2.5 py-1 font-[var(--font-mono)] text-[11px] transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#6ee7a0] bg-[#19422b] font-semibold text-[#e2ffed]'
                      : 'border-[#2c543a] bg-[#091810] text-[#7fb593] hover:border-[#4e8f66]'
                  }`}
                >
                  {feed.code}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => onSelect((activeIndex + 1) % feeds.length)}
            className="flex items-center gap-1 border border-[#3a6c4c] bg-[#0b1f14] px-2.5 py-1.5 text-xs text-[#aef0c8] hover:bg-[#143322] cursor-pointer"
          >
            <span className="hidden sm:inline">Siguiente</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <p className="text-center text-[11px] text-[#78a88b]">
          Usa las flechas ← → o pulsa un canal para cambiar de cámara · Esc para volver al juego
        </p>
      </div>
    </div>
  );
}
