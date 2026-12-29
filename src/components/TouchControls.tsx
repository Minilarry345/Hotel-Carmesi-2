import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Flashlight, Hand, Zap } from 'lucide-react';

interface TouchControlsProps {
  flashlightOn: boolean;
  crouching: boolean;
  hiding: boolean;
  hasPrompt: boolean;
  battery: number;
  onMove: (x: number, y: number) => void;
  onLook: (dx: number, dy: number) => void;
  onSprint: (active: boolean) => void;
  onInteract: () => void;
  onToggleFlashlight: () => void;
  onToggleCrouch: () => void;
}

const JOYSTICK_MAX_RADIUS = 40;
const JOYSTICK_DEADZONE = 0.12;

export function TouchControls({
  flashlightOn,
  crouching,
  hiding,
  hasPrompt,
  battery,
  onMove,
  onLook,
  onSprint,
  onInteract,
  onToggleFlashlight,
  onToggleCrouch,
}: TouchControlsProps) {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [joystickActive, setJoystickActive] = useState(false);
  const [sprintHeld, setSprintHeld] = useState(false);

  const stickRef = useRef<HTMLDivElement | null>(null);
  const movePointerIdRef = useRef<number | null>(null);
  const lookPointerIdRef = useRef<number | null>(null);
  const lookLastRef = useRef({ x: 0, y: 0 });
  const sprintPointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      onMove(0, 0);
      onSprint(false);
    };
  }, [onMove, onSprint]);

  const updateStickFromPoint = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_MAX_RADIUS) {
      const scale = JOYSTICK_MAX_RADIUS / dist;
      dx *= scale;
      dy *= scale;
    }

    setKnobOffset({ x: dx, y: dy });

    const normX = dx / JOYSTICK_MAX_RADIUS;
    const normY = -dy / JOYSTICK_MAX_RADIUS; // up on screen = forward (+1)
    const mag = Math.hypot(normX, normY);
    if (mag < JOYSTICK_DEADZONE) {
      onMove(0, 0);
    } else {
      const rescaled = Math.min(1, (mag - JOYSTICK_DEADZONE) / (1 - JOYSTICK_DEADZONE));
      onMove((normX / mag) * rescaled, (normY / mag) * rescaled);
    }
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerIdRef.current !== null) return;
    e.stopPropagation();
    movePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setJoystickActive(true);
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    movePointerIdRef.current = null;
    setJoystickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== null || hiding) return;
    lookPointerIdRef.current = e.pointerId;
    lookLastRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - lookLastRef.current.x;
    const dy = e.clientY - lookLastRef.current.y;
    lookLastRef.current = { x: e.clientX, y: e.clientY };
    onLook(dx, dy);
  };

  const handleLookEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== e.pointerId) return;
    lookPointerIdRef.current = null;
  };

  const handleSprintDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    sprintPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setSprintHeld(true);
    onSprint(true);
  };

  const handleSprintEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (sprintPointerIdRef.current !== null && sprintPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    sprintPointerIdRef.current = null;
    setSprintHeld(false);
    onSprint(false);
  };

  const actionHighlighted = hasPrompt || hiding;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Right-half touch drag area to look around smoothly */}
      {!hiding && (
        <div
          className="pointer-events-auto absolute inset-y-0 right-0 w-1/2 touch-none"
          aria-label="Zona táctil para mirar"
          onPointerDown={handleLookDown}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookEnd}
          onPointerCancel={handleLookEnd}
        />
      )}

      {/* Left-bottom virtual analog joystick */}
      <div
        ref={stickRef}
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickEnd}
        onPointerCancel={handleStickEnd}
        aria-label="Joystick táctil de movimiento"
        className={`pointer-events-auto absolute bottom-6 left-5 flex h-28 w-28 touch-none items-center justify-center rounded-full border bg-[#0c0708]/55 backdrop-blur-[2px] transition-opacity sm:h-32 sm:w-32 ${
          joystickActive ? 'border-[#d49a45]/80 opacity-100' : 'border-[#7c5d36]/55 opacity-75'
        }`}
      >
        {/* Subtle cardinal compass ticks */}
        <span className="pointer-events-none absolute top-2 h-1.5 w-1.5 rounded-full bg-[#cbbba8]/45" />
        <span className="pointer-events-none absolute bottom-2 h-1.5 w-1.5 rounded-full bg-[#cbbba8]/45" />
        <span className="pointer-events-none absolute left-2 h-1.5 w-1.5 rounded-full bg-[#cbbba8]/45" />
        <span className="pointer-events-none absolute right-2 h-1.5 w-1.5 rounded-full bg-[#cbbba8]/45" />

        {/* Analog thumbstick puck */}
        <div
          className={`pointer-events-none h-11 w-11 rounded-full border transition-colors sm:h-12 sm:w-12 ${
            joystickActive
              ? 'border-[#e8be74] bg-[#9f1927]/85'
              : 'border-[#9e7c50]/70 bg-[#1f1412]/85'
          }`}
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right-bottom ergonomic action buttons */}
      <div className="pointer-events-auto absolute bottom-6 right-5 flex flex-col items-end gap-3 touch-none">
        {/* Secondary utility row: Flashlight + Crouch */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onToggleFlashlight();
            }}
            aria-label={flashlightOn ? 'Apagar linterna' : 'Encender linterna'}
            className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border text-[9px] font-medium transition-colors sm:h-14 sm:w-14 ${
              flashlightOn && battery > 0
                ? 'border-[#e5b864] bg-[#4a3210]/80 text-[#f9e5ba]'
                : 'border-[#4a3428] bg-[#0c0708]/70 text-[#b4a18f]'
            }`}
          >
            <Flashlight className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="mt-0.5 leading-none">Luz</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onToggleCrouch();
            }}
            aria-label={crouching ? 'Levantarse' : 'Agacharse'}
            className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border text-[9px] font-medium transition-colors sm:h-14 sm:w-14 ${
              crouching
                ? 'border-[#d49a45] bg-[#362218]/85 text-[#f3dfb9]'
                : 'border-[#4a3428] bg-[#0c0708]/70 text-[#b4a18f]'
            }`}
          >
            <ChevronDown className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="mt-0.5 leading-none">{crouching ? 'Arriba' : 'Bajar'}</span>
          </button>
        </div>

        {/* Primary row: Sprint (hold) + Interact / Exit */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onPointerDown={handleSprintDown}
            onPointerUp={handleSprintEnd}
            onPointerCancel={handleSprintEnd}
            onPointerLeave={handleSprintEnd}
            aria-label="Correr"
            className={`flex h-14 w-14 flex-col items-center justify-center rounded-full border text-[10px] font-medium transition-colors sm:h-16 sm:w-16 ${
              sprintHeld && !crouching
                ? 'border-[#ff8a96] bg-[#9f1927]/90 text-[#fff4f5]'
                : 'border-[#6b3c3c] bg-[#160a0b]/75 text-[#d9c1c1]'
            }`}
          >
            <Zap className="h-5 w-5" />
            <span className="mt-0.5 leading-none">Correr</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            aria-label={hiding ? 'Salir del armario' : 'Interactuar'}
            className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border text-[10px] font-semibold transition-all sm:h-18 sm:w-18 ${
              actionHighlighted
                ? 'border-[#f0c774] bg-[#7c5319]/90 text-[#fff6df] shadow-[0_0_20px_rgba(240,199,116,0.35)] scale-105'
                : 'border-[#5c4331] bg-[#0c0708]/68 text-[#a89583] opacity-75'
            }`}
          >
            <Hand className="h-5 w-5 sm:h-6 sm:w-6" />
            <span className="mt-0.5 leading-none">{hiding ? 'Salir' : 'Usar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
