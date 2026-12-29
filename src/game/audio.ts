import {
  CHASE_STEP_DURATION,
  TITLE_STEP_DURATION,
  createNoiseBuffer,
  scheduleChaseStep,
  scheduleTitleStep,
} from './soundtrack';

export class HorrorAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private fearOsc: OscillatorNode | null = null;
  private fearGain: GainNode | null = null;
  private titleMusicGain: GainNode | null = null;
  private titlePadOsc1: OscillatorNode | null = null;
  private titlePadOsc2: OscillatorNode | null = null;
  private chaseMusicGain: GainNode | null = null;
  private chaseMusicFilter: BiquadFilterNode | null = null;
  private chaseSirenOsc: OscillatorNode | null = null;
  private chaseSirenGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.75;
  private musicSuppressed = false;
  private initialized = false;
  private heartbeatTimer = 0;
  private titleStepTimer = 0;
  private titleStepIndex = 0;
  private chaseStepTimer = 0;
  private chaseStepIndex = 0;

  unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Shared white-noise buffer
      this.noiseBuffer = createNoiseBuffer(this.ctx, 2);

      // Sub-bass ambient hotel drone
      const droneFilter = this.ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 120;
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.09;

      this.droneOsc1 = this.ctx.createOscillator();
      this.droneOsc1.type = 'sawtooth';
      this.droneOsc1.frequency.value = 36;
      this.droneOsc2 = this.ctx.createOscillator();
      this.droneOsc2.type = 'triangle';
      this.droneOsc2.frequency.value = 54.5;

      this.droneOsc1.connect(droneFilter);
      this.droneOsc2.connect(droneFilter);
      droneFilter.connect(this.droneGain);
      this.droneGain.connect(this.masterGain);
      this.droneOsc1.start();
      this.droneOsc2.start();

      // Dissonant crimson tension string layer
      const fearFilter = this.ctx.createBiquadFilter();
      fearFilter.type = 'bandpass';
      fearFilter.frequency.value = 620;
      fearFilter.Q.value = 4.0;
      this.fearGain = this.ctx.createGain();
      this.fearGain.gain.value = 0;

      this.fearOsc = this.ctx.createOscillator();
      this.fearOsc.type = 'sawtooth';
      this.fearOsc.frequency.value = 233; // eerie tritone vibe
      this.fearOsc.connect(fearFilter);
      fearFilter.connect(this.fearGain);
      this.fearGain.connect(this.masterGain);
      this.fearOsc.start();

      // Title music bus + soft warm D-minor organ/string pad
      this.titleMusicGain = this.ctx.createGain();
      this.titleMusicGain.gain.value = 0;
      this.titleMusicGain.connect(this.masterGain);

      const titlePadFilter = this.ctx.createBiquadFilter();
      titlePadFilter.type = 'lowpass';
      titlePadFilter.frequency.value = 280;
      const titlePadGain = this.ctx.createGain();
      titlePadGain.gain.value = 0.14;
      this.titlePadOsc1 = this.ctx.createOscillator();
      this.titlePadOsc1.type = 'sawtooth';
      this.titlePadOsc1.frequency.value = 92.5; // F#2
      this.titlePadOsc2 = this.ctx.createOscillator();
      this.titlePadOsc2.type = 'triangle';
      this.titlePadOsc2.frequency.value = 138.59; // C#3
      this.titlePadOsc1.connect(titlePadFilter);
      this.titlePadOsc2.connect(titlePadFilter);
      titlePadFilter.connect(titlePadGain);
      titlePadGain.connect(this.titleMusicGain);
      this.titlePadOsc1.start();
      this.titlePadOsc2.start();

      // Chase music bus + lowpass fade-out filter + rising dissonant tension siren
      this.chaseMusicGain = this.ctx.createGain();
      this.chaseMusicGain.gain.value = 0;
      this.chaseMusicFilter = this.ctx.createBiquadFilter();
      this.chaseMusicFilter.type = 'lowpass';
      this.chaseMusicFilter.frequency.value = 18000;
      this.chaseMusicFilter.Q.value = 0.7;
      this.chaseMusicGain.connect(this.chaseMusicFilter);
      this.chaseMusicFilter.connect(this.masterGain);

      const sirenFilter = this.ctx.createBiquadFilter();
      sirenFilter.type = 'bandpass';
      sirenFilter.frequency.value = 690;
      sirenFilter.Q.value = 3.6;
      this.chaseSirenGain = this.ctx.createGain();
      this.chaseSirenGain.gain.value = 0.06;
      this.chaseSirenOsc = this.ctx.createOscillator();
      this.chaseSirenOsc.type = 'sawtooth';
      this.chaseSirenOsc.frequency.value = 130.81; // C3
      this.chaseSirenOsc.connect(sirenFilter);
      sirenFilter.connect(this.chaseSirenGain);
      this.chaseSirenGain.connect(this.chaseMusicGain);
      this.chaseSirenOsc.start();

      this.initialized = true;
    } catch {
      // Ignore if audio context unavailable
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.08);
    }
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.06);
    }
  }

  setMusicSuppressed(suppressed: boolean): void {
    this.musicSuppressed = suppressed;
    if (suppressed && this.ctx) {
      const now = this.ctx.currentTime;
      this.titleMusicGain?.gain.setTargetAtTime(0, now, 0.12);
      this.chaseMusicGain?.gain.setTargetAtTime(0, now, 0.12);
    }
  }

  updateMusic(dt: number, mode: 'title' | 'chase' | 'none', intensity: number, chaseFade = 1): void {
    if (!this.ctx || !this.titleMusicGain || !this.chaseMusicGain) return;
    const now = this.ctx.currentTime;
    const activeMode = this.musicSuppressed ? 'none' : mode;
    const clampedIntensity = Math.max(0, Math.min(1, intensity));
    const clampedFade = Math.max(0, Math.min(1, chaseFade));

    const targetTitle = activeMode === 'title' ? 0.5 : 0;
    const targetChase = activeMode === 'chase' ? (0.42 + clampedIntensity * 0.2) * clampedFade : 0;
    const chaseTimeConst = activeMode === 'chase' && clampedFade < 0.99 ? 0.22 : 0.18;
    this.titleMusicGain.gain.setTargetAtTime(targetTitle, now, 0.35);
    this.chaseMusicGain.gain.setTargetAtTime(targetChase, now, chaseTimeConst);

    if (this.chaseMusicFilter) {
      // Smoothly muffle the chase orchestra as the bridge collapses and music dies away
      const targetCutoff = activeMode === 'chase' ? 380 + Math.pow(clampedFade, 0.8) * 17620 : 18000;
      this.chaseMusicFilter.frequency.setTargetAtTime(targetCutoff, now, 0.22);
    }

    if (this.chaseSirenOsc && this.chaseSirenGain) {
      this.chaseSirenOsc.frequency.setTargetAtTime(
        130.81 + Math.sin(now * 1.45) * 18 + clampedIntensity * 32 * clampedFade,
        now,
        0.15,
      );
      this.chaseSirenGain.gain.setTargetAtTime(
        (0.028 + clampedIntensity * 0.032) * clampedFade,
        now,
        0.2,
      );
    }

    if (this.muted || this.musicSuppressed || activeMode === 'none') return;

    if (activeMode === 'title') {
      this.chaseStepTimer = 0;
      this.titleStepTimer -= dt;
      if (this.titleStepTimer <= 0) {
        scheduleTitleStep(this.ctx, this.titleMusicGain, now + 0.015, this.titleStepIndex, this.noiseBuffer, {
          useBass: true,
          useCounterBell: Math.floor(this.titleStepIndex / 24) % 2 === 1,
          useHighOctave: Math.floor(this.titleStepIndex / 24) % 4 === 3,
          dynamics: 1.0,
        });
        this.titleStepIndex = (this.titleStepIndex + 1) % 192;
        this.titleStepTimer = TITLE_STEP_DURATION;
      }
    } else if (activeMode === 'chase') {
      this.titleStepTimer = 0;
      this.chaseStepTimer -= dt;
      if (this.chaseStepTimer <= 0 && clampedFade > 0.04) {
        scheduleChaseStep(
          this.ctx,
          this.chaseMusicGain,
          this.noiseBuffer,
          now + 0.01,
          this.chaseStepIndex,
          Math.max(0.45, clampedIntensity),
          {
            useHighOctave: Math.floor(this.chaseStepIndex / 64) % 2 === 1 && clampedFade > 0.65,
            useFullPercussion: clampedFade > 0.45,
            useStabs: clampedFade > 0.55,
            dynamics: clampedFade,
          },
        );
        this.chaseStepIndex = (this.chaseStepIndex + 1) % 256;
        this.chaseStepTimer = CHASE_STEP_DURATION;
      }
    }
  }

  updateAmbience(dt: number, fearLevel: number, isPlaying: boolean): void {
    if (!this.ctx || !this.fearGain || !this.droneGain || !this.fearOsc) return;
    const now = this.ctx.currentTime;
    const targetDrone = isPlaying ? 0.08 + fearLevel * 0.14 : 0.04;
    const targetFear = isPlaying ? Math.max(0, fearLevel - 0.15) * 0.11 : 0;
    this.droneGain.gain.setTargetAtTime(targetDrone, now, 0.25);
    this.fearGain.gain.setTargetAtTime(targetFear, now, 0.2);
    this.fearOsc.frequency.setTargetAtTime(220 + Math.sin(now * 2.1) * 14 + fearLevel * 90, now, 0.2);

    if (isPlaying && fearLevel > 0.22 && !this.muted) {
      const interval = Math.max(0.32, 1.05 - fearLevel * 0.72);
      this.heartbeatTimer += dt;
      if (this.heartbeatTimer >= interval) {
        this.heartbeatTimer = 0;
        this.playHeartbeat(fearLevel);
      }
    }
  }

  private playHeartbeat(intensity: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const pulse = (offset: number, amp: number, freq: number) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.14);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(amp * intensity, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    };
    pulse(0, 0.42, 62);
    pulse(0.16, 0.26, 52);
  }

  playFootstep(surface: 'marble' | 'wood' | 'stone' | 'carpet', sprinting: boolean, crouching: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq =
      surface === 'marble' ? 1100 : surface === 'stone' ? 680 : surface === 'carpet' ? 260 : 480;
    filter.frequency.value = baseFreq + (Math.random() - 0.5) * 140;
    filter.Q.value = surface === 'marble' ? 2.6 : 1.3;

    const gain = this.ctx.createGain();
    const vol = (sprinting ? 0.16 : crouching ? 0.04 : 0.09) * (surface === 'carpet' ? 0.55 : 1);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.2, 0.14);
  }

  playClick(pitch = 780): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.045);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playDoorCreak(heavyStone = false): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    if (heavyStone) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      filter.frequency.linearRampToValueAtTime(110, now + 1.2);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, 0, 1.4);
    } else {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.linearRampToValueAtTime(92, now + 0.45);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 7;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.55);
    }
  }

  playKeyChime(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.14, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.75);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.8);
    });
  }

  playNoteSting(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(138.6, now + 0.9);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.05);
  }

  playErrorClank(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.25);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  playSteamHiss(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, 0, 1.2);
  }

  playWakeScreech(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [311, 466, 659].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.78, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + 0.32);
      osc.frequency.exponentialRampToValueAtTime(f * 0.62, now + 1.15);
      filter.type = 'bandpass';
      filter.frequency.value = f * 1.8;
      filter.Q.value = 3.5;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11 - idx * 0.02, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.25);
    });
  }

  playJumpscare(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Massive sub-bass chest punch drop
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(128, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.65);
    subGain.gain.setValueAtTime(0.65, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 1.2);

    // 2. Detuned shrieking sawtooth cluster with tremolo distortion feel
    [165, 233, 392, 622, 932, 1340].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f * 1.15, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(f * 0.56, now + 1.45);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx < 3 ? 0.16 : 0.11, now + 0.025);
      gain.gain.setValueAtTime(idx < 3 ? 0.13 : 0.08, now + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.52);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.58);
    });

    // 3. Resonant metallic blade/claw scrape sweep
    const scrape = this.ctx.createBufferSource();
    scrape.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 6.5;
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.95);
    const scrapeGain = this.ctx.createGain();
    scrapeGain.gain.setValueAtTime(0.38, now);
    scrapeGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    scrape.connect(bp);
    bp.connect(scrapeGain);
    scrapeGain.connect(this.masterGain);
    scrape.start(now, 0, 1.3);

    // 4. Raw roaring breath/noise slam
    const roar = this.ctx.createBufferSource();
    roar.buffer = this.noiseBuffer;
    const roarFilter = this.ctx.createBiquadFilter();
    roarFilter.type = 'lowpass';
    roarFilter.frequency.setValueAtTime(3400, now);
    roarFilter.frequency.exponentialRampToValueAtTime(520, now + 1.35);
    const roarGain = this.ctx.createGain();
    roarGain.gain.setValueAtTime(0.54, now);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    roar.connect(roarFilter);
    roarFilter.connect(roarGain);
    roarGain.connect(this.masterGain);
    roar.start(now, 0.25, 1.5);
  }

  playBridgeCollapse(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Deep iron chain snap + cliff boom
    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(110, now);
    boom.frequency.exponentialRampToValueAtTime(24, now + 1.8);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 180;
    boomGain.gain.setValueAtTime(0.45, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
    boom.connect(lp);
    lp.connect(boomGain);
    boomGain.connect(this.masterGain);
    boom.start(now);
    boom.stop(now + 2.3);

    // 2. Cascading snapping wood planks
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.22;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(620 + i * 110, t);
      bp.frequency.exponentialRampToValueAtTime(180, t + 0.35);
      bp.Q.value = 2.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.28 - i * 0.025, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(t, Math.random() * 0.8, 0.46);
    }

    // 3. Long crumbling chasm roar
    const roar = this.ctx.createBufferSource();
    roar.buffer = this.noiseBuffer;
    const rlp = this.ctx.createBiquadFilter();
    rlp.type = 'lowpass';
    rlp.frequency.setValueAtTime(1400, now);
    rlp.frequency.exponentialRampToValueAtTime(220, now + 2.8);
    const rg = this.ctx.createGain();
    rg.gain.setValueAtTime(0.32, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 3.0);
    roar.connect(rlp);
    rlp.connect(rg);
    rg.connect(this.masterGain);
    roar.start(now, 0.1, 3.1);
  }

  playSuffocationGasp(intensity = 0.6): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(980, now + 0.18);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.48);
    filter.Q.value = 3.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24 * intensity, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.6, 0.55);
  }

  dispose(): void {
    try {
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
      this.fearOsc?.stop();
      this.titlePadOsc1?.stop();
      this.titlePadOsc2?.stop();
      this.chaseSirenOsc?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.initialized = false;
  }
}
