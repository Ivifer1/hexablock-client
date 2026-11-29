import { createElement, type ReactNode } from 'react';
import { Text as mockRNText, View as mockRNView } from 'react-native';
import { render } from '@testing-library/react-native';
import type { BoardViewDTO } from '../../../src/application/value-objects/board-view.dto';
import {
  ConnectedPieceOverlayRenderer,
  GameBoardView,
  NumericTileContentRenderer,
  SolidTileContentRenderer,
  StackedTileContentRenderer,
  createNumericTileVisual,
  type ConnectedCellVisual,
  type NumericTileVisual,
  type SolidTileVisual,
  type StackedTileVisual,
} from '../../../src/infrastructure/board';
import { BoardRendererMother } from '../../_support/board/board-renderer-test-api';

const mockCreateElement = createElement;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({ children, testID }: { readonly children?: ReactNode; readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID: testID ?? 'svg-root' }, children),
  G: ({ children, testID }: { readonly children?: ReactNode; readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID }, children),
  Path: ({ testID, fill }: { readonly testID?: string; readonly fill?: string }) =>
    mockCreateElement(mockRNView, { testID, accessibilityLabel: fill }),
  Polygon: ({ testID, fill }: { readonly testID?: string; readonly fill?: string }) =>
    mockCreateElement(mockRNView, { testID, accessibilityLabel: fill }),
  Circle: ({ testID, fill }: { readonly testID?: string; readonly fill?: string }) =>
    mockCreateElement(mockRNView, { testID, accessibilityLabel: fill }),
  Line: ({
    testID,
    stroke,
  }: {
    readonly testID?: string;
    readonly stroke?: string;
  }) => mockCreateElement(mockRNView, { testID, accessibilityLabel: stroke }),
  Text: ({
    testID,
    children,
  }: {
    readonly testID?: string;
    readonly children?: ReactNode;
  }) => mockCreateElement(mockRNText, { testID }, children),
}));

describe('Board 2D Flat Content & Overlay Renderers (Stitch 09a–09d)', () => {
  it('should_render_solid_tile_center_pip_only_for_occupied_cells', async () => {
    // Given (Arrange)
    const base = BoardRendererMother.hexViewRadius2();
    const board: BoardViewDTO<SolidTileVisual> = {
      ...base,
      cells: base.cells.map((cell) =>
        cell.coordKey === '0,0'
          ? {
              ...cell,
              occupied: true,
              cellState: 'occupied',
              visual: { fill: '#0891B2', stroke: '#48C7E4' },
            }
          : { ...cell, occupied: false, cellState: 'empty', visual: undefined },
      ),
    };

    // When (Act)
    const { getByTestId, queryByTestId } = await render(
      <GameBoardView
        board={board}
        width={300}
        height={300}
        contentRenderer={new SolidTileContentRenderer()}
      />,
    );

    // Then (Assert)
    expect(getByTestId('board-cell-shape-0,0').props.accessibilityLabel).toBe('#0891B2');
    expect(getByTestId('board-cell-solid-dot-0,0')).toBeTruthy();
    expect(queryByTestId('board-cell-solid-dot-1,0')).toBeNull();
  });

  it('should_render_numeric_tiles_with_power_of_two_palette_and_centered_labels', async () => {
    // Given (Arrange)
    const base = BoardRendererMother.hexViewRadius2();
    const board: BoardViewDTO<NumericTileVisual> = {
      ...base,
      cells: base.cells.map((cell) => {
        if (cell.coordKey === '0,0') {
          return {
            ...cell,
            occupied: true,
            cellState: 'occupied',
            visual: createNumericTileVisual(512),
          };
        }
        if (cell.coordKey === '1,0') {
          return {
            ...cell,
            occupied: true,
            cellState: 'occupied',
            visual: createNumericTileVisual(16),
          };
        }
        return { ...cell, occupied: false, cellState: 'empty', visual: undefined };
      }),
    };

    // When (Act)
    const { getByTestId, getByText, queryByTestId } = await render(
      <GameBoardView
        board={board}
        width={300}
        height={300}
        contentRenderer={new NumericTileContentRenderer()}
      />,
    );

    // Then (Assert)
    expect(getByTestId('board-cell-shape-0,0').props.accessibilityLabel).toBe('#EAB308');
    expect(getByTestId('board-cell-shape-1,0').props.accessibilityLabel).toBe('#0D9488');
    expect(getByText('512')).toBeTruthy();
    expect(getByText('16')).toBeTruthy();
    expect(queryByTestId('board-cell-numeric-0,1')).toBeNull();
  });

  it('should_render_stacked_polygon_layers_capped_at_max_visible_and_count_badge', async () => {
    // Given (Arrange)
    const base = BoardRendererMother.hexViewRadius2();
    const board: BoardViewDTO<StackedTileVisual> = {
      ...base,
      cells: base.cells.map((cell) =>
        cell.coordKey === '0,0'
          ? {
              ...cell,
              occupied: true,
              cellState: 'occupied',
              visual: { count: 7, topFill: '#8B5CF6' },
            }
          : { ...cell, occupied: false, cellState: 'empty', visual: undefined },
      ),
    };

    // When (Act)
    const { getByTestId, queryByTestId, getByText } = await render(
      <GameBoardView
        board={board}
        width={300}
        height={300}
        contentRenderer={new StackedTileContentRenderer({ maxVisibleLayers: 4 })}
      />,
    );

    // Then (Assert)
    expect(getByTestId('board-cell-stack-0,0')).toBeTruthy();
    expect(getByTestId('board-cell-stack-layer-0,0-0')).toBeTruthy();
    expect(getByTestId('board-cell-stack-layer-0,0-3')).toBeTruthy();
    expect(queryByTestId('board-cell-stack-layer-0,0-4')).toBeNull();
    expect(getByTestId('board-cell-stack-badge-0,0')).toBeTruthy();
    expect(getByText('7')).toBeTruthy();
  });

  it('should_connect_adjacent_cells_of_same_piece_and_skip_non_adjacent_cells', async () => {
    // Given (Arrange): (0,0) and (1,0) are adjacent in piece A; (-2,0) is far away in piece A
    const base = BoardRendererMother.hexViewRadius2();
    const board: BoardViewDTO<ConnectedCellVisual> = {
      ...base,
      cells: base.cells.map((cell) => {
        if (cell.coordKey === '0,0' || cell.coordKey === '1,0' || cell.coordKey === '-2,0') {
          return {
            ...cell,
            occupied: true,
            cellState: 'occupied',
            visual: {
              pieceId: 'piece-amber',
              fill: '#D97706',
              stroke: '#B45309',
              linkColor: '#FEF3C7',
            },
          };
        }
        return { ...cell, occupied: false, cellState: 'empty', visual: undefined };
      }),
    };

    // When (Act)
    const { getByTestId, queryByTestId } = await render(
      <GameBoardView
        board={board}
        width={300}
        height={300}
        foregroundOverlay={new ConnectedPieceOverlayRenderer()}
      />,
    );

    // Then (Assert)
    expect(getByTestId('board-connected-pieces-overlay')).toBeTruthy();
    expect(getByTestId('board-piece-node-piece-amber-0,0')).toBeTruthy();
    expect(getByTestId('board-piece-node-piece-amber-1,0')).toBeTruthy();

    const hasAdjacentLink =
      queryByTestId('board-piece-link-piece-amber-0,0-1,0') !== null ||
      queryByTestId('board-piece-link-piece-amber-1,0-0,0') !== null;
    expect(hasAdjacentLink).toBe(true);

    expect(queryByTestId('board-piece-link-piece-amber-0,0--2,0')).toBeNull();
    expect(queryByTestId('board-piece-link-piece-amber--2,0-0,0')).toBeNull();
  });
});
