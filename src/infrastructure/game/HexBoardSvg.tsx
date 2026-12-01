import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import type { BoardCellViewDTO } from '../../application/dtos';

export const CELL_COLOR_PALETTE: Readonly<Record<string, string>> = {
  cyan: '#06B6D4',
  amber: '#F59E0B',
  emerald: '#10B981',
  violet: '#8B5CF6',
  rose: '#F43F5E',
  blue: '#3B82F6',
};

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
  readonly cells: readonly BoardCellViewDTO[];
  readonly moveCount: number;
  readonly isDark: boolean;
  readonly onCellPress: (q: number, r: number) => void;
}

export function HexBoardSvg({ cells, moveCount, isDark, onCellPress }: HexBoardSvgProps) {
  const [dismissedFlashMove, setDismissedFlashMove] = useState<number>(-1);
  const hasCleared = cells.some((c) => c.justCleared);
  const flashActive = hasCleared && dismissedFlashMove !== moveCount;

  useEffect(() => {
    if (!hasCleared) return;
    const timer = setTimeout(() => setDismissedFlashMove(moveCount), 380);
    return () => clearTimeout(timer);
  }, [moveCount, hasCleared]);

  const drawRadius = 20;
  const center = HEX_BOARD_VIEW_SIZE / 2;
  const emptyFill = isDark ? '#1E293B' : '#E2E8F0';
  const emptyStroke = isDark ? '#334155' : '#CBD5E1';
  const filledStroke = isDark ? '#0F172A' : '#FFFFFF';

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
          let fill = cell.color ? (CELL_COLOR_PALETTE[cell.color] ?? '#0891B2') : emptyFill;
          let stroke = cell.color ? filledStroke : emptyStroke;
          let fillOpacity = 1;

          if (flashActive && cell.justCleared) {
            fill = '#FDE047';
            stroke = '#F59E0B';
            fillOpacity = 0.85;
          } else if (cell.previewState === 'VALID') {
            fill = '#10B981';
            stroke = '#059669';
            fillOpacity = 0.55;
          } else if (cell.previewState === 'INVALID') {
            fill = '#EF4444';
            stroke = '#DC2626';
            fillOpacity = 0.55;
          }

          return (
            <Polygon
              key={cell.key}
              points={hexPolygonPoints(center + x, center + y, drawRadius)}
              fill={fill}
              fillOpacity={fillOpacity}
              stroke={stroke}
              strokeWidth={cell.previewState === 'NONE' && !(flashActive && cell.justCleared) ? 1.8 : 2.8}
              onPress={() => onCellPress(cell.q, cell.r)}
            />
          );
        })}
      </Svg>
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
  },
  svg: {
    maxWidth: 380,
    maxHeight: 380,
  },
});
