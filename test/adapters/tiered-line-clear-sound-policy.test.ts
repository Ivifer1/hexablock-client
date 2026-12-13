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

  it('should_play_single_clear_sound_when_one_line_is_cleared_without_streak', () => {
    // Arrange
    const event = {
      type: 'LINES_CLEARED',
      payload: { linesCleared: 1, streak: 1 },
    };

    // Act
    const sounds = policy.resolveSounds(event);

    // Assert
    expect(sounds).toEqual([STANDARD_SOUND_EFFECTS.CLEAR]);
  });

  it('should_escalate_combo_sounds_when_lines_cleared_or_streak_increases', () => {
    // Arrange
    const comboEvent = { type: 'LINES_CLEARED', payload: { linesCleared: 2, streak: 1 } };
    const superEvent = { type: 'LINES_CLEARED', payload: { linesCleared: 1, streak: 3 } };
    const megaEvent = { type: 'LINES_CLEARED', payload: { linesCleared: 4, streak: 2 } };

    // Act
    const comboSounds = policy.resolveSounds(comboEvent);
    const superSounds = policy.resolveSounds(superEvent);
    const megaSounds = policy.resolveSounds(megaEvent);

    // Assert
    expect(comboSounds).toEqual([STANDARD_SOUND_EFFECTS.COMBO]);
    expect(superSounds).toEqual([UI_SOUND_EFFECTS.COMBO_SUPER]);
    expect(megaSounds).toEqual([UI_SOUND_EFFECTS.COMBO_MEGA]);
  });

  it('should_ignore_event_when_event_type_is_unsupported', () => {
    // Arrange
    const event = { type: 'TRAY_REFILLED' };

    // Act
    const supported = policy.supports(event.type);
    const sounds = policy.resolveSounds(event);

    // Assert
    expect(supported).toBe(false);
    expect(sounds).toEqual([]);
  });
});
