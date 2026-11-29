import { createElement, type ReactNode } from 'react';
import { Pressable as mockRNPressable, View as mockRNView } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import {
  GameBoardView,
  PolygonCellShapeRenderer,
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
  Path: ({ testID, d, fill }: { readonly testID?: string; readonly d?: string; readonly fill?: string }) =>
    mockCreateElement(mockRNView, { testID, accessibilityLabel: `${fill ?? ''}|${d ?? ''}` }),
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
});
