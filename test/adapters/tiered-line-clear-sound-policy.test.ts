import { TieredLineClearSoundPolicy } from '../../src/adapters/audio';
import { STANDARD_SOUND_EFFECTS } from '../../src/application/ports';
import { UI_SOUND_EFFECTS } from '../../src/infrastructure/audio';

describe('TieredLineClearSoundPolicy', () => {
  const policy = new TieredLineClearSoundPolicy({
    eventType: 'LINES_CLEARED',
    singleClearSoundId: STANDARD_SOUND_EFFECTS.CLEAR,
    comboSoundId: STANDARD_SOUND_EFFECTS.COMBO,
    superComboSoundId: UI_SOUND_EFFECTS.COMBO_SUPER,
    megaComboSoundId: UI_SOUND_EFFECTS.COMBO_MEGA,
  });

  it('plays single clear for 1 line with no streak', () => {
    expect(
      policy.resolveSounds({
        type: 'LINES_CLEARED',
        payload: { linesCleared: 1, streak: 1 },
      }),
    ).toEqual([STANDARD_SOUND_EFFECTS.CLEAR]);
  });

  it('escalates through combo, super combo, and mega combo by linesCleared or streak', () => {
    expect(
      policy.resolveSounds({
        type: 'LINES_CLEARED',
        payload: { linesCleared: 2, streak: 1 },
      }),
    ).toEqual([STANDARD_SOUND_EFFECTS.COMBO]);

    expect(
      policy.resolveSounds({
        type: 'LINES_CLEARED',
        payload: { linesCleared: 1, streak: 3 },
      }),
    ).toEqual([UI_SOUND_EFFECTS.COMBO_SUPER]);

    expect(
      policy.resolveSounds({
        type: 'LINES_CLEARED',
        payload: { linesCleared: 4, streak: 2 },
      }),
    ).toEqual([UI_SOUND_EFFECTS.COMBO_MEGA]);
  });

  it('ignores unsupported event types', () => {
    expect(policy.supports('TRAY_REFILLED')).toBe(false);
    expect(policy.resolveSounds({ type: 'TRAY_REFILLED' })).toEqual([]);
  });
});
