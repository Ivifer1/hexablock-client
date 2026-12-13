import { createElement, type ReactNode } from 'react';
import { Pressable as mockRNPressable, View as mockRNView } from 'react-native';
import { render } from '@testing-library/react-native';
import Svg from 'react-native-svg';
import {
  CellShapeProvider,
  CircleCellShapeRenderer,
  CircleCellShapeStrategy,
  GameBoardView,
  HexCellShapeStrategy,
} from '../../../src/infrastructure/board';
import {
  HexEmptyCellSvg,
  HexFilledTileSvg,
  HexPreviewTileSvg,
} from '../../../src/infrastructure/game/HexTileSvg';
import { OnlineLevelMiniMap } from '../../../src/infrastructure/online/OnlineLevelMiniMap';
import { LIGHT_THEME } from '../../../src/infrastructure/theme';
import { BoardRendererMother } from '../../_support/board/board-renderer-test-api';

const mockCreateElement = createElement;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({
    children,
    testID,
  }: {
    readonly children?: ReactNode;
    readonly testID?: string;
  }) => mockCreateElement(mockRNView, { testID: testID ?? 'svg-root' }, children),
  G: ({
    children,
    testID,
    onPress,
  }: {
    readonly children?: ReactNode;
    readonly testID?: string;
    readonly onPress?: () => void;
  }) =>
    onPress
      ? mockCreateElement(mockRNPressable, { testID, onPress }, children)
      : mockCreateElement(mockRNView, { testID }, children),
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
      testID: testID ?? 'svg-path',
      accessibilityHint: 'svg-path',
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
      testID: testID ?? 'svg-polygon',
      accessibilityHint: 'svg-polygon',
      accessibilityLabel: `${fill ?? ''}|${points ?? ''}`,
    }),
  Circle: ({
    testID,
    cx,
    cy,
    r,
    fill,
    stroke,
  }: {
    readonly testID?: string;
    readonly cx?: number;
    readonly cy?: number;
    readonly r?: number;
    readonly fill?: string;
    readonly stroke?: string;
  }) =>
    mockCreateElement(mockRNView, {
      testID: testID ?? 'svg-circle',
      accessibilityHint: 'svg-circle',
      accessibilityLabel: `${cx ?? ''},${cy ?? ''},${r ?? ''}|${fill ?? ''}|${stroke ?? ''}`,
    }),
}));

describe('CellShapeStrategy (Hex <-> Circle single-point rendering swap)', () => {
  it('should_render_rounded_hex_paths_when_hex_cell_shape_strategy_is_active', async () => {
    // Given (Arrange)
    const strategy = new HexCellShapeStrategy();

    // When (Act)
    const { getAllByTestId, queryAllByTestId } = await render(
      <CellShapeProvider strategy={strategy}>
        <Svg width={200} height={200}>
          <HexEmptyCellSvg cx={50} cy={50} radius={20} theme={LIGHT_THEME} isDark={false} />
          <HexFilledTileSvg
            cx={100}
            cy={50}
            radius={20}
            colorKey="cyan"
            theme={LIGHT_THEME}
            isDark={false}
          />
          <HexPreviewTileSvg cx={150} cy={50} radius={20} isValid theme={LIGHT_THEME} />
        </Svg>
      </CellShapeProvider>,
    );

    // Then (Assert)
    expect(strategy.shapeId).toBe('hex');
    expect(getAllByTestId('svg-path')).toHaveLength(3);
    expect(queryAllByTestId('svg-circle')).toHaveLength(0);
  });

  it('should_render_circle_primitives_when_circle_cell_shape_strategy_is_active', async () => {
    // Given (Arrange)
    const strategy = new CircleCellShapeStrategy();

    // When (Act)
    const { getAllByTestId, queryAllByTestId } = await render(
      <CellShapeProvider strategy={strategy}>
        <Svg width={200} height={200}>
          <HexEmptyCellSvg cx={50} cy={50} radius={20} theme={LIGHT_THEME} isDark={false} />
          <HexFilledTileSvg
            cx={100}
            cy={50}
            radius={20}
            colorKey="cyan"
            theme={LIGHT_THEME}
            isDark={false}
          />
          <HexPreviewTileSvg cx={150} cy={50} radius={20} isValid theme={LIGHT_THEME} />
        </Svg>
      </CellShapeProvider>,
    );

    // Then (Assert)
    expect(strategy.shapeId).toBe('circle');
    expect(getAllByTestId('svg-circle')).toHaveLength(3);
    expect(queryAllByTestId('svg-path')).toHaveLength(0);
    expect(getAllByTestId('svg-circle')[0].props.accessibilityLabel).toContain('50,50,17.2|');
  });

  it('should_switch_game_board_view_from_hex_to_circle_when_provider_strategy_changes', async () => {
    // Given (Arrange)
    const boardView = BoardRendererMother.hexViewRadius2();

    // When (Act)
    const hexTree = await render(
      <CellShapeProvider strategy={new HexCellShapeStrategy()}>
        <GameBoardView board={boardView} width={300} height={300} />
      </CellShapeProvider>,
    );
    const circleTree = await render(
      <CellShapeProvider strategy={new CircleCellShapeStrategy()}>
        <GameBoardView board={boardView} width={300} height={300} />
      </CellShapeProvider>,
    );

    // Then (Assert)
    expect(hexTree.getByTestId('board-cell-shape-0,0').props.accessibilityHint).toBe('svg-path');
    expect(circleTree.getByTestId('board-cell-shape-0,0').props.accessibilityHint).toBe(
      'svg-circle',
    );
  });

  it('should_render_circles_in_online_level_minimap_when_circle_strategy_is_provided', async () => {
    // Given (Arrange)
    const boardCells = [
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: 0, r: 1 },
    ];

    // When (Act)
    const { getAllByTestId, queryAllByTestId } = await render(
      <CellShapeProvider strategy={new CircleCellShapeStrategy()}>
        <OnlineLevelMiniMap
          boardCells={boardCells}
          size={64}
          accentColor="#0EA5E9"
          theme={LIGHT_THEME}
          isDark={false}
        />
      </CellShapeProvider>,
    );

    // Then (Assert)
    expect(getAllByTestId('svg-circle')).toHaveLength(3);
    expect(queryAllByTestId('svg-polygon')).toHaveLength(0);
    expect(queryAllByTestId('svg-path')).toHaveLength(0);
  });

  it('should_preserve_surface_style_highlights_and_empty_dot_when_using_circle_cell_shape_renderer', async () => {
    // Given (Arrange)
    const boardView = BoardRendererMother.hexViewRadius2();
    const renderer = new CircleCellShapeRenderer({ showEmptyCenterDot: true });

    // When (Act)
    const { getByTestId, queryByTestId } = await render(
      <GameBoardView board={boardView} width={300} height={300} shapeRenderer={renderer} />,
    );

    // Then (Assert)
    expect(getByTestId('board-cell-shape-0,0').props.accessibilityHint).toBe('svg-circle');
    expect(queryByTestId('board-cell-empty-dot-0,0')).toBeNull();
    expect(getByTestId('board-cell-shape-0,1').props.accessibilityHint).toBe('svg-circle');
    expect(getByTestId('board-cell-empty-dot-0,1')).toBeTruthy();
  });
});
