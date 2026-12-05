import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import type { GamePlayCellDTO } from '../../application/dtos';
import { AnimatedClearPop, AnimatedFade, useReducedMotion } from '../motion';
import { LIGHT_THEME, type Theme } from '../theme';
import {
  CELL_COLOR_PALETTE,
  HexEmptyCellSvg,
  HexFilledTileSvg,
  HexPreviewTileSvg,
  axialToPixel,
  hexPolygonPoints,
  pixelToAxial,
  resolvePieceBorderColor,
  resolvePieceColor,
} from './HexTileSvg';

export {
  CELL_COLOR_PALETTE,
  axialToPixel,
  hexPolygonPoints,
  pixelToAxial,
  resolvePieceBorderColor,
  resolvePieceColor,
};

export const HEX_BOARD_VIEW_SIZE = 360;
export const HEX_BOARD_HEX_SIZE = 22;

const CELL_POP_SVG_SIZE = 48;
const CELL_POP_DURATION_MS = 135;

interface HexBoardSvgProps {
  readonly cells: readonly GamePlayCellDTO[];
  readonly moveCount: number;
  readonly isDark: boolean;
  readonly theme?: Theme;
  readonly onCellPress: (q: number, r: number) => void;
}

export function HexBoardSvg({
  cells,
  moveCount,
  isDark,
  theme = LIGHT_THEME,
  onCellPress,
}: HexBoardSvgProps) {
  const reduceMotion = useReducedMotion();
  const [boardSize, setBoardSize] = useState<number>(HEX_BOARD_VIEW_SIZE);
  const [dismissedFlashMove, setDismissedFlashMove] = useState<number>(-1);
  const [trackedMoveCount, setTrackedMoveCount] = useState<number>(moveCount);
  const [prevOccupiedKeys, setPrevOccupiedKeys] = useState<ReadonlySet<string>>(
    () => new Set(cells.filter((c) => c.color !== null).map((c) => c.key)),
  );
  const [poppingCells, setPoppingCells] = useState<readonly GamePlayCellDTO[]>([]);

  if (moveCount !== trackedMoveCount) {
    const nextOccupied = new Set(cells.filter((c) => c.color !== null).map((c) => c.key));
    const newlyPlaced =
      moveCount > trackedMoveCount
        ? cells.filter((c) => c.color !== null && !prevOccupiedKeys.has(c.key))
        : [];
    setTrackedMoveCount(moveCount);
    setPrevOccupiedKeys(nextOccupied);
    setPoppingCells(newlyPlaced);
  }

  const poppingKeys = useMemo(
    () => new Set(poppingCells.map((c) => c.key)),
    [poppingCells],
  );

  useEffect(() => {
    if (poppingCells.length === 0) return;
    const timer = setTimeout(() => setPoppingCells([]), CELL_POP_DURATION_MS + 15);
    return () => clearTimeout(timer);
  }, [poppingCells]);

  const clearedCells = useMemo(
    () => cells.filter((c) => c.justCleared),
    [cells],
  );
  const hasCleared = clearedCells.length > 0;
  const flashActive = hasCleared && dismissedFlashMove !== moveCount;

  const previewCells = useMemo(
    () => cells.filter((c) => c.previewState !== 'NONE'),
    [cells],
  );
  const previewSignature = useMemo(
    () => previewCells.map((c) => `${c.key}:${c.previewState}`).join('|'),
    [previewCells],
  );

  useEffect(() => {
    if (!hasCleared) return;
    const timer = setTimeout(() => setDismissedFlashMove(moveCount), 320);
    return () => clearTimeout(timer);
  }, [moveCount, hasCleared]);

  const drawRadius = 20;
  const center = HEX_BOARD_VIEW_SIZE / 2;
  const scale = boardSize / HEX_BOARD_VIEW_SIZE;
  const popBoxSize = CELL_POP_SVG_SIZE * scale;
  const halfPopBox = popBoxSize / 2;

  return (
    <View
      style={styles.container}
      accessibilityLabel="game-board"
      onLayout={(evt) => {
        const nextWidth = evt.nativeEvent.layout.width;
        if (nextWidth > 0) {
          setBoardSize(nextWidth);
        }
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${HEX_BOARD_VIEW_SIZE} ${HEX_BOARD_VIEW_SIZE}`}
        style={styles.svg}
      >
        {cells.map((cell) => {
          const { x, y } = axialToPixel(cell.q, cell.r, HEX_BOARD_HEX_SIZE);
          const cx = center + x;
          const cy = center + y;

          if (!cell.color || poppingKeys.has(cell.key)) {
            return (
              <HexEmptyCellSvg
                key={cell.key}
                cx={cx}
                cy={cy}
                radius={drawRadius}
                theme={theme}
                isDark={isDark}
                onPress={() => onCellPress(cell.q, cell.r)}
              />
            );
          }

          return (
            <HexFilledTileSvg
              key={cell.key}
              cx={cx}
              cy={cy}
              radius={drawRadius}
              colorKey={cell.color}
              theme={theme}
              isDark={isDark}
              onPress={() => onCellPress(cell.q, cell.r)}
            />
          );
        })}
      </Svg>

      {poppingCells.length > 0 ? (
        <View pointerEvents="none" style={styles.cellOverlayRoot}>
          {poppingCells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, HEX_BOARD_HEX_SIZE);
            const left = (center + x) * scale - halfPopBox;
            const top = (center + y) * scale - halfPopBox;
            return (
              <AnimatedFade
                key={`pop-${moveCount}-${cell.key}`}
                triggerKey={`pop-${moveCount}-${cell.key}`}
                animateOnMount
                fromOpacity={0.35}
                fromScale={0.76}
                durationMs={CELL_POP_DURATION_MS}
                reduceMotion={reduceMotion}
                style={[
                  styles.cellPopBox,
                  { left, top, width: popBoxSize, height: popBoxSize },
                ]}
              >
                <Svg
                  width="100%"
                  height="100%"
                  viewBox={`0 0 ${CELL_POP_SVG_SIZE} ${CELL_POP_SVG_SIZE}`}
                >
                  <HexFilledTileSvg
                    cx={CELL_POP_SVG_SIZE / 2}
                    cy={CELL_POP_SVG_SIZE / 2}
                    radius={drawRadius}
                    colorKey={cell.color ?? 'cyan'}
                    theme={theme}
                    isDark={isDark}
                  />
                </Svg>
              </AnimatedFade>
            );
          })}
        </View>
      ) : null}

      {flashActive ? (
        <AnimatedClearPop
          key={`clear-${moveCount}`}
          triggerKey={`clear-${moveCount}`}
          originX={0}
          originY={0}
          liftDistance={6}
          durationMs={300}
          reduceMotion={reduceMotion}
          style={styles.previewOverlay}
        >
          <Svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${HEX_BOARD_VIEW_SIZE} ${HEX_BOARD_VIEW_SIZE}`}
            style={styles.svg}
          >
            {clearedCells.map((cell) => {
              const { x, y } = axialToPixel(cell.q, cell.r, HEX_BOARD_HEX_SIZE);
              return (
                <HexFilledTileSvg
                  key={`cleared-${cell.key}`}
                  cx={center + x}
                  cy={center + y}
                  radius={drawRadius}
                  colorKey={cell.color ?? 'amber'}
                  theme={theme}
                  isDark={isDark}
                  isFlashing
                />
              );
            })}
          </Svg>
        </AnimatedClearPop>
      ) : null}

      {previewCells.length > 0 ? (
        <View pointerEvents="none" style={styles.previewOverlay}>
          <AnimatedFade
            triggerKey={previewSignature}
            animateOnMount
            fromOpacity={0.35}
            fromScale={0.97}
            durationMs={110}
            reduceMotion={reduceMotion}
            style={styles.previewOverlay}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox={`0 0 ${HEX_BOARD_VIEW_SIZE} ${HEX_BOARD_VIEW_SIZE}`}
              style={styles.svg}
            >
              {previewCells.map((cell) => {
                const { x, y } = axialToPixel(cell.q, cell.r, HEX_BOARD_HEX_SIZE);
                return (
                  <HexPreviewTileSvg
                    key={`preview-${cell.key}`}
                    cx={center + x}
                    cy={center + y}
                    radius={drawRadius}
                    isValid={cell.previewState === 'VALID'}
                    theme={theme}
                  />
                );
              })}
            </Svg>
          </AnimatedFade>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 380,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  previewOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellOverlayRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  cellPopBox: {
    position: 'absolute',
  },
  svg: {
    maxWidth: 380,
    maxHeight: 380,
  },
});
