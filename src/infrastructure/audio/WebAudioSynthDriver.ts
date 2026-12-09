import type { AudioResourceSource, IAudioOutputDriver } from '../../application/ports';

type SynthWaveType = 'sine' | 'triangle' | 'square' | 'sawtooth';

export interface SynthToneStep {
  readonly frequencyHz: number;
  readonly endFrequencyHz?: number;
  readonly durationSec: number;
  readonly delaySec?: number;
  readonly gain: number;
  readonly wave?: SynthWaveType;
}

export interface SynthCueDefinition {
  readonly steps: readonly SynthToneStep[];
}

export interface SynthMusicLoopDefinition {
  readonly stepDurationSec: number;
  readonly steps: readonly (readonly SynthToneStep[])[];
}

export type TimerHandle = ReturnType<typeof setInterval>;

export interface SynthScheduler {
  setInterval(callback: () => void, ms: number): TimerHandle;
  clearInterval(handle: TimerHandle): void;
}

export interface WebAudioParamLike {
  setValueAtTime(value: number, startTime: number): void;
  exponentialRampToValueAtTime(value: number, endTime: number): void;
  linearRampToValueAtTime(value: number, endTime: number): void;
}

export interface WebAudioNodeLike {
  connect(destination: WebAudioNodeLike): void;
  disconnect?(): void;
}

export interface WebAudioOscillatorLike extends WebAudioNodeLike {
  type: SynthWaveType;
  readonly frequency: WebAudioParamLike;
  start(when?: number): void;
  stop(when?: number): void;
}

export interface WebAudioGainLike extends WebAudioNodeLike {
  readonly gain: WebAudioParamLike;
}

export interface WebAudioContextLike {
  readonly currentTime: number;
  readonly state?: string;
  readonly destination: WebAudioNodeLike;
  createOscillator(): WebAudioOscillatorLike;
  createGain(): WebAudioGainLike;
  resume?(): Promise<void> | void;
}

export type AudioContextFactory = () => WebAudioContextLike | null;

const MIN_GAIN = 0.0001;
const SFX_GAIN_SCALE = 4.2;
const MUSIC_GAIN_SCALE = 0.72;

export const DEFAULT_SYNTH_CUES: Readonly<Record<string, SynthCueDefinition>> = {
  'synth:ui.tap': {
    steps: [
      { frequencyHz: 820, endFrequencyHz: 560, durationSec: 0.022, gain: 0.055, wave: 'sine' },
    ],
  },
  'synth:ui.toggle': {
    steps: [
      { frequencyHz: 1350, endFrequencyHz: 720, durationSec: 0.016, delaySec: 0, gain: 0.055, wave: 'triangle' },
      { frequencyHz: 2200, endFrequencyHz: 1400, durationSec: 0.01, delaySec: 0.002, gain: 0.028, wave: 'sine' },
    ],
  },
  'synth:ui.confirm': {
    steps: [
      { frequencyHz: 523.25, durationSec: 0.036, delaySec: 0, gain: 0.055, wave: 'sine' },
      { frequencyHz: 659.25, durationSec: 0.052, delaySec: 0.032, gain: 0.062, wave: 'sine' },
    ],
  },
  'synth:game.start': {
    steps: [
      { frequencyHz: 440, durationSec: 0.042, delaySec: 0, gain: 0.055, wave: 'triangle' },
      { frequencyHz: 554.37, durationSec: 0.045, delaySec: 0.036, gain: 0.06, wave: 'triangle' },
      { frequencyHz: 659.25, durationSec: 0.072, delaySec: 0.072, gain: 0.068, wave: 'sine' },
    ],
  },
  'synth:game.piece.select': {
    steps: [
      { frequencyHz: 320, endFrequencyHz: 440, durationSec: 0.026, delaySec: 0, gain: 0.068, wave: 'sine' },
      { frequencyHz: 640, endFrequencyHz: 760, durationSec: 0.014, delaySec: 0.002, gain: 0.022, wave: 'sine' },
    ],
  },
  'synth:game.piece.place': {
    steps: [
      { frequencyHz: 310, endFrequencyHz: 170, durationSec: 0.042, delaySec: 0, gain: 0.095, wave: 'triangle' },
      { frequencyHz: 620, endFrequencyHz: 420, durationSec: 0.018, delaySec: 0.003, gain: 0.042, wave: 'sine' },
    ],
  },
  'synth:game.piece.rotate': {
    steps: [
      { frequencyHz: 720, endFrequencyHz: 960, durationSec: 0.024, gain: 0.048, wave: 'sine' },
    ],
  },
  'synth:game.move.rejected': {
    steps: [
      { frequencyHz: 185, endFrequencyHz: 145, durationSec: 0.034, delaySec: 0, gain: 0.06, wave: 'triangle' },
      { frequencyHz: 155, endFrequencyHz: 120, durationSec: 0.042, delaySec: 0.038, gain: 0.052, wave: 'triangle' },
    ],
  },
  'synth:game.clear': {
    steps: [
      { frequencyHz: 523.25, durationSec: 0.05, delaySec: 0, gain: 0.065, wave: 'sine' },
      { frequencyHz: 659.25, durationSec: 0.058, delaySec: 0.036, gain: 0.072, wave: 'sine' },
      { frequencyHz: 783.99, durationSec: 0.095, delaySec: 0.072, gain: 0.078, wave: 'triangle' },
      { frequencyHz: 1567.98, durationSec: 0.07, delaySec: 0.076, gain: 0.026, wave: 'sine' },
    ],
  },
  'synth:game.combo': {
    steps: [
      { frequencyHz: 523.25, durationSec: 0.046, delaySec: 0, gain: 0.065, wave: 'sine' },
      { frequencyHz: 659.25, durationSec: 0.05, delaySec: 0.034, gain: 0.072, wave: 'sine' },
      { frequencyHz: 783.99, durationSec: 0.06, delaySec: 0.068, gain: 0.078, wave: 'triangle' },
      { frequencyHz: 1046.5, durationSec: 0.11, delaySec: 0.102, gain: 0.085, wave: 'sine' },
      { frequencyHz: 2093.0, durationSec: 0.08, delaySec: 0.106, gain: 0.03, wave: 'sine' },
    ],
  },
  'synth:game.combo.super': {
    steps: [
      { frequencyHz: 587.33, durationSec: 0.045, delaySec: 0, gain: 0.065, wave: 'sine' },
      { frequencyHz: 739.99, durationSec: 0.048, delaySec: 0.032, gain: 0.072, wave: 'sine' },
      { frequencyHz: 880.0, durationSec: 0.054, delaySec: 0.064, gain: 0.078, wave: 'triangle' },
      { frequencyHz: 1174.66, durationSec: 0.065, delaySec: 0.096, gain: 0.084, wave: 'triangle' },
      { frequencyHz: 1479.98, durationSec: 0.12, delaySec: 0.128, gain: 0.088, wave: 'sine' },
      { frequencyHz: 2349.32, durationSec: 0.09, delaySec: 0.132, gain: 0.032, wave: 'sine' },
    ],
  },
  'synth:game.combo.mega': {
    steps: [
      { frequencyHz: 523.25, durationSec: 0.042, delaySec: 0, gain: 0.068, wave: 'triangle' },
      { frequencyHz: 659.25, durationSec: 0.046, delaySec: 0.03, gain: 0.072, wave: 'triangle' },
      { frequencyHz: 783.99, durationSec: 0.05, delaySec: 0.06, gain: 0.078, wave: 'triangle' },
      { frequencyHz: 1046.5, durationSec: 0.06, delaySec: 0.09, gain: 0.084, wave: 'sine' },
      { frequencyHz: 1318.51, durationSec: 0.07, delaySec: 0.12, gain: 0.088, wave: 'sine' },
      { frequencyHz: 1567.98, durationSec: 0.135, delaySec: 0.15, gain: 0.092, wave: 'sine' },
      { frequencyHz: 2093.0, durationSec: 0.13, delaySec: 0.154, gain: 0.038, wave: 'sine' },
    ],
  },
  'synth:game.tray.refill': {
    steps: [
      { frequencyHz: 480, durationSec: 0.026, delaySec: 0, gain: 0.042, wave: 'sine' },
      { frequencyHz: 600, durationSec: 0.028, delaySec: 0.024, gain: 0.046, wave: 'sine' },
      { frequencyHz: 740, durationSec: 0.038, delaySec: 0.048, gain: 0.05, wave: 'sine' },
    ],
  },
  'synth:game.undo': {
    steps: [
      { frequencyHz: 460, endFrequencyHz: 330, durationSec: 0.034, gain: 0.05, wave: 'sine' },
    ],
  },
  'synth:game.redo': {
    steps: [
      { frequencyHz: 350, endFrequencyHz: 490, durationSec: 0.034, gain: 0.05, wave: 'sine' },
    ],
  },
  'synth:game.victory': {
    steps: [
      { frequencyHz: 523.25, durationSec: 0.058, delaySec: 0, gain: 0.065, wave: 'triangle' },
      { frequencyHz: 659.25, durationSec: 0.058, delaySec: 0.052, gain: 0.072, wave: 'triangle' },
      { frequencyHz: 783.99, durationSec: 0.065, delaySec: 0.104, gain: 0.078, wave: 'triangle' },
      { frequencyHz: 1046.5, durationSec: 0.145, delaySec: 0.156, gain: 0.085, wave: 'sine' },
    ],
  },
  'synth:game.defeat': {
    steps: [
      { frequencyHz: 392.0, durationSec: 0.068, delaySec: 0, gain: 0.062, wave: 'triangle' },
      { frequencyHz: 349.23, durationSec: 0.072, delaySec: 0.062, gain: 0.058, wave: 'triangle' },
      { frequencyHz: 293.66, durationSec: 0.135, delaySec: 0.126, gain: 0.052, wave: 'sine' },
    ],
  },
};

function padStep(freqs: readonly number[], durationSec: number, gain = 0.018): SynthToneStep[] {
  return freqs.map((frequencyHz) => ({
    frequencyHz,
    durationSec,
    gain,
    wave: 'sine' as const,
  }));
}

function pluckStep(frequencyHz: number, durationSec: number, gain = 0.028): SynthToneStep {
  return {
    frequencyHz,
    durationSec,
    gain,
    wave: 'triangle',
  };
}

/**
 * Procedural looping ambient tracks for Web playback matching the three native
 * bundled loops (menu: Cmaj9/Am9/Fmaj9/G6, gameplay: Dmaj9/Bm9/Gmaj9/A6,
 * relic: Dm9/Bbmaj9/Gm9/A7sus4).
 */
export const DEFAULT_SYNTH_MUSIC_LOOPS: Readonly<Record<string, SynthMusicLoopDefinition>> = {
  'synth:music.menu': {
    stepDurationSec: 0.833, // 72 BPM quarter-note steps (16 steps = 4 bars)
    steps: [
      [...padStep([130.81, 196.0, 246.94, 293.66], 3.1, 0.016), pluckStep(523.25, 0.72, 0.022)],
      [pluckStep(659.25, 0.65, 0.02)],
      [pluckStep(783.99, 0.7, 0.02)],
      [pluckStep(587.33, 0.65, 0.018)],
      [...padStep([110.0, 164.81, 196.0, 246.94], 3.1, 0.016), pluckStep(523.25, 0.72, 0.022)],
      [pluckStep(493.88, 0.65, 0.018)],
      [pluckStep(659.25, 0.7, 0.02)],
      [pluckStep(523.25, 0.65, 0.018)],
      [...padStep([87.31, 130.81, 164.81, 196.0], 3.1, 0.016), pluckStep(440.0, 0.72, 0.022)],
      [pluckStep(523.25, 0.65, 0.018)],
      [pluckStep(659.25, 0.7, 0.02)],
      [pluckStep(783.99, 0.65, 0.02)],
      [...padStep([98.0, 146.83, 196.0, 246.94], 3.1, 0.016), pluckStep(587.33, 0.72, 0.022)],
      [pluckStep(493.88, 0.65, 0.018)],
      [pluckStep(587.33, 0.7, 0.02)],
      [pluckStep(659.25, 0.65, 0.018)],
    ],
  },
  'synth:music.gameplay': {
    stepDurationSec: 0.357, // 84 BPM eighth-note steps (32 steps = 4 bars)
    steps: [
      [...padStep([146.83, 220.0, 277.18, 329.63], 2.7, 0.014), pluckStep(293.66, 0.32, 0.024)],
      [pluckStep(369.99, 0.28, 0.017)],
      [pluckStep(440.0, 0.32, 0.022), pluckStep(739.99, 0.5, 0.014)],
      [pluckStep(369.99, 0.28, 0.017)],
      [pluckStep(587.33, 0.34, 0.024)],
      [pluckStep(440.0, 0.28, 0.017)],
      [pluckStep(369.99, 0.32, 0.02), pluckStep(659.25, 0.5, 0.014)],
      [pluckStep(440.0, 0.28, 0.017)],
      [...padStep([123.47, 185.0, 220.0, 277.18], 2.7, 0.014), pluckStep(246.94, 0.32, 0.024)],
      [pluckStep(293.66, 0.28, 0.017)],
      [pluckStep(369.99, 0.32, 0.022), pluckStep(587.33, 0.5, 0.014)],
      [pluckStep(293.66, 0.28, 0.017)],
      [pluckStep(493.88, 0.34, 0.024)],
      [pluckStep(369.99, 0.28, 0.017)],
      [pluckStep(293.66, 0.32, 0.02), pluckStep(554.37, 0.5, 0.014)],
      [pluckStep(369.99, 0.28, 0.017)],
      [...padStep([98.0, 146.83, 185.0, 220.0], 2.7, 0.014), pluckStep(196.0, 0.32, 0.024)],
      [pluckStep(246.94, 0.28, 0.017)],
      [pluckStep(293.66, 0.32, 0.022), pluckStep(587.33, 0.5, 0.014)],
      [pluckStep(246.94, 0.28, 0.017)],
      [pluckStep(392.0, 0.34, 0.024)],
      [pluckStep(293.66, 0.28, 0.017)],
      [pluckStep(246.94, 0.32, 0.02), pluckStep(739.99, 0.5, 0.014)],
      [pluckStep(293.66, 0.28, 0.017)],
      [...padStep([110.0, 164.81, 220.0, 277.18], 2.7, 0.014), pluckStep(220.0, 0.32, 0.024)],
      [pluckStep(277.18, 0.28, 0.017)],
      [pluckStep(329.63, 0.32, 0.022), pluckStep(659.25, 0.5, 0.014)],
      [pluckStep(277.18, 0.28, 0.017)],
      [pluckStep(440.0, 0.34, 0.024)],
      [pluckStep(329.63, 0.28, 0.017)],
      [pluckStep(277.18, 0.32, 0.02), pluckStep(554.37, 0.5, 0.014)],
      [pluckStep(329.63, 0.28, 0.017)],
    ],
  },
  'synth:music.relic': {
    stepDurationSec: 0.769, // 78 BPM quarter-note steps (16 steps = 4 bars, mystical D Dorian/Aeolian)
    steps: [
      [...padStep([146.83, 174.61, 220.0, 261.63], 2.95, 0.018), pluckStep(587.33, 0.85, 0.022)],
      [pluckStep(698.46, 0.75, 0.02)],
      [pluckStep(880.0, 0.85, 0.018)],
      [pluckStep(659.25, 0.75, 0.018)],
      [...padStep([116.54, 174.61, 220.0, 261.63], 2.95, 0.018), pluckStep(466.16, 0.85, 0.022)],
      [pluckStep(587.33, 0.75, 0.02)],
      [pluckStep(698.46, 0.85, 0.018)],
      [pluckStep(880.0, 0.75, 0.018)],
      [...padStep([98.0, 146.83, 174.61, 220.0], 2.95, 0.018), pluckStep(587.33, 0.85, 0.022)],
      [pluckStep(466.16, 0.75, 0.02)],
      [pluckStep(698.46, 0.85, 0.018)],
      [pluckStep(440.0, 0.75, 0.018)],
      [...padStep([110.0, 164.81, 196.0, 293.66], 2.95, 0.018), pluckStep(659.25, 0.85, 0.022)],
      [pluckStep(587.33, 0.75, 0.02)],
      [pluckStep(523.25, 0.85, 0.018)],
      [pluckStep(554.37, 0.75, 0.02)],
    ],
  },
};

function resolveGlobalAudioContextConstructor(): (new () => WebAudioContextLike) | null {
  const scope = globalThis as unknown as {
    AudioContext?: new () => WebAudioContextLike;
    webkitAudioContext?: new () => WebAudioContextLike;
  };
  return scope.AudioContext ?? scope.webkitAudioContext ?? null;
}

export function defaultWebAudioContextFactory(): WebAudioContextLike | null {
  const Ctor = resolveGlobalAudioContextConstructor();
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export interface WebAudioSynthDriverOptions {
  readonly contextFactory?: AudioContextFactory;
  readonly cues?: Readonly<Record<string, SynthCueDefinition>>;
  readonly musicLoops?: Readonly<Record<string, SynthMusicLoopDefinition>>;
  readonly scheduler?: SynthScheduler;
}

const DEFAULT_SCHEDULER: SynthScheduler = {
  setInterval: (callback, ms) => globalThis.setInterval(callback, ms),
  clearInterval: (handle) => globalThis.clearInterval(handle),
};

interface BrowserGestureHost {
  addEventListener?: (event: string, listener: () => void, options?: { once?: boolean }) => void;
  removeEventListener?: (event: string, listener: () => void) => void;
}

/**
 * WebAudioSynthDriver (Infrastructure - GoF Adapter)
 *
 * Implements IAudioOutputDriver using the browser Web Audio API to synthesize
 * lightweight procedural microsounds and looping ambient background music with
 * zero external dependencies. Degrades silently when Web Audio is unavailable (LSP).
 */
export class WebAudioSynthDriver implements IAudioOutputDriver {
  private readonly contextFactory: AudioContextFactory;
  private readonly scheduler: SynthScheduler;
  private readonly cueMap = new Map<string, SynthCueDefinition>();
  private readonly musicLoopMap = new Map<string, SynthMusicLoopDefinition>();
  private context: WebAudioContextLike | null = null;
  private activeMusicSource: string | null = null;
  private activeMusicLoop: SynthMusicLoopDefinition | null = null;
  private musicStepIndex = 0;
  private musicTimer: TimerHandle | null = null;
  private musicPaused = false;
  private unlockListener: (() => void) | null = null;

  public constructor(options: WebAudioSynthDriverOptions = {}) {
    this.contextFactory = options.contextFactory ?? defaultWebAudioContextFactory;
    this.scheduler = options.scheduler ?? DEFAULT_SCHEDULER;
    const initialCues = options.cues ?? DEFAULT_SYNTH_CUES;
    for (const [key, cue] of Object.entries(initialCues)) {
      this.cueMap.set(key, cue);
    }
    const initialMusicLoops = options.musicLoops ?? DEFAULT_SYNTH_MUSIC_LOOPS;
    for (const [key, loop] of Object.entries(initialMusicLoops)) {
      this.musicLoopMap.set(key, loop);
    }
  }

  public registerCue(sourceKey: string, cue: SynthCueDefinition): void {
    this.cueMap.set(sourceKey, cue);
  }

  public registerMusicLoop(sourceKey: string, loop: SynthMusicLoopDefinition): void {
    this.musicLoopMap.set(sourceKey, loop);
  }

  public playEffect(source: AudioResourceSource): void {
    if (typeof source !== 'string') return;
    const cue = this.cueMap.get(source);
    if (!cue) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const playNow = () => {
      const baseTime = ctx.currentTime;
      for (const step of cue.steps) {
        this.scheduleStep(ctx, baseTime, step, SFX_GAIN_SCALE, 0.85);
      }
    };

    if (ctx.state === 'suspended' && ctx.resume) {
      try {
        const result = ctx.resume();
        if (result && typeof result.then === 'function') {
          void result.then(playNow, () => undefined);
          return;
        }
      } catch {
        // Ignore autoplay restrictions before user gesture.
      }
    }

    playNow();
  }

  public playLoopingTrack(source: AudioResourceSource): void {
    if (typeof source !== 'string') return;
    const loop = this.musicLoopMap.get(source);
    if (!loop || loop.steps.length === 0) return;

    if (this.activeMusicSource === source && !this.musicPaused && this.musicTimer !== null) {
      return;
    }

    this.clearMusicTimer();
    this.activeMusicSource = source;
    this.activeMusicLoop = loop;
    this.musicStepIndex = 0;
    this.musicPaused = false;
    this.startMusicLoop(loop);
  }

  public stopTrack(): void {
    this.clearMusicTimer();
    this.detachUnlockListener();
    this.activeMusicSource = null;
    this.activeMusicLoop = null;
    this.musicStepIndex = 0;
    this.musicPaused = false;
  }

  public pauseTrack(): void {
    if (!this.activeMusicLoop || this.musicPaused) return;
    this.musicPaused = true;
    this.clearMusicTimer();
  }

  public resumeTrack(): void {
    if (!this.activeMusicLoop || !this.musicPaused) return;
    this.musicPaused = false;
    this.startMusicLoop(this.activeMusicLoop);
  }

  private startMusicLoop(loop: SynthMusicLoopDefinition): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.playMusicStep(ctx, loop);
    const intervalMs = Math.max(Math.round(loop.stepDurationSec * 1000), 60);
    this.musicTimer = this.scheduler.setInterval(() => {
      if (this.musicPaused || !this.activeMusicLoop) return;
      const activeCtx = this.ensureContext();
      if (!activeCtx) return;
      this.playMusicStep(activeCtx, this.activeMusicLoop);
    }, intervalMs);
  }

  private playMusicStep(ctx: WebAudioContextLike, loop: SynthMusicLoopDefinition): void {
    if (ctx.state === 'suspended') {
      this.attachUnlockListener();
      if (ctx.resume) {
        try {
          const result = ctx.resume();
          if (result && typeof result.then === 'function') {
            void result.then(() => {
              if (!this.musicPaused && this.activeMusicLoop === loop) {
                this.renderCurrentMusicStep(ctx, loop);
              }
            }, () => undefined);
            return;
          }
        } catch {
          return;
        }
      }
      return;
    }

    this.detachUnlockListener();
    this.renderCurrentMusicStep(ctx, loop);
  }

  private renderCurrentMusicStep(ctx: WebAudioContextLike, loop: SynthMusicLoopDefinition): void {
    const stepTones = loop.steps[this.musicStepIndex % loop.steps.length] ?? [];
    this.musicStepIndex = (this.musicStepIndex + 1) % loop.steps.length;
    const baseTime = ctx.currentTime;
    for (const tone of stepTones) {
      this.scheduleStep(ctx, baseTime, tone, MUSIC_GAIN_SCALE, 0.25);
    }
  }

  private clearMusicTimer(): void {
    if (this.musicTimer !== null) {
      this.scheduler.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private attachUnlockListener(): void {
    if (this.unlockListener) return;
    const host = globalThis as unknown as BrowserGestureHost;
    if (typeof host.addEventListener !== 'function') return;

    const listener = () => {
      this.detachUnlockListener();
      const ctx = this.ensureContext();
      if (!ctx || this.musicPaused || !this.activeMusicLoop) return;
      if (ctx.state === 'suspended' && ctx.resume) {
        try {
          const result = ctx.resume();
          if (result && typeof result.then === 'function') {
            void result.then(() => {
              if (!this.musicPaused && this.activeMusicLoop) {
                this.renderCurrentMusicStep(ctx, this.activeMusicLoop);
              }
            }, () => undefined);
          }
        } catch {
          // Ignore autoplay restrictions.
        }
      }
    };

    this.unlockListener = listener;
    host.addEventListener('pointerdown', listener, { once: true });
    host.addEventListener('keydown', listener, { once: true });
  }

  private detachUnlockListener(): void {
    if (!this.unlockListener) return;
    const host = globalThis as unknown as BrowserGestureHost;
    if (typeof host.removeEventListener === 'function') {
      host.removeEventListener('pointerdown', this.unlockListener);
      host.removeEventListener('keydown', this.unlockListener);
    }
    this.unlockListener = null;
  }

  private ensureContext(): WebAudioContextLike | null {
    if (!this.context) {
      this.context = this.contextFactory();
    }
    return this.context;
  }

  private scheduleStep(
    ctx: WebAudioContextLike,
    baseTime: number,
    step: SynthToneStep,
    gainScale: number,
    maxGain: number,
  ): void {
    try {
      const startTime = baseTime + (step.delaySec ?? 0);
      const endTime = startTime + Math.max(step.durationSec, 0.008);
      const attackTime = Math.min(startTime + 0.0025, endTime);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = step.wave ?? 'sine';
      osc.frequency.setValueAtTime(step.frequencyHz, startTime);
      if (step.endFrequencyHz !== undefined && step.endFrequencyHz > 0) {
        osc.frequency.exponentialRampToValueAtTime(step.endFrequencyHz, endTime);
      }

      gain.gain.setValueAtTime(MIN_GAIN, startTime);
      gain.gain.linearRampToValueAtTime(
        Math.min(Math.max(step.gain * gainScale, MIN_GAIN), maxGain),
        attackTime,
      );
      gain.gain.exponentialRampToValueAtTime(MIN_GAIN, endTime);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(endTime + 0.01);
    } catch {
      // Audio playback errors must never interrupt gameplay or UI.
    }
  }
}
