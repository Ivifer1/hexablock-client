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
  it('should_match_cmd_z_and_ctrl_z_case_insensitively', () => {
    expect(isUndoKeyboardShortcut(createKeyEvent({ metaKey: true, key: 'z' }))).toBe(true);
    expect(isUndoKeyboardShortcut(createKeyEvent({ metaKey: true, key: 'Z' }))).toBe(true);
    expect(isUndoKeyboardShortcut(createKeyEvent({ ctrlKey: true, key: 'z' }))).toBe(true);
    expect(isUndoKeyboardShortcut(createKeyEvent({ ctrlKey: true, key: 'Z' }))).toBe(true);
  });

  it('should_ignore_redo_plain_keys_alt_repeats_and_editable_targets', () => {
    // Plain key without Cmd/Ctrl
    expect(isUndoKeyboardShortcut(createKeyEvent({ key: 'z' }))).toBe(false);
    // Redo shortcuts (Shift+Cmd+Z / Shift+Ctrl+Z)
    expect(isUndoKeyboardShortcut(createKeyEvent({ metaKey: true, shiftKey: true }))).toBe(false);
    expect(isUndoKeyboardShortcut(createKeyEvent({ ctrlKey: true, shiftKey: true }))).toBe(false);
    // Alt modifier or wrong key or key repeat
    expect(isUndoKeyboardShortcut(createKeyEvent({ ctrlKey: true, altKey: true }))).toBe(false);
    expect(isUndoKeyboardShortcut(createKeyEvent({ metaKey: true, key: 'y' }))).toBe(false);
    expect(isUndoKeyboardShortcut(createKeyEvent({ metaKey: true, repeat: true }))).toBe(false);
    // Editable form targets
    expect(
      isUndoKeyboardShortcut(createKeyEvent({ metaKey: true, target: { tagName: 'INPUT' } })),
    ).toBe(false);
    expect(
      isUndoKeyboardShortcut(createKeyEvent({ ctrlKey: true, target: { tagName: 'TEXTAREA' } })),
    ).toBe(false);
    expect(
      isUndoKeyboardShortcut(
        createKeyEvent({ metaKey: true, target: { isContentEditable: true } }),
      ),
    ).toBe(false);
  });
});
