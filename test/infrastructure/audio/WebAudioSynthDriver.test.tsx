import { render, fireEvent } from '@testing-library/react-native';
import { AudioCatalog } from '../../../src/adapters/audio';
import {
  STANDARD_MUSIC_TRACKS,
  STANDARD_SOUND_EFFECTS,
  type ISoundEffectPlayer,
  type SoundEffectId,
} from '../../../src/application/ports';
import {
  DEFAULT_NATIVE_MUSIC_CATALOG,
  DEFAULT_NATIVE_SFX_CATALOG,
  DEFAULT_SYNTH_CUES,
  DEFAULT_SYNTH_MUSIC_CATALOG,
  DEFAULT_SYNTH_MUSIC_LOOPS,
  DEFAULT_SYNTH_SFX_CATALOG,
  EXTENDED_MUSIC_TRACKS,
  SoundProvider,
  UI_SOUND_EFFECTS,
  WebAudioSynthDriver,
  type SynthScheduler,
  type TimerHandle,
  type WebAudioContextLike,
  type WebAudioGainLike,
  type WebAudioOscillatorLike,
} from '../../../src/infrastructure/audio';
import { LIGHT_THEME } from '../../../src/infrastructure/theme';
import { AppButton } from '../../../src/infrastructure/ui';

function createFakeAudioContext(initialState: 'suspended' | 'running' = 'suspended') {
  const oscillators: {
    type: string;
    startedAt: number[];
    stoppedAt: number[];
    frequencies: number[];
  }[] = [];
  let resumed = false;

  const ctx: WebAudioContextLike = {
    currentTime: 1.0,
    state: initialState,
    destination: { connect: jest.fn() },
    resume: () => {
      resumed = true;
    },
    createOscillator: (): WebAudioOscillatorLike => {
      const record = {
        type: 'sine',
        startedAt: [] as number[],
        stoppedAt: [] as number[],
        frequencies: [] as number[],
      };
      oscillators.push(record);
      return {
        get type() {
          return record.type as 'sine';
        },
        set type(next) {
          record.type = next;
        },
        frequency: {
          setValueAtTime: (val) => {
            record.frequencies.push(val);
          },
          exponentialRampToValueAtTime: jest.fn(),
          linearRampToValueAtTime: jest.fn(),
        },
        connect: jest.fn(),
        start: (when = 0) => {
          record.startedAt.push(when);
        },
        stop: (when = 0) => {
          record.stoppedAt.push(when);
        },
      };
    },
    createGain: (): WebAudioGainLike => ({
      gain: {
        setValueAtTime: jest.fn(),
        exponentialRampToValueAtTime: jest.fn(),
        linearRampToValueAtTime: jest.fn(),
      },
      connect: jest.fn(),
    }),
  };

  return {
    ctx,
    oscillators,
    wasResumed: () => resumed,
  };
}

describe('WebAudioSynthDriver', () => {
  it('synthesizes oscillator steps and resumes a suspended AudioContext when playing a registered cue', () => {
    // Given
    const fake = createFakeAudioContext();
    const driver = new WebAudioSynthDriver({ contextFactory: () => fake.ctx });

    // When
    driver.playEffect('synth:ui.confirm');

    // Then
    expect(fake.wasResumed()).toBe(true);
    expect(fake.oscillators).toHaveLength(2);
    expect(fake.oscillators[0]?.frequencies[0]).toBeCloseTo(523.25);
    expect(fake.oscillators[1]?.frequencies[0]).toBeCloseTo(659.25);
  });

  it('degrades silently without throwing when AudioContext is unavailable (LSP)', () => {
    // Given
    const driver = new WebAudioSynthDriver({ contextFactory: () => null });

    // When / Then
    expect(() => {
      driver.playEffect('synth:ui.tap');
      driver.playLoopingTrack('music:menu');
      driver.pauseTrack();
      driver.resumeTrack();
      driver.stopTrack();
    }).not.toThrow();
  });

  it('allows registering custom cues without modifying the driver (OCP)', () => {
    // Given
    const fake = createFakeAudioContext();
    const driver = new WebAudioSynthDriver({ contextFactory: () => fake.ctx });
    driver.registerCue('synth:custom.ping', {
      steps: [{ frequencyHz: 880, durationSec: 0.05, gain: 0.08 }],
    });

    // When
    driver.playEffect('synth:custom.ping');

    // Then
    expect(fake.oscillators).toHaveLength(1);
    expect(fake.oscillators[0]?.frequencies[0]).toBe(880);
  });

  it('plays, pauses, resumes, and stops looping synth music tracks via injected scheduler', () => {
    // Given
    const fake = createFakeAudioContext('running');
    const ticks: (() => void)[] = [];
    let clearCount = 0;
    const scheduler: SynthScheduler = {
      setInterval: (cb) => {
        ticks.push(cb);
        return 1 as unknown as TimerHandle;
      },
      clearInterval: () => {
        clearCount += 1;
      },
    };
    const driver = new WebAudioSynthDriver({
      contextFactory: () => fake.ctx,
      scheduler,
    });
    driver.registerMusicLoop('synth:music.custom', {
      stepDurationSec: 0.5,
      steps: [
        [{ frequencyHz: 261.63, durationSec: 0.4, gain: 0.02 }],
        [{ frequencyHz: 329.63, durationSec: 0.4, gain: 0.02 }],
      ],
    });

    // When
    driver.playLoopingTrack('synth:music.custom');
    const afterStart = fake.oscillators.length;
    ticks[0]?.();
    const afterTick = fake.oscillators.length;
    driver.pauseTrack();
    driver.resumeTrack();
    driver.stopTrack();

    // Then
    expect(afterStart).toBe(1);
    expect(afterTick).toBe(2);
    expect(fake.oscillators[0]?.frequencies[0]).toBeCloseTo(261.63);
    expect(fake.oscillators[1]?.frequencies[0]).toBeCloseTo(329.63);
    expect(clearCount).toBe(2);
  });
});

describe('DEFAULT_SYNTH_SFX_CATALOG', () => {
  it('resolves every standard sound effect and UI extension cue through AudioCatalog', () => {
    // Given
    const catalog = new AudioCatalog({ sfx: DEFAULT_SYNTH_SFX_CATALOG });

    // When / Then
    for (const id of Object.values(STANDARD_SOUND_EFFECTS)) {
      expect(catalog.resolveSfx(id)).toBeDefined();
    }
    for (const id of Object.values(UI_SOUND_EFFECTS)) {
      expect(catalog.resolveSfx(id)).toBeDefined();
    }
  });

  it('keeps UI toggle and tap as crisp microsounds and distinguishes icon taps from piece selection/placement', () => {
    const toggleCue = DEFAULT_SYNTH_CUES['synth:ui.toggle'];
    const tapCue = DEFAULT_SYNTH_CUES['synth:ui.tap'];
    const pieceSelectCue = DEFAULT_SYNTH_CUES['synth:game.piece.select'];
    const piecePlaceCue = DEFAULT_SYNTH_CUES['synth:game.piece.place'];

    const cueTotalDuration = (steps: readonly { durationSec: number; delaySec?: number }[]) =>
      Math.max(...steps.map((s) => (s.delaySec ?? 0) + s.durationSec));

    expect(toggleCue).toBeDefined();
    expect(tapCue).toBeDefined();
    expect(pieceSelectCue).toBeDefined();
    expect(piecePlaceCue).toBeDefined();

    expect(cueTotalDuration(toggleCue!.steps)).toBeLessThanOrEqual(0.03);
    expect(cueTotalDuration(tapCue!.steps)).toBeLessThanOrEqual(0.03);
    expect(cueTotalDuration(pieceSelectCue!.steps)).toBeLessThanOrEqual(0.04);
    expect(cueTotalDuration(piecePlaceCue!.steps)).toBeLessThanOrEqual(0.06);

    expect(DEFAULT_SYNTH_SFX_CATALOG[STANDARD_SOUND_EFFECTS.UI_TAP]).not.toBe(
      DEFAULT_SYNTH_SFX_CATALOG[STANDARD_SOUND_EFFECTS.PIECE_SELECT],
    );
    expect(tapCue!.steps[0]?.frequencyHz).not.toBe(pieceSelectCue!.steps[0]?.frequencyHz);
    expect(tapCue!.steps[0]?.frequencyHz).not.toBe(piecePlaceCue!.steps[0]?.frequencyHz);
  });

  it('resolves every standard and UI extension cue in DEFAULT_NATIVE_SFX_CATALOG', () => {
    const catalog = new AudioCatalog({ sfx: DEFAULT_NATIVE_SFX_CATALOG });

    for (const id of Object.values(STANDARD_SOUND_EFFECTS)) {
      expect(catalog.resolveSfx(id)).toBeDefined();
    }
    for (const id of Object.values(UI_SOUND_EFFECTS)) {
      expect(catalog.resolveSfx(id)).toBeDefined();
    }
  });

  it('resolves menu, gameplay, and relic tracks in both synth and native music catalogs', () => {
    const synthCatalog = new AudioCatalog({ music: DEFAULT_SYNTH_MUSIC_CATALOG });
    const nativeCatalog = new AudioCatalog({ music: DEFAULT_NATIVE_MUSIC_CATALOG });
    const expectedTracks = [
      STANDARD_MUSIC_TRACKS.MENU,
      STANDARD_MUSIC_TRACKS.GAMEPLAY,
      EXTENDED_MUSIC_TRACKS.RELIC,
    ];

    for (const trackId of expectedTracks) {
      const synthKey = synthCatalog.resolveMusic(trackId);
      expect(typeof synthKey).toBe('string');
      expect(DEFAULT_SYNTH_MUSIC_LOOPS[synthKey as string]?.steps.length).toBeGreaterThan(0);
      expect(nativeCatalog.resolveMusic(trackId)).toBeDefined();
    }
  });
});

describe('SoundProvider UI microsound integration', () => {
  it('plays UI_TAP via the injected ISoundEffectPlayer when AppButton is pressed', async () => {
    // Given
    const played: SoundEffectId[] = [];
    const player: ISoundEffectPlayer = {
      playSfx: (id) => played.push(id),
      isSfxEnabled: () => true,
    };
    const onPress = jest.fn();

    const { getByTestId } = await render(
      <SoundProvider player={player}>
        <AppButton
          testID="test-sound-btn"
          label="Play"
          onPress={onPress}
          theme={LIGHT_THEME}
          isDark={false}
        />
      </SoundProvider>,
    );

    // When
    await fireEvent.press(getByTestId('test-sound-btn'));

    // Then
    expect(played).toEqual([STANDARD_SOUND_EFFECTS.UI_TAP]);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
