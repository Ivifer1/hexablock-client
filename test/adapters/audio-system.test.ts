import {
  AudioCatalog,
  AudioManager,
  CompositeGameEventSoundPolicy,
  GameAudioEventListener,
  GameEventSoundMapPolicy,
  MusicChannel,
  SilentAudioOutputDriver,
  SoundEffectChannel,
} from '../../src/adapters/audio';
import { AudioFeedbackUseCaseDecorator } from '../../src/application/aspects';
import {
  STANDARD_MUSIC_TRACKS,
  STANDARD_SOUND_EFFECTS,
  type AudioResourceSource,
  type IAudioAssetCatalog,
  type IAudioOutputDriver,
  type IGameAudioEventListener,
  type IGameEventSoundPolicy,
  type IUseCase,
} from '../../src/application/ports';
import { MoveFailureReason, MoveOutcome } from '../../src/domain/engine';
import type { GameEvent } from '../../src/domain/rules/game-event';
import type { BaseGameState } from '../../src/domain/rules/game-state';
import { GameStatus } from '../../src/domain/rules/game-status';
import { LINES_EVENT_TYPES } from '../../src/domain/variants/hexa-lines';
import { CompositionRoot } from '../../src/infrastructure/CompositionRoot';

class RecordingAudioOutputDriver implements IAudioOutputDriver {
  public readonly playedEffects: AudioResourceSource[] = [];
  public readonly playedTracks: AudioResourceSource[] = [];
  public stopCount = 0;
  public pauseCount = 0;
  public resumeCount = 0;

  public playEffect(source: AudioResourceSource): void {
    this.playedEffects.push(source);
  }

  public playLoopingTrack(source: AudioResourceSource): void {
    this.playedTracks.push(source);
  }

  public stopTrack(): void {
    this.stopCount += 1;
  }

  public pauseTrack(): void {
    this.pauseCount += 1;
  }

  public resumeTrack(): void {
    this.resumeCount += 1;
  }
}

function fakeState(status: GameStatus = GameStatus.PLAYING): BaseGameState<unknown> {
  return {
    board: {} as BaseGameState<unknown>['board'],
    score: 0,
    moveCount: 1,
    status,
  };
}

describe('SOLID Audio Subsystem', () => {
  describe('AudioCatalog', () => {
    it('should_register_and_resolve_sfx_and_music_sources_when_queried', () => {
      // Arrange
      const catalog: IAudioAssetCatalog = new AudioCatalog({
        sfx: { [STANDARD_SOUND_EFFECTS.UI_CONFIRM]: 'sfx/confirm.mp3' },
      });

      // Act
      catalog.registerSfx(STANDARD_SOUND_EFFECTS.PIECE_PLACE, 42);
      catalog.registerMusic(STANDARD_MUSIC_TRACKS.GAMEPLAY, 'music/gameplay.mp3');

      // Assert
      expect(catalog.resolveSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM)).toBe('sfx/confirm.mp3');
      expect(catalog.resolveSfx(STANDARD_SOUND_EFFECTS.PIECE_PLACE)).toBe(42);
      expect(catalog.resolveSfx('unknown.sfx')).toBeUndefined();
      expect(catalog.resolveMusic(STANDARD_MUSIC_TRACKS.GAMEPLAY)).toBe('music/gameplay.mp3');
      expect(catalog.resolveMusic('unknown.track')).toBeUndefined();
    });
  });

  describe('SoundEffectChannel', () => {
    it('should_dispatch_registered_effects_only_when_sfx_is_enabled', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        sfx: { [STANDARD_SOUND_EFFECTS.PIECE_PLACE]: 'sfx/place.wav' },
      });
      const channel = new SoundEffectChannel({ driver, catalog, initialEnabled: true });

      // Act
      channel.playSfx(STANDARD_SOUND_EFFECTS.PIECE_PLACE);
      channel.playSfx('unregistered.cue');
      channel.setEnabled(false);
      channel.playSfx(STANDARD_SOUND_EFFECTS.PIECE_PLACE);

      // Assert
      expect(channel.isSfxEnabled()).toBe(false);
      expect(driver.playedEffects).toEqual(['sfx/place.wav']);
    });
  });

  describe('MusicChannel', () => {
    it('should_stop_immediately_when_disabled_and_restart_active_track_when_reenabled', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        music: { [STANDARD_MUSIC_TRACKS.GAMEPLAY]: 'music/gameplay.mp3' },
      });
      const channel = new MusicChannel({ driver, catalog, initialEnabled: true });

      // Act
      channel.playMusic(STANDARD_MUSIC_TRACKS.GAMEPLAY);
      channel.setEnabled(false);
      channel.setEnabled(true);

      // Assert
      expect(channel.isMusicEnabled()).toBe(true);
      expect(driver.stopCount).toBe(1);
      expect(driver.playedTracks).toEqual(['music/gameplay.mp3', 'music/gameplay.mp3']);
    });

    it('should_pause_resume_and_stop_active_track_when_lifecycle_changes', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        music: { [STANDARD_MUSIC_TRACKS.MENU]: 'music/menu.mp3' },
      });
      const channel = new MusicChannel({ driver, catalog, initialEnabled: true });

      // Act
      channel.playMusic(STANDARD_MUSIC_TRACKS.MENU);
      channel.pauseMusic();
      channel.resumeMusic();
      channel.stopMusic();

      // Assert
      expect(driver.pauseCount).toBe(1);
      expect(driver.resumeCount).toBe(1);
      expect(driver.stopCount).toBe(1);
      expect(channel.getActiveTrackId()).toBeNull();
    });
  });

  describe('AudioManager Facade', () => {
    it('should_coordinate_settings_sfx_and_music_channels_through_segregated_ports', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        sfx: { [STANDARD_SOUND_EFFECTS.UI_CONFIRM]: 'sfx/confirm.wav' },
        music: { [STANDARD_MUSIC_TRACKS.MENU]: 'music/menu.mp3' },
      });
      const manager = new AudioManager({
        sfxChannel: new SoundEffectChannel({ driver, catalog }),
        musicChannel: new MusicChannel({ driver, catalog }),
      });

      // Act
      manager.playMusic(STANDARD_MUSIC_TRACKS.MENU);
      manager.setMusicEnabled(false);
      manager.setSfxEnabled(true);
      manager.playConfirmationSfx();

      // Assert
      expect(manager.isMusicEnabled()).toBe(false);
      expect(manager.isSfxEnabled()).toBe(true);
      expect(driver.stopCount).toBe(1);
      expect(driver.playedEffects).toEqual(['sfx/confirm.wav']);
    });
  });

  describe('GameEventSoundPolicy & GameAudioEventListener (OCP + Observer)', () => {
    it('should_emit_place_domain_event_and_victory_cues_when_move_succeeds_and_wins', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        sfx: {
          [STANDARD_SOUND_EFFECTS.PIECE_PLACE]: 'sfx/place.wav',
          [STANDARD_SOUND_EFFECTS.CLEAR]: 'sfx/clear.wav',
          [STANDARD_SOUND_EFFECTS.VICTORY]: 'sfx/victory.wav',
        },
      });
      const sfxChannel = new SoundEffectChannel({ driver, catalog });
      const policy = new CompositeGameEventSoundPolicy([
        new GameEventSoundMapPolicy({
          [LINES_EVENT_TYPES.LINES_CLEARED]: STANDARD_SOUND_EFFECTS.CLEAR,
        }),
      ]);
      const listener = new GameAudioEventListener({
        sfxPlayer: sfxChannel,
        eventSoundPolicy: policy,
      });
      const outcome = MoveOutcome.succeeded(fakeState(GameStatus.WON), [
        { type: LINES_EVENT_TYPES.LINES_CLEARED, payload: { count: 2 } },
      ]);

      // Act
      listener.onMoveOutcome(outcome);

      // Assert
      expect(driver.playedEffects).toEqual([
        'sfx/place.wav',
        'sfx/clear.wav',
        'sfx/victory.wav',
      ]);
    });

    it('should_emit_only_rejected_cue_when_move_outcome_is_rejected', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        sfx: {
          [STANDARD_SOUND_EFFECTS.MOVE_REJECTED]: 'sfx/error.wav',
          [STANDARD_SOUND_EFFECTS.PIECE_PLACE]: 'sfx/place.wav',
        },
      });
      const listener = new GameAudioEventListener({
        sfxPlayer: new SoundEffectChannel({ driver, catalog }),
        eventSoundPolicy: new CompositeGameEventSoundPolicy(),
      });
      const outcome = MoveOutcome.rejected(fakeState(), MoveFailureReason.invalidMove());

      // Act
      listener.onMoveOutcome(outcome);

      // Assert
      expect(driver.playedEffects).toEqual(['sfx/error.wav']);
    });

    it('should_support_custom_variant_event_sound_policy_without_modifying_listener', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        sfx: { 'custom.cascade': 'sfx/cascade.wav' },
      });
      const composite = new CompositeGameEventSoundPolicy();
      const customPolicy: IGameEventSoundPolicy = {
        supports: (eventType) => eventType === 'REGION_FILLED',
        resolveSounds: () => ['custom.cascade'],
      };
      composite.register(customPolicy);
      const listener = new GameAudioEventListener({
        sfxPlayer: new SoundEffectChannel({ driver, catalog }),
        eventSoundPolicy: composite,
      });

      // Act
      listener.onGameEvent({ type: 'REGION_FILLED' });

      // Assert
      expect(driver.playedEffects).toEqual(['sfx/cascade.wav']);
    });
  });

  describe('AudioFeedbackUseCaseDecorator (AOP)', () => {
    it('should_notify_audio_listener_after_wrapped_use_case_resolves', async () => {
      // Arrange
      const expectedOutcome = MoveOutcome.succeeded(fakeState(GameStatus.LOST), []);
      const innerUseCase: IUseCase<{ moveId: number }, MoveOutcome<BaseGameState<unknown>>> = {
        execute: async () => expectedOutcome,
      };
      const receivedOutcomes: MoveOutcome<BaseGameState<unknown>>[] = [];
      const audioListener: IGameAudioEventListener = {
        onMoveOutcome: (outcome) => {
          receivedOutcomes.push(outcome);
        },
        onGameEvent: (_event: GameEvent) => undefined,
      };
      const decorated = new AudioFeedbackUseCaseDecorator({
        inner: innerUseCase,
        audioListener,
      });

      // Act
      const result = await decorated.execute({ moveId: 1 });

      // Assert
      expect(result).toBe(expectedOutcome);
      expect(receivedOutcomes).toEqual([expectedOutcome]);
    });
  });

  describe('SilentAudioOutputDriver (LSP)', () => {
    it('should_execute_all_driver_operations_without_throwing', () => {
      // Arrange
      const driver: IAudioOutputDriver = new SilentAudioOutputDriver();

      // Act & Assert
      expect(() => {
        driver.playEffect('sfx/test.wav');
        driver.playLoopingTrack('music/test.mp3');
        driver.pauseTrack();
        driver.resumeTrack();
        driver.stopTrack();
      }).not.toThrow();
    });
  });

  describe('CompositionRoot Audio Wiring', () => {
    it('should_wire_audio_facade_catalog_and_event_listener_with_injected_driver', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        sfx: {
          [STANDARD_SOUND_EFFECTS.PIECE_PLACE]: 'sfx/place.wav',
          [STANDARD_SOUND_EFFECTS.CLEAR]: 'sfx/clear.wav',
          [STANDARD_SOUND_EFFECTS.UI_CONFIRM]: 'sfx/confirm.wav',
        },
      });
      const root = new CompositionRoot(undefined, undefined, undefined, {
        audioOutputDriver: driver,
        audioCatalog: catalog,
      });

      // Act
      root.audioEngine.playConfirmationSfx();
      root.gameAudioListener.onMoveOutcome(
        MoveOutcome.succeeded(fakeState(), [{ type: LINES_EVENT_TYPES.LINES_CLEARED }]),
      );

      // Assert
      expect(driver.playedEffects).toEqual(['sfx/confirm.wav', 'sfx/place.wav', 'sfx/clear.wav']);
    });
  });
});
