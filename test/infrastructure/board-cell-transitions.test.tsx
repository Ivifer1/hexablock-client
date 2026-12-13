import { act, render } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { useBoardCellTransitions } from '../../src/infrastructure/game/useBoardCellTransitions';

interface SampleCell {
  readonly key: string;
  readonly color: string | null;
}

const getKey = (c: SampleCell) => c.key;
const isOccupied = (c: SampleCell) => c.color !== null;
const getSig = (c: SampleCell) => c.color ?? '';

function Harness({
  cells,
  reduceMotion = false,
}: {
  readonly cells: readonly SampleCell[];
  readonly reduceMotion?: boolean;
}) {
  const { enteringCells, exitingCells } = useBoardCellTransitions({
    cells,
    getKey,
    isOccupied,
    getVisualSignature: getSig,
    enterDurationMs: 120,
    exitDurationMs: 160,
    reduceMotion,
  });
  return (
    <View>
      <Text testID="entering">{enteringCells.map((c) => c.key).join(',')}</Text>
      <Text testID="exiting">{exitingCells.map((c) => c.key).join(',')}</Text>
    </View>
  );
}

describe('useBoardCellTransitions', () => {
  it('should_track_entering_and_exiting_cells_across_place_remove_undo_and_redo', async () => {
    jest.useFakeTimers();
    try {
      // Given (Arrange): empty board
      const screen = await render(
        <Harness
          cells={[
            { key: '0,0', color: null },
            { key: '1,0', color: null },
          ]}
        />,
      );
      expect(screen.getByTestId('entering').props.children).toBe('');
      expect(screen.getByTestId('exiting').props.children).toBe('');

      // When (Act): place piece at (0,0)
      await screen.rerender(
        <Harness
          cells={[
            { key: '0,0', color: 'cyan' },
            { key: '1,0', color: null },
          ]}
        />,
      );
      expect(screen.getByTestId('entering').props.children).toBe('0,0');
      expect(screen.getByTestId('exiting').props.children).toBe('');

      // Settle enter timer
      await act(async () => {
        jest.advanceTimersByTime(150);
      });
      expect(screen.getByTestId('entering').props.children).toBe('');

      // When (Act): remove piece / undo placement -> cell exits
      await screen.rerender(
        <Harness
          cells={[
            { key: '0,0', color: null },
            { key: '1,0', color: null },
          ]}
        />,
      );
      expect(screen.getByTestId('entering').props.children).toBe('');
      expect(screen.getByTestId('exiting').props.children).toBe('0,0');

      // Settle exit timer
      await act(async () => {
        jest.advanceTimersByTime(190);
      });
      expect(screen.getByTestId('exiting').props.children).toBe('');

      // When (Act): redo placement -> cell enters again
      await screen.rerender(
        <Harness
          cells={[
            { key: '0,0', color: 'cyan' },
            { key: '1,0', color: null },
          ]}
        />,
      );
      // Assert
      expect(screen.getByTestId('entering').props.children).toBe('0,0');
      expect(screen.getByTestId('exiting').props.children).toBe('');
    } finally {
      jest.useRealTimers();
    }
  });

  it('should_skip_overlays_when_reduce_motion_is_enabled', async () => {
    // Arrange
    const screen = await render(
      <Harness cells={[{ key: '0,0', color: 'cyan' }]} reduceMotion />,
    );

    // Act
    await screen.rerender(
      <Harness cells={[{ key: '0,0', color: null }]} reduceMotion />,
    );

    // Assert
    expect(screen.getByTestId('entering').props.children).toBe('');
    expect(screen.getByTestId('exiting').props.children).toBe('');
  });
});
