import {
  ExpoAudioOutputDriver,
  type ExpoAudioPlayerLike,
} from '../../../src/infrastructure/audio';

function createFakePlayer() {
  const calls: string[] = [];
  const player: ExpoAudioPlayerLike = {
    loop: false,
    play: () => {
      calls.push('play');
    },
    pause: () => {
      calls.push('pause');
    },
    seekTo: async (sec: number) => {
      calls.push(`seek:${sec}`);
    },
    remove: () => {
      calls.push('remove');
    },
  };
  return { player, calls };
}

describe('ExpoAudioOutputDriver', () => {
  it('should_cache_players_and_seek_to_zero_when_replaying_same_effect', async () => {
    // Given
    let createdCount = 0;
    const fake = createFakePlayer();
    const driver = new ExpoAudioOutputDriver({
      playerFactory: () => {
        createdCount += 1;
        return fake.player;
      },
    });

    // When
    driver.playEffect(101);
    driver.playEffect(101);
    await Promise.resolve();

    // Then
    expect(createdCount).toBe(1);
    expect(fake.player.volume).toBeCloseTo(1.0);
    expect(fake.calls).toEqual(['play', 'seek:0', 'play']);
  });

  it('should_control_looping_music_lifecycle_when_playing_pausing_resuming_and_stopping', () => {
    // Given
    const fake = createFakePlayer();
    const driver = new ExpoAudioOutputDriver({
      playerFactory: () => fake.player,
    });

    // When
    driver.playLoopingTrack(202);
    driver.pauseTrack();
    driver.resumeTrack();
    driver.stopTrack();

    // Then
    expect(fake.player.loop).toBe(true);
    expect(fake.player.volume).toBeCloseTo(0.22);
    expect(fake.calls).toEqual(['play', 'pause', 'play', 'pause', 'remove']);
  });

  it('should_degrade_safely_without_throwing_when_native_player_factory_returns_null', () => {
    // Given
    const driver = new ExpoAudioOutputDriver({
      playerFactory: () => null,
    });

    // When / Then
    expect(() => {
      driver.playEffect(101);
      driver.playLoopingTrack(202);
      driver.pauseTrack();
      driver.resumeTrack();
      driver.stopTrack();
    }).not.toThrow();
  });

  it('should_preload_sfx_players_once_and_configure_audio_mode_when_constructed', () => {
    // Given
    let createdCount = 0;
    let configured = false;
    const fake = createFakePlayer();
    const driver = new ExpoAudioOutputDriver({
      playerFactory: () => {
        createdCount += 1;
        return fake.player;
      },
      configureAudioMode: () => {
        configured = true;
      },
    });

    // When
    driver.preloadEffects([101, 101]);
    driver.playEffect(101);

    // Then
    expect(configured).toBe(true);
    expect(createdCount).toBe(1);
    expect(fake.player.volume).toBeCloseTo(1.0);
    expect(fake.calls).toEqual(['play']);
  });
});
