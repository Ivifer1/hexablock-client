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
const MASTER_GAIN_SCALE = 2.6;

export const DEFAULT_SYNTH_CUES: Readonly<Record<string, SynthCueDefinition>> = {
  'synth:ui.tap': {
    steps: [
      { frequencyHz: 540, endFrequencyHz: 360, durationSec: 0.042, gain: 0.07, wave: 'sine' },
    ],
  },
  'synth:ui.toggle': {
    steps: [
      { frequencyHz: 420, endFrequencyHz: 620, durationSec: 0.055, gain: 0.075, wave: 'triangle' },
    ],
  },
  'synth:ui.confirm': {
    steps: [
      { frequencyHz: 523.25, durationSec: 0.07, delaySec: 0, gain: 0.08, wave: 'sine' },
      { frequencyHz: 659.25, durationSec: 0.11, delaySec: 0.055, gain: 0.09, wave: 'sine' },
    ],
  },
  'synth:game.start': {
    steps: [
      { frequencyHz: 440, durationSec: 0.075, delaySec: 0, gain: 0.075, wave: 'triangle' },
      { frequencyHz: 554.37, durationSec: 0.08, delaySec: 0.06, gain: 0.085, wave: 'triangle' },
      { frequencyHz: 659.25, durationSec: 0.13, delaySec: 0.12, gain: 0.095, wave: 'sine' },
    ],
  },
  'synth:game.piece.place': {
    steps: [
      { frequencyHz: 250, endFrequencyHz: 145, durationSec: 0.07, delaySec: 0, gain: 0.11, wave: 'triangle' },
      { frequencyHz: 520, endFrequencyHz: 420, durationSec: 0.045, delaySec: 0.008, gain: 0.045, wave: 'sine' },
    ],
  },
  'synth:game.piece.rotate': {
    steps: [
      { frequencyHz: 660, endFrequencyHz: 840, durationSec: 0.04, gain: 0.06, wave: 'sine' },
    ],
  },
  'synth:game.move.rejected': {
    steps: [
      { frequencyHz: 195, endFrequencyHz: 150, durationSec: 0.065, delaySec: 0, gain: 0.08, wave: 'triangle' },
      { frequencyHz: 160, endFrequencyHz: 125, durationSec: 0.075, delaySec: 0.065, gain: 0.07, wave: 'triangle' },
    ],
  },
  'synth:game.clear': {
    steps: [
      { frequencyHz: 523.25, durationSec: 0.095, delaySec: 0, gain: 0.095, wave: 'sine' },
      { frequencyHz: 659.25, durationSec: 0.11, delaySec: 0.055, gain: 0.105, wave: 'sine' },
      { frequencyHz: 783.99, durationSec: 0.18, delaySec: 0.11, gain: 0.115, wave: 'triangle' },
      { frequencyHz: 1567.98, durationSec: 0.14, delaySec: 0.115, gain: 0.04, wave: 'sine' },
    ],
  },
  'synth:game.combo': {
    steps: [
      { frequencyHz: 523.25, durationSec: 0.09, delaySec: 0, gain: 0.095, wave: 'sine' },
      { frequencyHz: 659.25, durationSec: 0.095, delaySec: 0.05, gain: 0.105, wave: 'sine' },
      { frequencyHz: 783.99, durationSec: 0.11, delaySec: 0.1, gain: 0.115, wave: 'triangle' },
      { frequencyHz: 1046.5, durationSec: 0.22, delaySec: 0.15, gain: 0.125, wave: 'sine' },
      { frequencyHz: 2093.0, durationSec: 0.16, delaySec: 0.155, gain: 0.045, wave: 'sine' },
    ],
  },
  'synth:game.combo.super': {
    steps: [
      { frequencyHz: 587.33, durationSec: 0.085, delaySec: 0, gain: 0.095, wave: 'sine' },
      { frequencyHz: 739.99, durationSec: 0.09, delaySec: 0.048, gain: 0.105, wave: 'sine' },
      { frequencyHz: 880.0, durationSec: 0.1, delaySec: 0.096, gain: 0.115, wave: 'triangle' },
      { frequencyHz: 1174.66, durationSec: 0.12, delaySec: 0.145, gain: 0.125, wave: 'triangle' },
      { frequencyHz: 1479.98, durationSec: 0.25, delaySec: 0.195, gain: 0.13, wave: 'sine' },
      { frequencyHz: 2349.32, durationSec: 0.2, delaySec: 0.2, gain: 0.05, wave: 'sine' },
    ],
  },
  'synth:game.combo.mega': {
    steps: [
      { frequencyHz: 523.25, durationSec: 0.08, delaySec: 0, gain: 0.1, wave: 'triangle' },
      { frequencyHz: 659.25, durationSec: 0.085, delaySec: 0.045, gain: 0.105, wave: 'triangle' },
      { frequencyHz: 783.99, durationSec: 0.095, delaySec: 0.09, gain: 0.115, wave: 'triangle' },
      { frequencyHz: 1046.5, durationSec: 0.11, delaySec: 0.135, gain: 0.125, wave: 'sine' },
      { frequencyHz: 1318.51, durationSec: 0.12, delaySec: 0.18, gain: 0.13, wave: 'sine' },
      { frequencyHz: 1567.98, durationSec: 0.28, delaySec: 0.225, gain: 0.135, wave: 'sine' },
      { frequencyHz: 2093.0, durationSec: 0.28, delaySec: 0.23, gain: 0.06, wave: 'sine' },
      { frequencyHz: 2637.02, durationSec: 0.24, delaySec: 0.25, gain: 0.045, wave: 'sine' },
    ],
  },
  'synth:game.tray.refill': {
    steps: [
      { frequencyHz: 460, durationSec: 0.05, delaySec: 0, gain: 0.055, wave: 'sine' },
      { frequencyHz: 580, durationSec: 0.055, delaySec: 0.045, gain: 0.06, wave: 'sine' },
      { frequencyHz: 720, durationSec: 0.08, delaySec: 0.09, gain: 0.065, wave: 'sine' },
    ],
  },
  'synth:game.undo': {
    steps: [
      { frequencyHz: 480, endFrequencyHz: 340, durationSec: 0.07, gain: 0.065, wave: 'sine' },
    ],
  },
  'synth:game.redo': {
    steps: [
      { frequencyHz: 360, endFrequencyHz: 500, durationSec: 0.07, gain: 0.065, wave: 'sine' },
    ],
  },
  'synth:game.victory': {
    steps: [
      { frequencyHz: 523.25, durationSec: 0.1, delaySec: 0, gain: 0.09, wave: 'triangle' },
      { frequencyHz: 659.25, durationSec: 0.1, delaySec: 0.09, gain: 0.1, wave: 'triangle' },
      { frequencyHz: 783.99, durationSec: 0.11, delaySec: 0.18, gain: 0.11, wave: 'triangle' },
      { frequencyHz: 1046.5, durationSec: 0.24, delaySec: 0.27, gain: 0.12, wave: 'sine' },
    ],
  },
  'synth:game.defeat': {
    steps: [
      { frequencyHz: 392.0, durationSec: 0.12, delaySec: 0, gain: 0.085, wave: 'triangle' },
      { frequencyHz: 349.23, durationSec: 0.12, delaySec: 0.11, gain: 0.08, wave: 'triangle' },
      { frequencyHz: 293.66, durationSec: 0.22, delaySec: 0.22, gain: 0.075, wave: 'sine' },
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
}

/**
 * WebAudioSynthDriver (Infrastructure - GoF Adapter)
 *
 * Implements IAudioOutputDriver using the browser Web Audio API to synthesize
 * lightweight procedural microsounds with zero external dependencies or asset files.
 * Degrades silently when Web Audio is unavailable (LSP).
 */
export class WebAudioSynthDriver implements IAudioOutputDriver {
  private readonly contextFactory: AudioContextFactory;
  private readonly cueMap = new Map<string, SynthCueDefinition>();
  private context: WebAudioContextLike | null = null;

  public constructor(options: WebAudioSynthDriverOptions = {}) {
    this.contextFactory = options.contextFactory ?? defaultWebAudioContextFactory;
    const initialCues = options.cues ?? DEFAULT_SYNTH_CUES;
    for (const [key, cue] of Object.entries(initialCues)) {
      this.cueMap.set(key, cue);
    }
  }

  public registerCue(sourceKey: string, cue: SynthCueDefinition): void {
    this.cueMap.set(sourceKey, cue);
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
        this.scheduleStep(ctx, baseTime, step);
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

  public playLoopingTrack(_source: AudioResourceSource): void {
    // Looping background music tracks are intentionally handled by a dedicated
    // asset/streaming driver when bundled music files are configured.
  }

  public stopTrack(): void {
    // No active looping track in synth SFX driver.
  }

  public pauseTrack(): void {
    // No active looping track in synth SFX driver.
  }

  public resumeTrack(): void {
    // No active looping track in synth SFX driver.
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
  ): void {
    try {
      const startTime = baseTime + (step.delaySec ?? 0);
      const endTime = startTime + Math.max(step.durationSec, 0.01);
      const attackTime = Math.min(startTime + 0.008, endTime);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = step.wave ?? 'sine';
      osc.frequency.setValueAtTime(step.frequencyHz, startTime);
      if (step.endFrequencyHz !== undefined && step.endFrequencyHz > 0) {
        osc.frequency.exponentialRampToValueAtTime(step.endFrequencyHz, endTime);
      }

      gain.gain.setValueAtTime(MIN_GAIN, startTime);
      gain.gain.linearRampToValueAtTime(
        Math.min(Math.max(step.gain * MASTER_GAIN_SCALE, MIN_GAIN), 0.5),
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
