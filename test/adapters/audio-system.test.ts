import {
  AudioCatalog,
  AudioManager,
  CompositeGameEventSoundPolicy,
  GameAudioEventListener,
  GameEventSoundMapPolicy,
  MapScreenMusicPolicy,
  MusicChannel,
  RelicEventSoundPolicy,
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

    it('should_restart_track_on_resume_when_music_was_toggled_off_and_on_while_paused', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        music: { [STANDARD_MUSIC_TRACKS.GAMEPLAY]: 'music/gameplay.mp3' },
      });
      const channel = new MusicChannel({ driver, catalog, initialEnabled: true });

      // Act: playing -> pause -> disable -> re-enable -> resume
      channel.playMusic(STANDARD_MUSIC_TRACKS.GAMEPLAY);
      channel.pauseMusic();
      channel.setEnabled(false);
      channel.setEnabled(true);
      channel.resumeMusic();

      // Assert: driver must restart the looping track instead of calling resumeTrack() on a stopped driver
      expect(driver.stopCount).toBe(1);
      expect(driver.resumeCount).toBe(0);
      expect(driver.playedTracks).toEqual(['music/gameplay.mp3', 'music/gameplay.mp3']);
    });

    it('should_start_track_on_resume_when_started_disabled_and_enabled_while_paused', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        music: { [STANDARD_MUSIC_TRACKS.GAMEPLAY]: 'music/gameplay.mp3' },
      });
      const channel = new MusicChannel({ driver, catalog, initialEnabled: false });

      // Act: enter gameplay muted -> pause -> enable music -> resume
      channel.playMusic(STANDARD_MUSIC_TRACKS.GAMEPLAY);
      channel.pauseMusic();
      channel.setEnabled(true);
      channel.resumeMusic();

      // Assert
      expect(driver.resumeCount).toBe(0);
      expect(driver.playedTracks).toEqual(['music/gameplay.mp3']);
    });

    it('should_not_restart_track_when_same_track_is_already_playing_and_should_switch_on_new_track', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const catalog = new AudioCatalog({
        music: {
          [STANDARD_MUSIC_TRACKS.MENU]: 'music/menu.m4a',
          'music.relic': 'music/relic.m4a',
        },
      });
      const channel = new MusicChannel({ driver, catalog, initialEnabled: true });

      // Act
      channel.playMusic(STANDARD_MUSIC_TRACKS.MENU);
      channel.playMusic(STANDARD_MUSIC_TRACKS.MENU);
      channel.playMusic('music.relic');

      // Assert
      expect(driver.playedTracks).toEqual(['music/menu.m4a', 'music/relic.m4a']);
      expect(channel.getActiveTrackId()).toBe('music.relic');
    });
  });

  describe('MapScreenMusicPolicy (Strategy / OCP)', () => {
    it('should_resolve_configured_routes_fallback_and_registered_extensions', () => {
      // Arrange
      const policy = new MapScreenMusicPolicy({
        routes: {
          HOME: STANDARD_MUSIC_TRACKS.MENU,
          GAME: STANDARD_MUSIC_TRACKS.GAMEPLAY,
          ROGUELIKE: 'music.relic',
          SILENT_CUTSCENE: null,
        },
        fallbackTrackId: STANDARD_MUSIC_TRACKS.MENU,
      });

      // Act
      policy.registerRoute('HEX_FILL', 'music.hex-fill');

      // Assert
      expect(policy.resolveTrack('HOME')).toBe(STANDARD_MUSIC_TRACKS.MENU);
      expect(policy.resolveTrack('GAME')).toBe(STANDARD_MUSIC_TRACKS.GAMEPLAY);
      expect(policy.resolveTrack('ROGUELIKE')).toBe('music.relic');
      expect(policy.resolveTrack('SILENT_CUTSCENE')).toBeNull();
      expect(policy.resolveTrack('UNKNOWN_SCREEN')).toBe(STANDARD_MUSIC_TRACKS.MENU);
      expect(policy.resolveTrack('HEX_FILL')).toBe('music.hex-fill');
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

    it('should_map_hexa_relic_events_to_clear_combo_and_victory_cues', () => {
      // Arrange
      const policy = new RelicEventSoundPolicy();

      // Act & Assert
      expect(
        policy.resolveSounds({ type: 'HEXA_RELIC_HAND_PLAYED', payload: { patternKey: 'SINGLE' } }),
      ).toEqual([STANDARD_SOUND_EFFECTS.CLEAR]);
      expect(
        policy.resolveSounds({ type: 'HEXA_RELIC_HAND_PLAYED', payload: { patternKey: 'TRIANGLE' } }),
      ).toEqual([STANDARD_SOUND_EFFECTS.COMBO]);
      expect(policy.resolveSounds({ type: 'HEXA_RELIC_ROUND_CLEARED' })).toEqual([
        STANDARD_SOUND_EFFECTS.VICTORY,
      ]);
      expect(policy.resolveSounds({ type: 'HEXA_RELIC_POWERUP_USED' })).toEqual([
        STANDARD_SOUND_EFFECTS.UI_CONFIRM,
      ]);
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

    it('should_route_menu_gameplay_and_relic_to_distinct_registered_music_tracks', () => {
      // Arrange
      const driver = new RecordingAudioOutputDriver();
      const root = new CompositionRoot(undefined, undefined, undefined, {
        audioOutputDriver: driver,
      });

      // Act
      const menuTrack = root.screenMusicPolicy.resolveTrack('HOME');
      const gameplayTrack = root.screenMusicPolicy.resolveTrack('GAME');
      const relicTrack = root.screenMusicPolicy.resolveTrack('ROGUELIKE');
      if (menuTrack) root.musicPlayer.playMusic(menuTrack);
      if (gameplayTrack) root.musicPlayer.playMusic(gameplayTrack);
      if (relicTrack) root.musicPlayer.playMusic(relicTrack);

      // Assert
      expect(menuTrack).toBe(STANDARD_MUSIC_TRACKS.MENU);
      expect(gameplayTrack).toBe(STANDARD_MUSIC_TRACKS.GAMEPLAY);
      expect(relicTrack).toBe('music.relic');
      expect(relicTrack).not.toBe(gameplayTrack);
      expect(driver.playedTracks).toHaveLength(3);
      expect(new Set(driver.playedTracks).size).toBe(3);
    });
  });
});
