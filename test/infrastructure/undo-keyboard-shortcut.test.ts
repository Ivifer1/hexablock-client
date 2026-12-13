import {
  isUndoKeyboardShortcut,
  type UndoKeyboardEventLike,
} from '../../src/infrastructure/game/useUndoKeyboardShortcut';

function createKeyEvent(
  overrides: Partial<UndoKeyboardEventLike> = {},
): UndoKeyboardEventLike {
  return {
    key: 'z',
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    repeat: false,
    target: null,
    preventDefault: jest.fn(),
    ...overrides,
  };
}

describe('isUndoKeyboardShortcut (UC-003)', () => {
  it('should_match_cmd_z_and_ctrl_z_case_insensitively_when_pressed', () => {
    // Arrange
    const events = [
      createKeyEvent({ metaKey: true, key: 'z' }),
      createKeyEvent({ metaKey: true, key: 'Z' }),
      createKeyEvent({ ctrlKey: true, key: 'z' }),
      createKeyEvent({ ctrlKey: true, key: 'Z' }),
    ];

    // Act
    const matches = events.map((event) => isUndoKeyboardShortcut(event));

    // Assert
    expect(matches).toEqual([true, true, true, true]);
  });

  it('should_ignore_shortcut_when_redo_plain_alt_repeat_or_editable_target', () => {
    // Arrange
    const ignoredEvents = [
      createKeyEvent({ key: 'z' }),
      createKeyEvent({ metaKey: true, shiftKey: true }),
      createKeyEvent({ ctrlKey: true, shiftKey: true }),
      createKeyEvent({ ctrlKey: true, altKey: true }),
      createKeyEvent({ metaKey: true, key: 'y' }),
      createKeyEvent({ metaKey: true, repeat: true }),
      createKeyEvent({ metaKey: true, target: { tagName: 'INPUT' } }),
      createKeyEvent({ ctrlKey: true, target: { tagName: 'TEXTAREA' } }),
      createKeyEvent({ metaKey: true, target: { isContentEditable: true } }),
    ];

    // Act
    const matches = ignoredEvents.map((event) => isUndoKeyboardShortcut(event));

    // Assert
    expect(matches.every((matched) => matched === false)).toBe(true);
  });
});
