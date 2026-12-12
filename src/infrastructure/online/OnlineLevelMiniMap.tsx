import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { axialToPixel, resolvePieceColor } from '../game/HexTileSvg';
import type { Theme } from '../theme';

interface MiniCoord {
  readonly q: number;
  readonly r: number;
}

export interface OnlineLevelMiniMapProps {
  readonly boardCells?: readonly MiniCoord[];
  readonly colors?: readonly string[];
  readonly size: number;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly selected?: boolean;
}

const DEFAULT_RADIUS_2_COORDS: readonly MiniCoord[] = (() => {
  const coords: MiniCoord[] = [];
  for (let q = -2; q <= 2; q += 1) {
    for (let r = -2; r <= 2; r += 1) {
      if (Math.abs(q + r) <= 2) {
        coords.push({ q, r });
      }
    }
  }
  return coords;
})();

function hexPoints(cx: number, cy: number, radius: number): string {
  const points: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    points.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return points.join(' ');
}

/**
 * Compact hexagonal SVG preview of a selectable online Hexa Sort map (SRP).
 */
export function OnlineLevelMiniMap({
  boardCells,
  colors,
  size,
  accentColor,
  theme,
  isDark,
  selected = false,
}: OnlineLevelMiniMapProps) {
  const coords = boardCells && boardCells.length > 0 ? boardCells : DEFAULT_RADIUS_2_COORDS;

  const { viewBox, polygons } = useMemo(() => {
    const unitHex = 10;
    const drawRadius = 8.6;
    const pixels = coords.map(coord => ({
      key: `${coord.q},${coord.r}`,
      ...axialToPixel(coord.q, coord.r, unitHex),
    }));
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of pixels) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = unitHex + 3;
    const width = Math.max(1, maxX - minX + pad * 2);
    const height = Math.max(1, maxY - minY + pad * 2);
    const side = Math.max(width, height);
    const offsetX = (side - (maxX - minX)) / 2 - minX;
    const offsetY = (side - (maxY - minY)) / 2 - minY;
    return {
      viewBox: `0 0 ${side.toFixed(1)} ${side.toFixed(1)}`,
      polygons: pixels.map((p, index) => ({
        key: p.key,
        points: hexPoints(p.x + offsetX, p.y + offsetY, drawRadius),
        colorToken: colors && colors.length > 0 && index % 4 === 0
          ? colors[(index / 4) % colors.length]
          : null,
      })),
    };
  }, [coords, colors]);

  const baseFill = selected
    ? isDark
      ? 'rgba(56, 189, 248, 0.22)'
      : 'rgba(14, 165, 233, 0.16)'
    : isDark
      ? 'rgba(148, 163, 184, 0.16)'
      : 'rgba(100, 116, 139, 0.14)';
  const stroke = selected ? accentColor : theme.borderStrong;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox={viewBox}>
        {polygons.map(poly => {
          const fill = poly.colorToken
            ? resolvePieceColor(poly.colorToken, theme)
            : baseFill;
          return (
            <Polygon
              key={poly.key}
              points={poly.points}
              fill={fill}
              fillOpacity={poly.colorToken ? 0.72 : 1}
              stroke={stroke}
              strokeWidth={1.1}
            />
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
