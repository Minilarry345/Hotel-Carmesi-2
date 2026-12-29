import {
  Gauge,
  MousePointer2,
  RotateCcw,
  Settings,
  Smartphone,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GRAPHICS_QUALITY_OPTIONS, GameSettings, GraphicsQuality } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  effectiveQuality?: Exclude<GraphicsQuality, 'auto'>;
  touchEnabled: boolean;
  onUpdateSetting: <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => void;
  onToggleTouch: (enabled: boolean) => void;
  onReset: () => void;
  onClose: () => void;
}

const QUALITY_LABELS: Record<Exclude<GraphicsQuality, 'auto'>, string> = {
  high: 'Alta',
  medium: 'Medio',
  low: 'Bajo',
  very_low: 'Muy bajo',
};

export function SettingsModal({
  settings,
  effectiveQuality,
  touchEnabled,
  onUpdateSetting,
  onToggleTouch,
  onReset,
  onClose,
}: SettingsModalProps) {
  const selectedMeta =
    GRAPHICS_QUALITY_OPTIONS.find((opt) => opt.id === settings.graphicsQuality) ??
    GRAPHICS_QUALITY_OPTIONS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060304]/90 p-4">
      <div className="relative w-full max-w-lg border border-[#7c5d36]/70 bg-[#120b0b] p-6 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label="Cerrar configuración"
          className="absolute right-4 top-4 p-2 text-[#b8a48c] hover:text-[#f7ecdc] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-[#d49a45]">
          <Settings className="h-4 w-4" />
          <span className="text-xs tracking-wide uppercase">Preferencias del juego</span>
        </div>
        <h2 className="mt-1 font-[var(--font-display)] text-2xl font-semibold text-[#f5ead7]">
          Configuración
        </h2>

        <div className="mt-6 space-y-6 text-sm">
          {/* Graphics Quality Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#d6c7b4]">
              <span className="flex items-center gap-2 font-medium">
                <Gauge className="h-3.5 w-3.5 text-[#d49a45]" />
                <span>Calidad de gráficos</span>
              </span>
              {settings.graphicsQuality === 'auto' && effectiveQuality && (
                <span className="font-[var(--font-mono)] text-[11px] text-[#c59a55]">
                  Detectado: {QUALITY_LABELS[effectiveQuality]}
                </span>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {GRAPHICS_QUALITY_OPTIONS.map((opt) => {
                const active = settings.graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSetting('graphicsQuality', opt.id)}
                    className={`border px-1.5 py-2 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#d49a45] bg-[#9f1927] text-[#fcf5ee]'
                        : 'border-[#3d2922] bg-[#1a1110] text-[#cbbba8] hover:border-[#7c5c38] hover:text-[#f3eadb]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#a79583]">{selectedMeta.desc}</p>
          </div>

          {/* Master Volume Slider + Mute */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#d6c7b4]">
              <span className="flex items-center gap-2 font-medium">
                {settings.muted || settings.volume === 0 ? (
                  <VolumeX className="h-3.5 w-3.5 text-[#e06d75]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-[#d49a45]" />
                )}
                <span>Volumen</span>
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onUpdateSetting('muted', !settings.muted)}
                  className="text-[11px] text-[#cbbba8] underline underline-offset-2 hover:text-[#f5ead7] cursor-pointer"
                >
                  {settings.muted ? 'Activar' : 'Silenciar'}
                </button>
                <span className="w-10 text-right font-[var(--font-mono)] tabular-nums text-[#f3eadb]">
                  {settings.muted ? '0%' : `${Math.round(settings.volume * 100)}%`}
                </span>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.muted ? 0 : settings.volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                onUpdateSetting('volume', v);
                if (v > 0 && settings.muted) {
                  onUpdateSetting('muted', false);
                } else if (v === 0 && !settings.muted) {
                  onUpdateSetting('muted', true);
                }
              }}
              aria-label="Volumen general"
              className="w-full accent-[#d49a45] cursor-pointer"
            />
          </div>

          {/* Mouse Sensitivity */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#d6c7b4]">
              <span className="flex items-center gap-2 font-medium">
                <MousePointer2 className="h-3.5 w-3.5 text-[#d49a45]" />
                <span>Sensibilidad del ratón</span>
              </span>
              <span className="font-[var(--font-mono)] tabular-nums text-[#f3eadb]">
                {settings.sensitivity.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.0}
              step={0.1}
              value={settings.sensitivity}
              onChange={(e) => onUpdateSetting('sensitivity', Number(e.target.value))}
              aria-label="Sensibilidad del ratón"
              className="w-full accent-[#b32231] cursor-pointer"
            />
          </div>

          {/* Brightness / Flashlight Exposure */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#d6c7b4]">
              <span className="flex items-center gap-2 font-medium">
                <Sun className="h-3.5 w-3.5 text-[#d49a45]" />
                <span>Brillo / Linterna</span>
              </span>
              <span className="font-[var(--font-mono)] tabular-nums text-[#f3eadb]">
                {Math.round(settings.exposureBoost * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.85}
              max={1.55}
              step={0.05}
              value={settings.exposureBoost}
              onChange={(e) => onUpdateSetting('exposureBoost', Number(e.target.value))}
              aria-label="Brillo y linterna"
              className="w-full accent-[#d49a45] cursor-pointer"
            />
          </div>

          {/* Touch Controls Toggle */}
          <div className="flex items-center justify-between border border-[#3d2922] bg-[#1a1110] px-4 py-3">
            <div className="flex items-center gap-2.5 text-xs text-[#e3d5c3]">
              <Smartphone className="h-4 w-4 text-[#d49a45]" />
              <div>
                <p className="font-medium">Controles táctiles</p>
                <p className="text-[11px] text-[#9e8c7a]">Muestra joystick y botones en pantalla</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleTouch(!touchEnabled)}
              className={`border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                touchEnabled
                  ? 'border-[#d49a45] bg-[#9f1927] text-[#fcf5ee]'
                  : 'border-[#543a2b] bg-[#140d0c] text-[#cbbba8] hover:border-[#8f6c40]'
              }`}
            >
              {touchEnabled ? 'Activos' : 'Ocultos'}
            </button>
          </div>
        </div>

        <div className="mt-7 flex items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center justify-center gap-1.5 border border-[#543a2b] bg-[#1a1110] px-4 py-2.5 text-xs font-medium text-[#cbbba8] hover:border-[#9b7644] hover:text-[#f5ead7] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restablecer</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-[#9f1927] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#faf3eb] hover:bg-[#be2131] cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
