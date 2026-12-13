import { useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import Svg from 'react-native-svg';
import type { BoardViewDTO, Point2D } from '../../application/dtos/board-view.dto';
import { LIGHT_THEME, resolveAccentColor, type Theme } from '../theme';
import { BoardCellView } from './BoardCellView';
import { computeBoardViewport, screenPointToBoardPoint } from './BoardViewportMath';
import { DefaultCellContentRenderer } from './DefaultCellContentRenderer';
import { useCellShape } from './CellShapeContext';
import type { IBoardOverlayRenderer } from './IBoardOverlayRenderer';
import type { ICellContentRenderer } from './ICellContentRenderer';
import type { ICellShapeRenderer } from './ICellShapeRenderer';

export interface GameBoardViewProps<TCellVisual = unknown> {
  readonly board: BoardViewDTO<TCellVisual>;
  readonly theme?: Theme;
  readonly accentColor?: string;
  readonly shapeRenderer?: ICellShapeRenderer;
  readonly contentRenderer?: ICellContentRenderer<TCellVisual>;
  readonly backgroundOverlay?: IBoardOverlayRenderer<TCellVisual>;
  readonly foregroundOverlay?: IBoardOverlayRenderer<TCellVisual>;
  readonly paddingRatio?: number;
  readonly width?: number;
  readonly height?: number;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly onCellPress?: (coordKey: string) => void;
  readonly onBoardPointPress?: (boardPoint: Point2D) => void;
}

const DEFAULT_VIEWPORT_SIZE = 320;
const DEFAULT_CONTENT_RENDERER = new DefaultCellContentRenderer();

/**
 * GameBoardView<TCellVisual> (Infrastructure Layer)
 *
 * Shared, geometry-agnostic and variant-agnostic SVG board component.
 * Automatically scales and centers any BoardViewDTO (hex radius 2/4, arbitrary
 * Fit shape, or triangular/square grids) and renders one BoardCellView per cell.
 */
export function GameBoardView<TCellVisual = unknown>({
  board,
  theme = LIGHT_THEME,
  accentColor,
  shapeRenderer,
  contentRenderer = DEFAULT_CONTENT_RENDERER as ICellContentRenderer<TCellVisual>,
  backgroundOverlay,
  foregroundOverlay,
  paddingRatio,
  width,
  height,
  accessibilityLabel = 'game.board',
  testID = 'game-board-view',
  onCellPress,
  onBoardPointPress,
}: GameBoardViewProps<TCellVisual>) {
  const [measuredSize, setMeasuredSize] = useState({
    width: width ?? DEFAULT_VIEWPORT_SIZE,
    height: height ?? DEFAULT_VIEWPORT_SIZE,
  });

  const cellShapeStrategy = useCellShape();
  const resolvedShapeRenderer = shapeRenderer ?? cellShapeStrategy.createShapeRenderer();
  const resolvedWidth = width ?? measuredSize.width;
  const resolvedHeight = height ?? measuredSize.height;
  const resolvedAccent = resolveAccentColor(accentColor, theme);

  const viewport = useMemo(
    () => computeBoardViewport(board.bounds, resolvedWidth, resolvedHeight, paddingRatio),
    [board.bounds, paddingRatio, resolvedHeight, resolvedWidth],
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    if (width !== undefined && height !== undefined) {
      return;
    }
    const nextWidth = Math.max(1, event.nativeEvent.layout.width);
    const nextHeight = Math.max(1, event.nativeEvent.layout.height);
    setMeasuredSize((prev) =>
      prev.width === nextWidth && prev.height === nextHeight
        ? prev
        : { width: nextWidth, height: nextHeight },
    );
  };

  const handleResponderRelease = onBoardPointPress
    ? (event: GestureResponderEvent) => {
        const boardPoint = screenPointToBoardPoint(
          {
            x: event.nativeEvent.locationX,
            y: event.nativeEvent.locationY,
          },
          viewport,
        );
        onBoardPointPress(boardPoint);
      }
    : undefined;

  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.container,
        width !== undefined ? { width } : null,
        height !== undefined ? { height } : null,
      ]}
      onLayout={handleLayout}
      onStartShouldSetResponder={onBoardPointPress ? () => true : undefined}
      onResponderRelease={handleResponderRelease}
    >
      <Svg
        testID={`${testID}-svg`}
        width={resolvedWidth}
        height={resolvedHeight}
        viewBox={viewport.viewBox}
        preserveAspectRatio="xMidYMid meet"
      >
        {backgroundOverlay?.renderOverlay({
          board,
          theme,
          accentColor: resolvedAccent,
        })}
        {board.cells.map((cell) => (
          <BoardCellView
            key={cell.coordKey}
            cell={cell}
            theme={theme}
            accentColor={resolvedAccent}
            shapeRenderer={resolvedShapeRenderer}
            contentRenderer={contentRenderer}
            onPress={onCellPress}
          />
        ))}
        {foregroundOverlay?.renderOverlay({
          board,
          theme,
          accentColor: resolvedAccent,
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
