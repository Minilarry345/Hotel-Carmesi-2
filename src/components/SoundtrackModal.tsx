import { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Music, Pause, Play, X } from 'lucide-react';
import { SOUNDTRACK_META, SoundtrackId, renderTrackToWavBlob } from '../game/soundtrack';

interface SoundtrackModalProps {
  onClose: () => void;
}

const TRACK_ORDER: SoundtrackId[] = ['title', 'chase'];

function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function SoundtrackModal({ onClose }: SoundtrackModalProps) {
  const [urls, setUrls] = useState<Partial<Record<SoundtrackId, string>>>({});
  const [loading, setLoading] = useState<Partial<Record<SoundtrackId, boolean>>>({});
  const [errors, setErrors] = useState<Partial<Record<SoundtrackId, string>>>({});
  const [playingId, setPlayingId] = useState<SoundtrackId | null>(null);
  const [progress, setProgress] = useState<Record<SoundtrackId, number>>({ title: 0, chase: 0 });
  const [durations, setDurations] = useState<Record<SoundtrackId, number>>({
    title: SOUNDTRACK_META.title.durationSec,
    chase: SOUNDTRACK_META.chase.durationSec,
  });

  const audioRefs = useRef<Partial<Record<SoundtrackId, HTMLAudioElement>>>({});
  const createdUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    const buildTracks = async () => {
      for (const id of TRACK_ORDER) {
        if (cancelled) return;
        setLoading((prev) => ({ ...prev, [id]: true }));
        try {
          const blob = await renderTrackToWavBlob(id);
          if (cancelled) return;
          const url = URL.createObjectURL(blob);
          createdUrlsRef.current.push(url);
          setUrls((prev) => ({ ...prev, [id]: url }));
        } catch {
          if (!cancelled) {
            setErrors((prev) => ({ ...prev, [id]: 'No se pudo generar el archivo de audio.' }));
          }
        } finally {
          if (!cancelled) {
            setLoading((prev) => ({ ...prev, [id]: false }));
          }
        }
      }
    };

    void buildTracks();

    return () => {
      cancelled = true;
      Object.values(audioRefs.current).forEach((el) => {
        if (el) {
          el.pause();
        }
      });
      createdUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      createdUrlsRef.current = [];
    };
  }, []);

  const togglePlay = (id: SoundtrackId) => {
    const target = audioRefs.current[id];
    if (!target || !urls[id]) return;

    if (playingId === id) {
      target.pause();
      setPlayingId(null);
      return;
    }

    // Stop the other track before starting this one
    TRACK_ORDER.forEach((otherId) => {
      if (otherId !== id) {
        const other = audioRefs.current[otherId];
        if (other) {
          other.pause();
        }
      }
    });

    void target.play().then(() => {
      setPlayingId(id);
    }).catch(() => {
      setPlayingId(null);
    });
  };

  const handleDownload = (id: SoundtrackId) => {
    const url = urls[id];
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = SOUNDTRACK_META[id].filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSeek = (id: SoundtrackId, value: number) => {
    const el = audioRefs.current[id];
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    el.currentTime = value * el.duration;
    setProgress((prev) => ({ ...prev, [id]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060304]/88 p-4">
      <div className="relative w-full max-w-lg border border-[#7c5d36]/65 bg-[#120b0b] p-6 sm:p-8 shadow-2xl">
        <button
          onClick={onClose}
          aria-label="Cerrar banda sonora"
          className="absolute right-4 top-4 p-2 text-[#b8a48c] hover:text-[#f7ecdc] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 text-[#d49a45]">
          <Music className="h-4 w-4" />
          <span className="text-xs tracking-wide">Banda sonora original · Hotel Carmesí 2</span>
        </div>
        <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-semibold text-[#f5ead7]">
          Canciones del hotel
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#bba996]">
          Reproduce o descarga en formato WAV estéreo los nuevos temas de inicio y persecución de Hotel Carmesí 2.
        </p>

        <div className="mt-6 space-y-4">
          {TRACK_ORDER.map((id) => {
            const meta = SOUNDTRACK_META[id];
            const url = urls[id];
            const isLoading = Boolean(loading[id]) && !url;
            const isPlaying = playingId === id;
            const error = errors[id];
            const currentFrac = progress[id] ?? 0;
            const totalDur = durations[id] ?? meta.durationSec;

            return (
              <div
                key={id}
                className="border border-[#4a3428] bg-[#1a1110] p-4 transition-colors hover:border-[#7a5837]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-[var(--font-display)] text-base font-semibold text-[#f3e8d6]">
                      {meta.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#b4a18f]">{meta.subtitle}</p>
                    <p className="mt-1 text-[11px] text-[#d49a45] tabular-nums">
                      {meta.bpmLabel} · {formatSeconds(totalDur)}
                    </p>
                  </div>

                  <button
                    onClick={() => handleDownload(id)}
                    disabled={!url}
                    className="flex shrink-0 items-center gap-1.5 border border-[#6b4f31] bg-[#241614] px-3 py-1.5 text-xs text-[#f0e3cf] hover:bg-[#331f1b] disabled:opacity-45 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#d49a45]" />
                    <span>Descargar WAV</span>
                  </button>
                </div>

                {error ? (
                  <p className="mt-3 text-xs text-[#e07a83]">{error}</p>
                ) : (
                  <div className="mt-4 flex items-center gap-3">
                    <button
                      onClick={() => togglePlay(id)}
                      disabled={!url}
                      aria-label={isPlaying ? `Pausar ${meta.title}` : `Reproducir ${meta.title}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#9f1927] text-[#fcf5ee] hover:bg-[#be2131] disabled:opacity-45 cursor-pointer"
                    >
                      {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 ml-0.5" />
                      )}
                    </button>

                    <div className="flex flex-1 flex-col gap-1">
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.005}
                        value={currentFrac}
                        disabled={!url}
                        onChange={(e) => handleSeek(id, Number(e.target.value))}
                        aria-label={`Progreso de ${meta.title}`}
                        className="w-full accent-[#d49a45] disabled:opacity-40 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-[#9e8c7a] font-[var(--font-mono)] tabular-nums">
                        <span>{isLoading ? 'Generando pista…' : formatSeconds(currentFrac * totalDur)}</span>
                        <span>{formatSeconds(totalDur)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {url && (
                  <audio
                    ref={(el) => {
                      if (el) {
                        audioRefs.current[id] = el;
                      } else {
                        delete audioRefs.current[id];
                      }
                    }}
                    src={url}
                    preload="auto"
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      if (Number.isFinite(d) && d > 0) {
                        setDurations((prev) => ({ ...prev, [id]: d }));
                      }
                    }}
                    onTimeUpdate={(e) => {
                      const el = e.currentTarget;
                      if (Number.isFinite(el.duration) && el.duration > 0) {
                        setProgress((prev) => ({ ...prev, [id]: el.currentTime / el.duration }));
                      }
                    }}
                    onEnded={() => {
                      setPlayingId((curr) => (curr === id ? null : curr));
                      setProgress((prev) => ({ ...prev, [id]: 0 }));
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full border border-[#543a2b] bg-[#1a1110] px-5 py-2.5 text-xs font-medium text-[#e6d8c4] hover:border-[#8f6c40] cursor-pointer"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}
