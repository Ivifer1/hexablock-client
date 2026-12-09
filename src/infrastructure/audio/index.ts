import {
  ExpoAudioOutputDriver,
  defaultExpoAudioPlayerFactory,
  type ExpoAudioOutputDriverOptions,
  type ExpoAudioPlayerFactory,
  type ExpoAudioPlayerLike,
} from './ExpoAudioOutputDriver';
import {
  DEFAULT_SYNTH_CUES,
  DEFAULT_SYNTH_MUSIC_LOOPS,
  WebAudioSynthDriver,
  defaultWebAudioContextFactory,
  type AudioContextFactory,
  type SynthCueDefinition,
  type SynthMusicLoopDefinition,
  type SynthScheduler,
  type SynthToneStep,
  type TimerHandle,
  type WebAudioContextLike,
  type WebAudioGainLike,
  type WebAudioNodeLike,
  type WebAudioOscillatorLike,
  type WebAudioParamLike,
  type WebAudioSynthDriverOptions,
} from './WebAudioSynthDriver';
import {
  DEFAULT_NATIVE_MUSIC_CATALOG,
  DEFAULT_NATIVE_SFX_CATALOG,
} from './defaultNativeAudioCatalog';
import {
  DEFAULT_SYNTH_MUSIC_CATALOG,
  DEFAULT_SYNTH_SFX_CATALOG,
  EXTENDED_MUSIC_TRACKS,
  UI_SOUND_EFFECTS,
} from './defaultSynthAudioCatalog';
import { SoundProvider, useSoundEffects, type SoundProviderProps } from './SoundContext';

export function hasWebAudioSupport(): boolean {
  const scope = globalThis as unknown as {
    AudioContext?: unknown;
    webkitAudioContext?: unknown;
  };
  return typeof scope.AudioContext === 'function' || typeof scope.webkitAudioContext === 'function';
}

export function isTestRuntime(): boolean {
  return typeof process !== 'undefined' && Boolean(process.env?.JEST_WORKER_ID);
}

export {
  DEFAULT_NATIVE_MUSIC_CATALOG,
  DEFAULT_NATIVE_SFX_CATALOG,
  DEFAULT_SYNTH_CUES,
  DEFAULT_SYNTH_MUSIC_CATALOG,
  DEFAULT_SYNTH_MUSIC_LOOPS,
  DEFAULT_SYNTH_SFX_CATALOG,
  EXTENDED_MUSIC_TRACKS,
  ExpoAudioOutputDriver,
  SoundProvider,
  UI_SOUND_EFFECTS,
  WebAudioSynthDriver,
  defaultExpoAudioPlayerFactory,
  defaultWebAudioContextFactory,
  useSoundEffects,
};
export type {
  AudioContextFactory,
  ExpoAudioOutputDriverOptions,
  ExpoAudioPlayerFactory,
  ExpoAudioPlayerLike,
  SoundProviderProps,
  SynthCueDefinition,
  SynthMusicLoopDefinition,
  SynthScheduler,
  SynthToneStep,
  TimerHandle,
  WebAudioContextLike,
  WebAudioGainLike,
  WebAudioNodeLike,
  WebAudioOscillatorLike,
  WebAudioParamLike,
  WebAudioSynthDriverOptions,
};
