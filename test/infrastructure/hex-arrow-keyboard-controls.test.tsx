import { act, render } from '@testing-library/react-native';
import { HexDirection } from '../../src/domain/topology/hex-direction';
import {
  DEFAULT_ARROW_CHORD_WINDOW_MS,
  resolveArrowChordDirection,
  useHexArrowKeyboardControls,
  type ArrowKey,
} from '../../src/infrastructure/game/useHexArrowKeyboardControls';

function TestHost({
  enabled,
  onSlide,
}: {
  readonly enabled: boolean;
  readonly onSlide: (direction: HexDirection) => void;
}) {
  useHexArrowKeyboardControls({ enabled, onSlide });
  return null;
}

describe('resolveArrowChordDirection & useHexArrowKeyboardControls (FR-019)', () => {
  it('should_map_all_six_arrow_and_diagonal_chord_combinations_when_resolving_directions', () => {
    // Arrange
    const validChords: [ArrowKey[], HexDirection][] = [
      [['ArrowRight'], HexDirection.EAST],
      [['ArrowLeft'], HexDirection.WEST],
      [['ArrowRight', 'ArrowDown'], HexDirection.SOUTHEAST],
      [['ArrowLeft', 'ArrowUp'], HexDirection.NORTHWEST],
      [['ArrowRight', 'ArrowUp'], HexDirection.NORTHEAST],
      [['ArrowLeft', 'ArrowDown'], HexDirection.SOUTHWEST],
    ];
    const invalidChords: ArrowKey[][] = [
      ['ArrowUp'],
      ['ArrowDown'],
      ['ArrowLeft', 'ArrowRight'],
      ['ArrowUp', 'ArrowDown'],
    ];

    // Act
    const validResults = validChords.map(([keys]) => resolveArrowChordDirection(new Set(keys)));
    const invalidResults = invalidChords.map((keys) => resolveArrowChordDirection(new Set(keys)));

    // Assert
    expect(validResults).toEqual(validChords.map(([, expected]) => expected));
    expect(invalidResults).toEqual([null, null, null, null]);
  });

  it('should_trigger_diagonal_chords_and_single_taps_when_using_keyboard_controls', async () => {
    // Arrange
    jest.useFakeTimers();
    const keydownListeners = new Set<(event: unknown) => void>();
    const keyupListeners = new Set<(event: unknown) => void>();
    const originalWindow = (globalThis as { window?: unknown }).window;
    const mockWindow = {
      ...(typeof originalWindow === 'object' && originalWindow !== null ? originalWindow : {}),
      addEventListener: jest.fn((type: string, cb: (event: unknown) => void) => {
        if (type === 'keydown') keydownListeners.add(cb);
        if (type === 'keyup') keyupListeners.add(cb);
      }),
      removeEventListener: jest.fn((type: string, cb: (event: unknown) => void) => {
        if (type === 'keydown') keydownListeners.delete(cb);
        if (type === 'keyup') keyupListeners.delete(cb);
      }),
    };
    Object.defineProperty(globalThis, 'window', {
      value: mockWindow,
      configurable: true,
      writable: true,
    });

    const fireKey = (type: 'keydown' | 'keyup', key: ArrowKey) => {
      const event = { key, preventDefault: jest.fn() };
      const set = type === 'keydown' ? keydownListeners : keyupListeners;
      set.forEach((cb) => cb(event));
      return event;
    };

    try {
      const slides: HexDirection[] = [];
      await render(<TestHost enabled onSlide={(dir) => slides.push(dir)} />);

      // Act: 1. Diagonal chord (→ then ↓ within grace window): fires ONLY SOUTHEAST
      await act(async () => {
        fireKey('keydown', 'ArrowRight');
        jest.advanceTimersByTime(20);
        fireKey('keydown', 'ArrowDown');
        fireKey('keyup', 'ArrowDown');
        fireKey('keyup', 'ArrowRight');
        jest.advanceTimersByTime(DEFAULT_ARROW_CHORD_WINDOW_MS);
      });
      expect(slides).toEqual([HexDirection.SOUTHEAST]);

      // 2. Diagonal chord (↑ then ←): fires ONLY NORTHWEST
      await act(async () => {
        fireKey('keydown', 'ArrowUp');
        fireKey('keydown', 'ArrowLeft');
        fireKey('keyup', 'ArrowLeft');
        fireKey('keyup', 'ArrowUp');
      });
      expect(slides).toEqual([HexDirection.SOUTHEAST, HexDirection.NORTHWEST]);

      // 3. Diagonal chords (→ + ↑) and (← + ↓)
      await act(async () => {
        fireKey('keydown', 'ArrowRight');
        fireKey('keydown', 'ArrowUp');
        fireKey('keyup', 'ArrowRight');
        fireKey('keyup', 'ArrowUp');

        fireKey('keydown', 'ArrowLeft');
        fireKey('keydown', 'ArrowDown');
        fireKey('keyup', 'ArrowLeft');
        fireKey('keyup', 'ArrowDown');
      });
      expect(slides).toEqual([
        HexDirection.SOUTHEAST,
        HexDirection.NORTHWEST,
        HexDirection.NORTHEAST,
        HexDirection.SOUTHWEST,
      ]);

      // 4. Quick tap ← (released before chord window): fires WEST immediately
      await act(async () => {
        fireKey('keydown', 'ArrowLeft');
        fireKey('keyup', 'ArrowLeft');
      });
      expect(slides[4]).toBe(HexDirection.WEST);

      // 5. Held → past chord window: fires EAST once
      await act(async () => {
        fireKey('keydown', 'ArrowRight');
        jest.advanceTimersByTime(DEFAULT_ARROW_CHORD_WINDOW_MS);
        fireKey('keyup', 'ArrowRight');
      });
      // Assert
      expect(slides[5]).toBe(HexDirection.EAST);
      expect(slides).toHaveLength(6);
    } finally {
      Object.defineProperty(globalThis, 'window', {
        value: originalWindow,
        configurable: true,
        writable: true,
      });
      jest.useRealTimers();
    }
  });
});
