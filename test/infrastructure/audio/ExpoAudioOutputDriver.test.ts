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
  it('caches players per effect source and seeks to 0 before replaying', async () => {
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
    expect(fake.calls).toEqual(['play', 'seek:0', 'play']);
  });

  it('controls looping background music lifecycle (play, pause, resume, stop)', () => {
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
    expect(fake.calls).toEqual(['play', 'pause', 'play', 'pause', 'remove']);
  });

  it('degrades safely without throwing when native player factory returns null (LSP)', () => {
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
});
