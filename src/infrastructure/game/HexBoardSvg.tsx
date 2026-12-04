import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import type { GamePlayCellDTO } from '../../application/dtos';
import { AnimatedFade, useReducedMotion } from '../motion';
import { blendHex, LIGHT_THEME, MODE_PALETTE, type Theme } from '../theme';

export const CELL_COLOR_PALETTE: Readonly<Record<string, string>> = {
  cyan: MODE_PALETTE.cyan,
  amber: MODE_PALETTE.amber,
  emerald: MODE_PALETTE.emerald,
  violet: MODE_PALETTE.violet,
  rose: '#E11D48',
  blue: '#2563EB',
};

export function resolvePieceColor(colorKey: string, theme: Theme): string {
  if (Object.prototype.hasOwnProperty.call(theme.modeAccents, colorKey)) {
    return theme.modeAccents[colorKey];
  }
  return CELL_COLOR_PALETTE[colorKey] ?? theme.primary;
}

export function resolvePieceBorderColor(fillHex: string, isDark: boolean): string {
  return blendHex(fillHex, '#000000', isDark ? 0.3 : 0.24);
}

export const HEX_BOARD_VIEW_SIZE = 360;
export const HEX_BOARD_HEX_SIZE = 22;

const SQRT3 = Math.sqrt(3);

export function axialToPixel(q: number, r: number, size: number): { x: number; y: number } {
  return {
    x: size * SQRT3 * (q + r / 2),
    y: size * 1.5 * r,
  };
}

export function pixelToAxial(x: number, y: number, size: number): { q: number; r: number } {
  const fq = ((SQRT3 / 3) * x - (1 / 3) * y) / size;
  const fr = ((2 / 3) * y) / size;
  const fs = -fq - fr;

  let rq = Math.round(fq);
  let rr = Math.round(fr);
  const rs = Math.round(fs);

  const qDiff = Math.abs(rq - fq);
  const rDiff = Math.abs(rr - fr);
  const sDiff = Math.abs(rs - fs);

  if (qDiff > rDiff && qDiff > sDiff) {
    rq = -rr - rs;
  } else if (rDiff > sDiff) {
    rr = -rq - rs;
  }

  return { q: rq === 0 ? 0 : rq, r: rr === 0 ? 0 : rr };
}

export function hexPolygonPoints(cx: number, cy: number, radius: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = ((60 * i - 30) * Math.PI) / 180;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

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
  const [dismissedFlashMove, setDismissedFlashMove] = useState<number>(-1);
  const hasCleared = cells.some((c) => c.justCleared);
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
    const timer = setTimeout(() => setDismissedFlashMove(moveCount), 380);
    return () => clearTimeout(timer);
  }, [moveCount, hasCleared]);

  const drawRadius = 20;
  const center = HEX_BOARD_VIEW_SIZE / 2;
  const emptyFill = theme.surfaceSubdued;
  const emptyStroke = blendHex(theme.borderDefault, theme.borderStrong, isDark ? 0.25 : 0.35);

  return (
    <View style={styles.container} accessibilityLabel="game-board">
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${HEX_BOARD_VIEW_SIZE} ${HEX_BOARD_VIEW_SIZE}`}
        style={styles.svg}
      >
        {cells.map((cell) => {
          const { x, y } = axialToPixel(cell.q, cell.r, HEX_BOARD_HEX_SIZE);
          const fill = cell.color ? resolvePieceColor(cell.color, theme) : emptyFill;
          let activeFill = fill;
          let stroke = cell.color ? resolvePieceBorderColor(fill, isDark) : emptyStroke;
          let fillOpacity = 1;

          if (flashActive && cell.justCleared) {
            activeFill = theme.warning;
            stroke = resolvePieceBorderColor(theme.warning, isDark);
            fillOpacity = 0.85;
          }

          return (
            <Polygon
              key={cell.key}
              points={hexPolygonPoints(center + x, center + y, drawRadius)}
              fill={activeFill}
              fillOpacity={fillOpacity}
              stroke={stroke}
              strokeWidth={flashActive && cell.justCleared ? 2.4 : cell.color ? 1.8 : 1.5}
              onPress={() => onCellPress(cell.q, cell.r)}
            />
          );
        })}
      </Svg>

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
                const color = cell.previewState === 'VALID' ? theme.success : theme.danger;

                return (
                  <Polygon
                    key={`preview-${cell.key}`}
                    points={hexPolygonPoints(center + x, center + y, drawRadius)}
                    fill={color}
                    fillOpacity={0.58}
                    stroke={color}
                    strokeWidth={2.8}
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
  svg: {
    maxWidth: 380,
    maxHeight: 380,
  },
});
