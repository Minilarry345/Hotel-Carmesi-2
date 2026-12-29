export type SoundtrackId = 'title' | 'chase';

export interface SoundtrackMeta {
  id: SoundtrackId;
  title: string;
  subtitle: string;
  filename: string;
  durationSec: number;
  bpmLabel: string;
}

export const TITLE_STEP_DURATION = 0.365; // ~82 BPM nocturnal 4/4 eighth/quarter pulse
export const CHASE_STEP_DURATION = 60 / 136 / 2; // 136 BPM eighth notes (~0.2206s)

// 32-step (4-bar) nocturnal celesta & distant piano lullaby in F# minor:
// F#m -> Dmaj7 -> Bm9 -> C#7(b9) (completely new melody, key, meter & timbre for Hotel Carmesí 2)
export const TITLE_MELODY: readonly number[] = [
  // Bar 1: F#m drifting moonlit motif
  739.99, 0, 880.0, 1108.73, 0, 987.77, 880.0, 739.99,
  // Bar 2: Dmaj7 mournful echo over the pines
  659.25, 0, 739.99, 987.77, 0, 880.0, 739.99, 0,
  // Bar 3: Bm9 lonely corridor descent
  587.33, 0, 739.99, 880.0, 987.77, 0, 830.61, 739.99,
  // Bar 4: C#7(b9) suspended ghostly turn back to F#m
  659.25, 0, 554.37, 0, 587.33, 554.37, 493.88, 0,
];

// Deep bowed cello / cold harp arpeggio bed aligned with TITLE_MELODY
export const TITLE_BASS: readonly number[] = [
  // Bar 1: F#m
  92.5, 138.59, 185.0, 220.0, 92.5, 138.59, 185.0, 220.0,
  // Bar 2: D
  73.42, 110.0, 146.83, 185.0, 73.42, 110.0, 146.83, 185.0,
  // Bar 3: Bm
  123.47, 146.83, 185.0, 220.0, 123.47, 146.83, 185.0, 220.0,
  // Bar 4: C#7
  69.3, 103.83, 138.59, 164.81, 69.3, 103.83, 138.59, 164.81,
];

// 64-step (4-bar) dark industrial-thriller chase score in C Phrygian:
// Cm -> Db -> Fm -> G7(b9) — echoes the blind eyeless listener stalking by sound
export const CHASE_BASS: readonly number[] = [
  // Bar 1: C minor pulsing sonar bass
  65.41, 0, 65.41, 65.41, 77.78, 65.41, 0, 65.41,
  65.41, 69.3, 65.41, 0, 98.0, 65.41, 77.78, 69.3,
  // Bar 2: Db Phrygian dread tension
  69.3, 0, 69.3, 69.3, 87.31, 69.3, 0, 69.3,
  69.3, 77.78, 69.3, 0, 103.83, 87.31, 77.78, 69.3,
  // Bar 3: F minor stalker surge
  87.31, 0, 87.31, 87.31, 103.83, 87.31, 0, 87.31,
  82.41, 0, 82.41, 98.0, 116.54, 98.0, 87.31, 82.41,
  // Bar 4: G7(b9) frantic turnaround
  98.0, 98.0, 103.83, 98.0, 123.47, 98.0, 0, 103.83,
  98.0, 103.83, 116.54, 123.47, 130.81, 103.83, 98.0, 77.78,
];

// Sharp glassy pizzicato ostinato evoking footsteps & echolocation
export const CHASE_ARPEGGIO: readonly number[] = [
  // Bar 1: Cm
  261.63, 311.13, 392.0, 523.25, 311.13, 261.63, 277.18, 261.63,
  261.63, 311.13, 392.0, 523.25, 415.3, 392.0, 311.13, 261.63,
  // Bar 2: Db
  277.18, 349.23, 415.3, 554.37, 349.23, 277.18, 261.63, 277.18,
  277.18, 349.23, 415.3, 554.37, 523.25, 415.3, 349.23, 277.18,
  // Bar 3: Fm -> Edim
  349.23, 415.3, 523.25, 698.46, 523.25, 415.3, 349.23, 415.3,
  329.63, 392.0, 466.16, 659.25, 466.16, 392.0, 329.63, 349.23,
  // Bar 4: G7(b9)
  392.0, 493.88, 587.33, 415.3, 493.88, 392.0, 311.13, 392.0,
  415.3, 493.88, 587.33, 622.25, 698.46, 622.25, 493.88, 415.3,
];

// Piercing bowed-glass / dark synth thriller motif (C Phrygian)
export const CHASE_MELODY: readonly number[] = [
  // Bar 1
  523.25, 0, 0, 554.37, 523.25, 0, 466.16, 0,
  392.0, 0, 415.3, 523.25, 0, 311.13, 277.18, 0,
  // Bar 2
  554.37, 0, 0, 622.25, 554.37, 0, 523.25, 0,
  415.3, 0, 523.25, 554.37, 0, 415.3, 392.0, 0,
  // Bar 3
  698.46, 0, 622.25, 554.37, 523.25, 0, 415.3, 0,
  659.25, 0, 587.33, 523.25, 466.16, 0, 392.0, 0,
  // Bar 4
  783.99, 0, 0, 830.61, 783.99, 0, 622.25, 587.33,
  554.37, 523.25, 0, 493.88, 523.25, 415.3, 392.0, 0,
];

const CHASE_CHORDS: readonly (readonly number[])[] = [
  [130.81, 155.56, 196.0], // Cm
  [138.59, 174.61, 207.65], // Db
  [174.61, 207.65, 261.63], // Fm
  [98.0, 123.47, 146.83, 207.65], // G7(b9)
];

export const CHASE_KICK_STEPS = new Set([0, 3, 6, 8, 11, 14]);
export const CHASE_STAB_STEPS = new Set([0, 10]);
export const CHASE_SNARE_FILL_STEPS = new Set([14, 15, 30, 31, 46, 47, 59, 61, 62, 63]);

const TITLE_EXPORT_PHRASES = 7; // 7 * 32 * 0.365 = 81.76s (+ tail ≈ 01:24)
const CHASE_EXPORT_CYCLES = 6; // 6 * 64 * 0.2206 = 84.70s (+ tail ≈ 01:27)

export const SOUNDTRACK_META: Record<SoundtrackId, SoundtrackMeta> = {
  title: {
    id: 'title',
    title: 'Nocturno del Bosque (1932)',
    subtitle: 'Música de inicio · Celesta fría, violonchelo sombrío y eco entre pinos',
    filename: 'hotel-carmesi-2-nocturno.wav',
    durationSec: TITLE_MELODY.length * TITLE_STEP_DURATION * TITLE_EXPORT_PHRASES,
    bpmLabel: '4/4 · 82 BPM Nocturno',
  },
  chase: {
    id: 'chase',
    title: 'Acecho a Ciegas',
    subtitle: 'Persecución del Segundo Piso · Sonar metálico, cuerda tensa y tambores',
    filename: 'hotel-carmesi-2-acecho.wav',
    durationSec: CHASE_BASS.length * CHASE_STEP_DURATION * CHASE_EXPORT_CYCLES,
    bpmLabel: '136 BPM · Thriller',
  },
};

export interface TitleStepOptions {
  useBass?: boolean;
  useHighOctave?: boolean;
  useCounterBell?: boolean;
  dynamics?: number;
}

export interface ChaseStepOptions {
  useOrgan?: boolean;
  useBell?: boolean;
  useMelody?: boolean;
  useHighOctave?: boolean;
  useArp?: boolean;
  useBass?: boolean;
  usePercussion?: boolean;
  useFullPercussion?: boolean;
  useStabs?: boolean;
  dynamics?: number;
}

export function createNoiseBuffer(ctx: BaseAudioContext, seconds = 2): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/** Schedules one step of "Nocturno del Bosque (1932)" in F# minor at `time`. */
export function scheduleTitleStep(
  ctx: BaseAudioContext,
  destination: AudioNode,
  time: number,
  stepIndex: number,
  noiseBuffer?: AudioBuffer | null,
  options: TitleStepOptions = {},
): void {
  const {
    useBass = true,
    useHighOctave = false,
    useCounterBell = false,
    dynamics = 1.0,
  } = options;

  const idx = stepIndex % TITLE_MELODY.length;
  const note = TITLE_MELODY[idx];
  const bass = TITLE_BASS[idx];
  const isBarDownbeat = idx % 8 === 0;
  const isHalfBeat = idx % 4 === 0;

  // 1. Cold crystalline celesta / wet-glass piano lead
  if (note > 0) {
    const detune = Math.cos(stepIndex * 0.9) * 5;

    const glass = ctx.createOscillator();
    const glassLp = ctx.createBiquadFilter();
    const glassGain = ctx.createGain();
    glass.type = 'triangle';
    glass.frequency.setValueAtTime(note, time);
    glass.detune.setValueAtTime(detune, time);
    glassLp.type = 'lowpass';
    glassLp.frequency.setValueAtTime(isBarDownbeat ? 2600 : 1900, time);
    glassLp.frequency.exponentialRampToValueAtTime(580, time + 1.1);
    glassGain.gain.setValueAtTime(0.0008, time);
    glassGain.gain.linearRampToValueAtTime((isBarDownbeat ? 0.145 : 0.105) * dynamics, time + 0.022);
    glassGain.gain.exponentialRampToValueAtTime(0.0008, time + 1.55);
    glass.connect(glassLp);
    glassLp.connect(glassGain);
    glassGain.connect(destination);
    glass.start(time);
    glass.stop(time + 1.6);

    // Pure harmonic shimmer bell layer
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(note * 1.5, time); // eerie fifth shimmer
    chime.detune.setValueAtTime(-detune, time);
    chimeGain.gain.setValueAtTime(0.0005, time);
    chimeGain.gain.linearRampToValueAtTime(0.02 * dynamics, time + 0.03);
    chimeGain.gain.exponentialRampToValueAtTime(0.0005, time + 0.85);
    chime.connect(chimeGain);
    chimeGain.connect(destination);
    chime.start(time);
    chime.stop(time + 0.88);

    // Optional upper moonlight harmonic in later phrases
    if (useHighOctave && isHalfBeat) {
      const high = ctx.createOscillator();
      const highGain = ctx.createGain();
      high.type = 'sine';
      high.frequency.setValueAtTime(note * 2, time);
      high.detune.setValueAtTime(detune + 4, time);
      highGain.gain.setValueAtTime(0.0005, time);
      highGain.gain.linearRampToValueAtTime(0.034 * dynamics, time + 0.04);
      highGain.gain.exponentialRampToValueAtTime(0.0005, time + 1.35);
      high.connect(highGain);
      highGain.connect(destination);
      high.start(time);
      high.stop(time + 1.4);
    }

    // Forest fog echo repeat
    const echoTime = time + TITLE_STEP_DURATION * 1.5;
    const echo = ctx.createOscillator();
    const echoGain = ctx.createGain();
    echo.type = 'sine';
    echo.frequency.setValueAtTime(note, echoTime);
    echo.detune.setValueAtTime(detune - 7, echoTime);
    echoGain.gain.setValueAtTime(0.0005, echoTime);
    echoGain.gain.linearRampToValueAtTime(0.03 * dynamics, echoTime + 0.04);
    echoGain.gain.exponentialRampToValueAtTime(0.0005, echoTime + 0.9);
    echo.connect(echoGain);
    echoGain.connect(destination);
    echo.start(echoTime);
    echo.stop(echoTime + 0.95);
  }

  // 2. Deep tubular forest bell on bar downbeats
  if (useCounterBell && isBarDownbeat && bass > 0) {
    const bell = ctx.createOscillator();
    const bellGain = ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(bass * 2, time);
    bellGain.gain.setValueAtTime(0.0006, time);
    bellGain.gain.linearRampToValueAtTime(0.08 * dynamics, time + 0.04);
    bellGain.gain.exponentialRampToValueAtTime(0.0006, time + 2.4);
    bell.connect(bellGain);
    bellGain.connect(destination);
    bell.start(time);
    bell.stop(time + 2.5);
  }

  // 3. Soft bowed low cello / warm sub-piano pulse
  if (useBass && bass > 0) {
    const cello = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const celloGain = ctx.createGain();
    cello.type = 'sawtooth';
    cello.frequency.setValueAtTime(bass, time);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isBarDownbeat ? 420 : 300, time);
    lp.frequency.exponentialRampToValueAtTime(140, time + 0.85);
    celloGain.gain.setValueAtTime(0.0008, time);
    celloGain.gain.linearRampToValueAtTime((isBarDownbeat ? 0.13 : 0.07) * dynamics, time + 0.09);
    celloGain.gain.exponentialRampToValueAtTime(0.0008, time + 0.95);
    cello.connect(lp);
    lp.connect(celloGain);
    celloGain.connect(destination);
    cello.start(time);
    cello.stop(time + 1.0);
  }

  // 4. Cold night wind gust through the pine canopy on phrase bars
  if (noiseBuffer && isBarDownbeat) {
    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680, time);
    bp.frequency.linearRampToValueAtTime(1120, time + 1.4);
    bp.frequency.linearRampToValueAtTime(520, time + 2.6);
    bp.Q.value = 2.8;
    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.0005, time);
    windGain.gain.linearRampToValueAtTime(0.022 * dynamics, time + 0.9);
    windGain.gain.exponentialRampToValueAtTime(0.0005, time + 2.65);
    wind.connect(bp);
    bp.connect(windGain);
    windGain.connect(destination);
    wind.start(time, (stepIndex * 0.23) % 0.8, 1.95);
  }
}

/** Schedules one eighth-note step of "Acecho a Ciegas" in C Phrygian at `time`. */
export function scheduleChaseStep(
  ctx: BaseAudioContext,
  destination: AudioNode,
  noiseBuffer: AudioBuffer | null,
  time: number,
  stepIndex: number,
  intensity = 0.85,
  options: ChaseStepOptions = {},
): void {
  const {
    useOrgan = true,
    useBell = true,
    useMelody = true,
    useHighOctave = false,
    useArp = true,
    useBass = true,
    usePercussion = true,
    useFullPercussion = true,
    useStabs = true,
    dynamics = 1.0,
  } = options;

  const idx = stepIndex % CHASE_BASS.length;
  const barStep = idx % 16;
  const bar = Math.floor(idx / 16);
  const isBarStart = barStep === 0;
  const clampedIntensity = Math.max(0.25, Math.min(1, intensity));

  // 1. Dark bowed brass/sub-choir swell per bar (Cm -> Db -> Fm -> G7(b9))
  if (useOrgan && isBarStart) {
    const chord = CHASE_CHORDS[bar];
    const barDur = CHASE_STEP_DURATION * 16;
    chord.forEach((freq, i) => {
      const pad = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const padGain = ctx.createGain();
      pad.type = i === 0 ? 'sawtooth' : 'square';
      pad.frequency.setValueAtTime(freq, time);
      pad.detune.setValueAtTime(i % 2 === 0 ? -6 : 6, time);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(bar === 3 ? 520 : 340, time);
      lp.frequency.linearRampToValueAtTime(bar === 3 ? 780 : 480, time + barDur * 0.8);
      padGain.gain.setValueAtTime(0.0008, time);
      padGain.gain.linearRampToValueAtTime(
        (i === 0 ? 0.045 : 0.024) * (0.75 + clampedIntensity * 0.25) * dynamics,
        time + 0.12,
      );
      padGain.gain.exponentialRampToValueAtTime(0.0008, time + barDur + 0.2);
      pad.connect(lp);
      lp.connect(padGain);
      padGain.connect(destination);
      pad.start(time);
      pad.stop(time + barDur + 0.24);
    });
  }

  // 2. Metallic echolocation sonar ping on phrase downbeats
  if (useBell && (idx === 0 || idx === 32)) {
    const pingFreq = idx === 0 ? 523.25 : 554.37; // C5 / Db5
    const ping = ctx.createOscillator();
    const g = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(pingFreq, time);
    g.gain.setValueAtTime(0.0008, time);
    g.gain.linearRampToValueAtTime(0.11 * (0.7 + clampedIntensity * 0.3) * dynamics, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, time + 1.85);
    ping.connect(g);
    g.connect(destination);
    ping.start(time);
    ping.stop(time + 1.9);
  }

  // 3. Piercing bowed-glass thriller lead melody
  const melodyFreq = CHASE_MELODY[idx];
  if (useMelody && melodyFreq > 0) {
    const detune = Math.sin(idx * 1.4) * 9;
    const lead = ctx.createOscillator();
    const leadFilter = ctx.createBiquadFilter();
    const leadGain = ctx.createGain();
    lead.type = 'sawtooth';
    lead.frequency.setValueAtTime(melodyFreq, time);
    lead.detune.setValueAtTime(detune, time);
    leadFilter.type = 'bandpass';
    leadFilter.frequency.setValueAtTime(melodyFreq * 1.6, time);
    leadFilter.Q.value = 3.2;
    leadGain.gain.setValueAtTime(0.0008, time);
    leadGain.gain.linearRampToValueAtTime((0.08 + clampedIntensity * 0.038) * dynamics, time + 0.02);
    leadGain.gain.exponentialRampToValueAtTime(0.0008, time + 0.42);
    lead.connect(leadFilter);
    leadFilter.connect(leadGain);
    leadGain.connect(destination);
    lead.start(time);
    lead.stop(time + 0.46);

    if (useHighOctave && barStep % 2 === 0) {
      const oct = ctx.createOscillator();
      const octGain = ctx.createGain();
      oct.type = 'sine';
      oct.frequency.setValueAtTime(melodyFreq * 2, time);
      octGain.gain.setValueAtTime(0.0005, time);
      octGain.gain.linearRampToValueAtTime(0.032 * dynamics, time + 0.015);
      octGain.gain.exponentialRampToValueAtTime(0.0005, time + 0.3);
      oct.connect(octGain);
      octGain.connect(destination);
      oct.start(time);
      oct.stop(time + 0.34);
    }
  }

  // 4. Tight glassy staccato ostinato
  const arpFreq = CHASE_ARPEGGIO[idx];
  if (useArp && arpFreq > 0) {
    const arp = ctx.createOscillator();
    const arpFilter = ctx.createBiquadFilter();
    const arpGain = ctx.createGain();
    arp.type = 'triangle';
    arp.frequency.setValueAtTime(arpFreq, time);
    arpFilter.type = 'highpass';
    arpFilter.frequency.setValueAtTime(360, time);
    const accent = barStep % 4 === 0 ? 1.2 : 0.85;
    arpGain.gain.setValueAtTime(0.0008, time);
    arpGain.gain.linearRampToValueAtTime(0.042 * accent * dynamics, time + 0.006);
    arpGain.gain.exponentialRampToValueAtTime(0.0008, time + 0.14);
    arp.connect(arpFilter);
    arpFilter.connect(arpGain);
    arpGain.connect(destination);
    arp.start(time);
    arp.stop(time + 0.155);
  }

  // 5. Heavy deep floor-tom / heartbeat sub kick
  const shouldKick =
    usePercussion &&
    (useFullPercussion
      ? CHASE_KICK_STEPS.has(barStep) || (bar === 3 && barStep === 15)
      : barStep === 0 || barStep === 6);
  if (shouldKick) {
    const strong = barStep === 0 || barStep === 8;
    const kick = ctx.createOscillator();
    const kickGain = ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(strong ? 122 : 98, time);
    kick.frequency.exponentialRampToValueAtTime(31, time + 0.18);
    kickGain.gain.setValueAtTime(0.001, time);
    kickGain.gain.linearRampToValueAtTime((strong ? 0.5 : 0.3) * dynamics, time + 0.008);
    kickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.21);
    kick.connect(kickGain);
    kickGain.connect(destination);
    kick.start(time);
    kick.stop(time + 0.22);
  }

  // 6. Gritty industrial sub-pulse bassline
  const bassFreq = CHASE_BASS[idx];
  if (useBass && bassFreq > 0) {
    const bass = ctx.createOscillator();
    const bassFilter = ctx.createBiquadFilter();
    const bassGain = ctx.createGain();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(bassFreq, time);
    bassFilter.type = 'lowpass';
    bassFilter.frequency.setValueAtTime((barStep % 4 === 0 ? 740 : 420) + clampedIntensity * 260, time);
    bassFilter.frequency.exponentialRampToValueAtTime(125, time + 0.19);
    bassFilter.Q.value = 4.2;
    bassGain.gain.setValueAtTime(0.001, time);
    bassGain.gain.linearRampToValueAtTime((barStep % 4 === 0 ? 0.22 : 0.14) * dynamics, time + 0.01);
    bassGain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    bass.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(destination);
    bass.start(time);
    bass.stop(time + 0.21);
  }

  // 7. Crisp echoing rimshots / metallic clicks
  if (usePercussion && noiseBuffer) {
    const isTick = barStep % 2 === 1;
    const isRim = useFullPercussion && (barStep === 4 || barStep === 12);
    const isFill = useFullPercussion && CHASE_SNARE_FILL_STEPS.has(idx);
    if (isTick || isRim || isFill) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isFill ? 2600 : isRim ? 1650 : 3800, time);
      bp.Q.value = isRim ? 4.5 : 2.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime((isFill ? 0.15 : isRim ? 0.17 : 0.055) * dynamics, time + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, time + (isRim || isFill ? 0.095 : 0.038));
      src.connect(bp);
      bp.connect(g);
      g.connect(destination);
      src.start(time, (stepIndex * 0.19) % 1.0, 0.11);
    }
  }

  // 8. Sharp dissonant brass/string stabs on stalker turns
  if (useStabs && CHASE_STAB_STEPS.has(barStep) && (bar === 1 || bar === 3)) {
    const base = bar === 3 ? 392.0 : 277.18;
    [base, base * 1.4142].forEach((freq, i) => {
      const stab = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const stabGain = ctx.createGain();
      stab.type = 'sawtooth';
      stab.frequency.setValueAtTime(freq, time);
      stab.detune.setValueAtTime(i === 0 ? -8 : 8, time);
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq * 1.9, time);
      bp.Q.value = 3.0;
      stabGain.gain.setValueAtTime(0.001, time);
      stabGain.gain.linearRampToValueAtTime(0.055 * (i === 0 ? 1 : 0.8) * dynamics, time + 0.02);
      stabGain.gain.exponentialRampToValueAtTime(0.001, time + 0.55);
      stab.connect(bp);
      bp.connect(stabGain);
      stabGain.connect(destination);
      stab.start(time);
      stab.stop(time + 0.58);
    });
  }
}

function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const dataLength = buffer.length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, 'data');
  view.setUint32(40, dataLength, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

/** Renders either "Nocturno del Bosque (1932)" or "Acecho a Ciegas" to a 16-bit PCM WAV Blob. */
export async function renderTrackToWavBlob(track: SoundtrackId): Promise<Blob> {
  const sampleRate = 44100;
  const meta = SOUNDTRACK_META[track];
  const tailSec = 2.4;
  const totalSec = meta.durationSec + tailSec;
  const offline = new OfflineAudioContext(2, Math.ceil(totalSec * sampleRate), sampleRate);

  const master = offline.createGain();
  master.gain.setValueAtTime(0.001, 0);
  master.gain.linearRampToValueAtTime(0.84, 0.45);
  master.gain.setValueAtTime(0.84, meta.durationSec - 1.6);
  master.gain.linearRampToValueAtTime(0.001, totalSec - 0.05);
  master.connect(offline.destination);

  const noiseBuffer = createNoiseBuffer(offline, 2);

  if (track === 'title') {
    // Warm nocturnal F# minor string/pad bed
    const padFilter = offline.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(190, 0);
    padFilter.frequency.linearRampToValueAtTime(320, meta.durationSec * 0.55);
    padFilter.frequency.linearRampToValueAtTime(160, totalSec);
    const padGain = offline.createGain();
    padGain.gain.value = 0.13;
    const pad1 = offline.createOscillator();
    pad1.type = 'sawtooth';
    pad1.frequency.value = 92.5; // F#2
    const pad2 = offline.createOscillator();
    pad2.type = 'triangle';
    pad2.frequency.value = 138.59; // C#3
    pad1.connect(padFilter);
    pad2.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(master);
    pad1.start(0);
    pad2.start(0);
    pad1.stop(totalSec);
    pad2.stop(totalSec);

    const phraseLen = TITLE_MELODY.length;
    const totalSteps = phraseLen * TITLE_EXPORT_PHRASES;
    for (let s = 0; s < totalSteps; s++) {
      const phrase = Math.floor(s / phraseLen);
      const options: TitleStepOptions =
        phrase === 0
          ? { useBass: false, useHighOctave: false, useCounterBell: false, dynamics: 0.78 }
          : phrase === 1 || phrase === 2
            ? { useBass: true, useHighOctave: false, useCounterBell: false, dynamics: 0.94 }
            : phrase === 3 || phrase === 4
              ? { useBass: true, useHighOctave: false, useCounterBell: true, dynamics: 1.0 }
              : phrase === 5
                ? { useBass: true, useHighOctave: true, useCounterBell: true, dynamics: 1.06 }
                : { useBass: true, useHighOctave: false, useCounterBell: true, dynamics: 0.65 };
      scheduleTitleStep(offline, master, s * TITLE_STEP_DURATION, s, noiseBuffer, options);
    }
  } else {
    // Low tense C-Phrygian echolocation hum layer
    const humFilter = offline.createBiquadFilter();
    humFilter.type = 'bandpass';
    humFilter.frequency.value = 540;
    humFilter.Q.value = 4.2;
    const humGain = offline.createGain();
    humGain.gain.value = 0.04;
    const hum = offline.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.setValueAtTime(130.81, 0);
    for (let t = 0; t < totalSec; t += 0.5) {
      hum.frequency.linearRampToValueAtTime(130.81 + Math.sin(t * 1.3) * 18 + (t / totalSec) * 28, t + 0.5);
    }
    hum.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(master);
    hum.start(0);
    hum.stop(totalSec);

    const cycleLen = CHASE_BASS.length;
    const totalSteps = cycleLen * CHASE_EXPORT_CYCLES;
    for (let s = 0; s < totalSteps; s++) {
      const cycle = Math.floor(s / cycleLen);
      let intensity = 0.82;
      let options: ChaseStepOptions;

      if (cycle === 0) {
        intensity = 0.55;
        options = {
          useOrgan: true,
          useBell: true,
          useMelody: false,
          useArp: true,
          useBass: false,
          usePercussion: true,
          useFullPercussion: false,
          useStabs: false,
          dynamics: 0.8,
        };
      } else if (cycle === 1 || cycle === 2) {
        intensity = cycle === 1 ? 0.82 : 0.92;
        options = {
          useOrgan: true,
          useBell: true,
          useMelody: true,
          useHighOctave: false,
          useArp: true,
          useBass: true,
          usePercussion: true,
          useFullPercussion: true,
          useStabs: true,
          dynamics: 0.98,
        };
      } else if (cycle === 3 || cycle === 4) {
        intensity = 1.0;
        options = {
          useOrgan: true,
          useBell: true,
          useMelody: true,
          useHighOctave: true,
          useArp: true,
          useBass: true,
          usePercussion: true,
          useFullPercussion: true,
          useStabs: true,
          dynamics: 1.05,
        };
      } else {
        const fade = Math.max(0.26, 1 - ((s % cycleLen) / cycleLen) * 0.74);
        intensity = 0.65 * fade;
        options = {
          useOrgan: true,
          useBell: true,
          useMelody: true,
          useHighOctave: false,
          useArp: true,
          useBass: true,
          usePercussion: s % cycleLen < 44,
          useFullPercussion: s % cycleLen < 28,
          useStabs: false,
          dynamics: fade,
        };
      }

      scheduleChaseStep(offline, master, noiseBuffer, s * CHASE_STEP_DURATION, s, intensity, options);
    }
  }

  const rendered = await offline.startRendering();
  return encodeAudioBufferToWav(rendered);
}
