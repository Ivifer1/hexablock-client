import { createElement, type ReactNode } from 'react';
import { Pressable as mockRNPressable, View as mockRNView } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import {
  BoardSurfaceCard,
  GameBoardView,
  PolygonCellShapeRenderer,
  type CellVisualSurface,
  type IBoardOverlayRenderer,
  type ICellContentRenderer,
  type ICellShapeRenderer,
} from '../../../src/infrastructure/board';
import { BoardRendererMother } from '../../_support/board/board-renderer-test-api';

const mockCreateElement = createElement;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({
    children,
    testID,
    viewBox,
  }: {
    readonly children?: ReactNode;
    readonly testID?: string;
    readonly viewBox?: string;
  }) =>
    mockCreateElement(
      mockRNView,
      { testID: testID ?? 'svg-root', accessibilityHint: viewBox },
      children,
    ),
  G: ({
    children,
    testID,
    onPress,
    accessibilityLabel,
  }: {
    readonly children?: ReactNode;
    readonly testID?: string;
    readonly onPress?: () => void;
    readonly accessibilityLabel?: string;
  }) => {
    if (onPress) {
      return mockCreateElement(
        mockRNPressable,
        { testID, onPress, accessibilityLabel },
        children,
      );
    }
    return mockCreateElement(mockRNView, { testID, accessibilityLabel }, children);
  },
  Path: ({
    testID,
    d,
    fill,
    stroke,
  }: {
    readonly testID?: string;
    readonly d?: string;
    readonly fill?: string;
    readonly stroke?: string;
  }) =>
    mockCreateElement(mockRNView, {
      testID,
      accessibilityLabel: `${fill ?? ''}|${stroke ?? ''}|${d ?? ''}`,
    }),
  Polygon: ({
    testID,
    points,
    fill,
  }: {
    readonly testID?: string;
    readonly points?: string;
    readonly fill?: string;
  }) =>
    mockCreateElement(mockRNView, {
      testID,
      accessibilityLabel: `${fill ?? ''}|${points ?? ''}`,
    }),
  Circle: ({ testID }: { readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID }),
}));

describe('GameBoardView & BoardCellView UI (TAB-01 / TAB-03 / SUI-09)', () => {
  it('should_render_all_hex_cells_and_forward_cell_press_when_given_hex_board_view', async () => {
    // Given (Arrange)
    const boardView = BoardRendererMother.hexViewRadius2();
    const pressedCoords: string[] = [];

    // When (Act)
    const { getByTestId, getByLabelText } = await render(
      <GameBoardView
        board={boardView}
        width={300}
        height={300}
        onCellPress={(coordKey) => pressedCoords.push(coordKey)}
      />,
    );
    fireEvent.press(getByTestId('board-cell-0,0'));

    // Then (Assert)
    expect(getByLabelText('game.board')).toBeTruthy();
    expect(getByTestId('board-cell-shape-0,0')).toBeTruthy();
    expect(getByTestId('board-cell-content-0,0')).toBeTruthy();
    expect(pressedCoords).toEqual(['0,0']);
  });

  it('should_render_triangular_board_with_same_component_when_given_triangle_board_view', async () => {
    // Given (Arrange)
    const triangleView = BoardRendererMother.triangleView();
    const sharpRenderer = new PolygonCellShapeRenderer({ cornerRadiusRatio: 0 });

    // When (Act)
    const { getByTestId } = await render(
      <GameBoardView
        board={triangleView}
        width={280}
        height={280}
        shapeRenderer={sharpRenderer}
      />,
    );

    // Then (Assert)
    const coreShape = getByTestId('board-cell-shape-T:0,0');
    const pointsPart = String(coreShape.props.accessibilityLabel).split('|')[1];
    expect(pointsPart.trim().split(' ')).toHaveLength(3);
    expect(getByTestId('board-cell-content-T:0,0')).toBeTruthy();
  });

  it('should_delegate_cell_shape_and_content_rendering_to_injected_strategies', async () => {
    // Given (Arrange)
    const boardView = BoardRendererMother.hexViewRadius2();
    const customShapeRenderer: ICellShapeRenderer = {
      renderShape: ({ cell }) =>
        mockCreateElement(mockRNView, { testID: `custom-shape-${cell.coordKey}` }),
    };
    const customContentRenderer: ICellContentRenderer<string> = {
      renderContent: ({ cell }) =>
        cell.visual
          ? mockCreateElement(mockRNView, {
              testID: `custom-content-${cell.coordKey}-${cell.visual}`,
            })
          : null,
    };

    // When (Act)
    const { getByTestId, queryByTestId } = await render(
      <GameBoardView
        board={boardView}
        width={300}
        height={300}
        shapeRenderer={customShapeRenderer}
        contentRenderer={customContentRenderer}
      />,
    );

    // Then (Assert)
    expect(getByTestId('custom-shape-0,0')).toBeTruthy();
    expect(getByTestId('custom-content-0,0-cyan')).toBeTruthy();
    expect(getByTestId('custom-content-1,0-emerald')).toBeTruthy();
    expect(queryByTestId('board-cell-shape-0,0')).toBeNull();
  });

  it('should_omit_empty_center_dots_by_default_and_allow_opt_in', async () => {
    // Given (Arrange)
    const boardView = BoardRendererMother.hexViewRadius2();
    const withDotsRenderer = new PolygonCellShapeRenderer({ showEmptyCenterDot: true });

    // When (Act)
    const defaultRender = await render(
      <GameBoardView board={boardView} width={300} height={300} />,
    );
    const optedInRender = await render(
      <GameBoardView
        board={boardView}
        width={300}
        height={300}
        shapeRenderer={withDotsRenderer}
      />,
    );

    // Then (Assert)
    expect(defaultRender.queryByTestId('board-cell-empty-dot-0,0')).toBeNull();
    expect(defaultRender.queryByTestId('board-cell-empty-dot-0,1')).toBeNull();
    expect(optedInRender.queryByTestId('board-cell-empty-dot-0,0')).toBeNull();
    expect(optedInRender.getByTestId('board-cell-empty-dot-0,1')).toBeTruthy();
  });

  it('should_apply_per_cell_visual_surface_colors_and_line_glow_highlight', async () => {
    // Given (Arrange)
    const baseView = BoardRendererMother.hexViewRadius2();
    const styledView = {
      ...baseView,
      cells: baseView.cells.map((cell) => {
        if (cell.coordKey === '0,0') {
          const visual: CellVisualSurface = { fill: '#D97706', stroke: '#B45309' };
          return { ...cell, visual };
        }
        if (cell.coordKey === '1,0') {
          const visual: CellVisualSurface = { fill: '#0891B2', stroke: '#48C7E4' };
          return { ...cell, visual, highlight: 'line-glow' as const };
        }
        return { ...cell, visual: undefined };
      }),
    };

    // When (Act)
    const { getByTestId } = await render(
      <GameBoardView board={styledView} accentColor="#0891B2" width={300} height={300} />,
    );

    // Then (Assert)
    const amberShape = getByTestId('board-cell-shape-0,0');
    expect(String(amberShape.props.accessibilityLabel)).toContain('#D97706|#B45309|');

    const glowShape = getByTestId('board-cell-shape-1,0');
    expect(String(glowShape.props.accessibilityLabel)).toContain('#0891B2|#0891B2|');
  });

  it('should_render_background_and_foreground_svg_overlays_when_provided', async () => {
    // Given (Arrange)
    const boardView = BoardRendererMother.hexViewRadius2();
    const backgroundOverlay: IBoardOverlayRenderer<string> = {
      renderOverlay: ({ board }) =>
        mockCreateElement(mockRNView, { testID: `bg-overlay-${board.cellCount}` }),
    };
    const foregroundOverlay: IBoardOverlayRenderer<string> = {
      renderOverlay: ({ accentColor }) =>
        mockCreateElement(mockRNView, { testID: `fg-overlay-${accentColor}` }),
    };

    // When (Act)
    const { getByTestId } = await render(
      <GameBoardView
        board={boardView}
        accentColor="#059669"
        width={300}
        height={300}
        backgroundOverlay={backgroundOverlay}
        foregroundOverlay={foregroundOverlay}
      />,
    );

    // Then (Assert)
    expect(getByTestId('bg-overlay-19')).toBeTruthy();
    expect(getByTestId('fg-overlay-#059669')).toBeTruthy();
  });

  it('should_render_board_surface_card_with_optional_header_and_board_child', async () => {
    // Given (Arrange)
    const boardView = BoardRendererMother.hexViewRadius2();

    // When (Act)
    const { getByTestId, getByText } = await render(
      <BoardSurfaceCard
        accentColor="emerald"
        headerTitle="Tablero Hexagonal · 19 celdas"
        headerBadge="Cascada activa"
      >
        <GameBoardView board={boardView} width={300} height={300} />
      </BoardSurfaceCard>,
    );

    // Then (Assert)
    expect(getByTestId('board-surface-card')).toBeTruthy();
    expect(getByTestId('board-surface-card-header')).toBeTruthy();
    expect(getByTestId('board-surface-card-status-dot')).toBeTruthy();
    expect(getByText('Tablero Hexagonal · 19 celdas')).toBeTruthy();
    expect(getByText('Cascada activa')).toBeTruthy();
    expect(getByTestId('game-board-view')).toBeTruthy();
  });
});
