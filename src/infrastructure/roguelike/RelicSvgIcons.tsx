import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon } from 'react-native-svg';
import { axialToPixel, hexPolygonPoints } from '../game/HexBoardSvg';
import { CELL_COLOR_PALETTE } from '../game/HexTileSvg';

export function resolveRelicAccentColor(color: string): string {
  if (Object.prototype.hasOwnProperty.call(CELL_COLOR_PALETTE, color)) {
    return CELL_COLOR_PALETTE[color];
  }
  return color;
}

interface IconProps {
  readonly iconKey: string;
  readonly color: string;
  readonly size?: number;
}

function ExtraRelicGlyph({ iconKey, color }: { readonly iconKey: string; readonly color: string }) {
  switch (iconKey) {
    case 'shield':
      return (
        <>
          <Path d="M12 3l7 3v5.5c0 4.4-3 7.8-7 9.5-4-1.7-7-5.1-7-9.5V6l7-3z" fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M9 12l2 2 4-4" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'skull':
      return (
        <>
          <Path d="M6 11a6 6 0 1 1 12 0c0 2.4-1.2 4.2-2.5 5v2.5h-7V16C7.2 15.2 6 13.4 6 11z" fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Circle cx={9.5} cy={11} r={1.3} fill={color} />
          <Circle cx={14.5} cy={11} r={1.3} fill={color} />
        </>
      );
    case 'hand':
      return (
        <>
          <Path d="M8 13V6.5a1.2 1.2 0 1 1 2.4 0V11m0-5.5a1.2 1.2 0 1 1 2.4 0V11m0-4.5a1.2 1.2 0 1 1 2.4 0V12m0-3.5a1.2 1.2 0 1 1 2.4 0v5.5a5.5 5.5 0 0 1-5.5 5.5h-1.2A4.8 4.8 0 0 1 6 14.7V11a1.2 1.2 0 1 1 2 0" fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'pillar':
      return (
        <>
          <Path d="M6 5h12M7.5 8h9v11h-9V8zM5 19h14" fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          <Line x1={10.5} y1={8} x2={10.5} y2={19} stroke={color} strokeWidth={1.4} />
          <Line x1={13.5} y1={8} x2={13.5} y2={19} stroke={color} strokeWidth={1.4} />
        </>
      );
    case 'bolt':
      return (
        <Polygon points="13.5,2.5 5.5,13 11.5,13 10.5,21.5 18.5,11 12.5,11" fill={color} fillOpacity={0.28} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      );
    case 'star':
      return (
        <Polygon points="12,3 14.6,8.6 20.8,9.4 16.2,13.6 17.4,19.8 12,16.8 6.6,19.8 7.8,13.6 3.2,9.4 9.4,8.6" fill={color} fillOpacity={0.24} stroke={color} strokeWidth={1.7} strokeLinejoin="round" />
      );
    case 'flask':
      return (
        <>
          <Path d="M9.5 3h5M10.5 3v5.2L5.5 17.8A2 2 0 0 0 7.3 20.5h9.4a2 2 0 0 0 1.8-2.7l-5-9.6V3" fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
          <Line x1={7.5} y1={15} x2={16.5} y2={15} stroke={color} strokeWidth={1.6} />
        </>
      );
    case 'gem':
      return (
        <>
          <Polygon points="7.5,4.5 16.5,4.5 21,10 12,20.5 3,10" fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Line x1={3} y1={10} x2={21} y2={10} stroke={color} strokeWidth={1.4} />
        </>
      );
    default:
      return (
        <>
          <Polygon points="12,2.5 21,12 12,21.5 3,12" fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Polygon points="12,7 16.5,12 12,17 7.5,12" fill={color} fillOpacity={0.42} />
          <Line x1={12} y1={2.5} x2={12} y2={21.5} stroke={color} strokeWidth={1.2} strokeOpacity={0.6} />
        </>
      );
  }
}

function RelicGlyph({ iconKey, color }: { readonly iconKey: string; readonly color: string }) {
  switch (iconKey) {
    case 'crown':
      return (
        <>
          <Path
            d="M4.5 17.5h15l1.5-8.5-4.5 3.5L12 6l-4.5 6.5L3 9l1.5 8.5z"
            fill={color}
            fillOpacity={0.22}
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Circle cx={12} cy={5.2} r={1.3} fill={color} />
          <Line x1={6} y1={19.5} x2={18} y2={19.5} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </>
      );
    case 'triangle':
      return (
        <>
          <Polygon points="12,3.5 20.5,18.5 3.5,18.5" fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Polygon points="12,8.5 16.5,16.5 7.5,16.5" fill={color} fillOpacity={0.35} stroke={color} strokeWidth={1.4} strokeLinejoin="round" />
        </>
      );
    case 'flame':
      return (
        <>
          <Path
            d="M12 2.5c2 3.8 6 6.2 6 11.2a6 6 0 0 1-12 0c0-2.8 1.4-5.1 3-6.8 0 2.1 1.4 3.2 2.6 3.2-.2-2.9.1-5.2.4-7.6z"
            fill={color}
            fillOpacity={0.22}
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path d="M12 11.5c1.2 1.4 2.4 2.6 2.4 4.3a2.4 2.4 0 0 1-4.8 0c0-1.7 1.2-2.9 2.4-4.3z" fill={color} />
        </>
      );
    case 'coin':
      return (
        <>
          <Polygon points="12,2.5 20,7.2 20,16.8 12,21.5 4,16.8 4,7.2" fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Polygon points="12,6.5 16.5,9.2 16.5,14.8 12,17.5 7.5,14.8 7.5,9.2" fill={color} fillOpacity={0.32} stroke={color} strokeWidth={1.4} />
          <Circle cx={12} cy={12} r={1.8} fill={color} />
        </>
      );
    case 'echo':
      return (
        <>
          <Circle cx={12} cy={12} r={8.8} fill={color} fillOpacity={0.1} stroke={color} strokeWidth={1.6} strokeDasharray="3 2" />
          <Circle cx={12} cy={12} r={5.4} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.8} />
          <Circle cx={12} cy={12} r={2.1} fill={color} />
        </>
      );
    case 'blade':
      return (
        <>
          <Path d="M19.5 4.5L9 15l-2-2L17.5 2.5l2 2z" fill={color} fillOpacity={0.26} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M5.5 14.5l4 4M4 20l3.5-3.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </>
      );
    case 'spectrum':
      return (
        <>
          <Path d="M3.5 17.5a8.5 8.5 0 0 1 17 0" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Path d="M6.8 17.5a5.2 5.2 0 0 1 10.4 0" stroke={color} strokeWidth={2} strokeOpacity={0.7} strokeLinecap="round" />
          <Circle cx={12} cy={17.5} r={2} fill={color} />
        </>
      );
    case 'titan':
      return (
        <>
          <Polygon points="12,2.2 20.5,7 20.5,17 12,21.8 3.5,17 3.5,7" fill={color} fillOpacity={0.16} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Polygon points="12,6.2 17,9.1 17,14.9 12,17.8 7,14.9 7,9.1" fill={color} fillOpacity={0.35} stroke={color} strokeWidth={1.6} />
          <Polygon points="12,9.4 14.2,10.7 14.2,13.3 12,14.6 9.8,13.3 9.8,10.7" fill={color} />
        </>
      );
    case 'pulse':
      return (
        <>
          <Circle cx={12} cy={12} r={8.5} fill={color} fillOpacity={0.14} stroke={color} strokeWidth={1.4} />
          <Path d="M4.5 12h3.5l2.2-5 3.6 10 2.2-5h3.5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'scroll':
      return (
        <>
          <Path d="M5 19.5A2.5 2.5 0 0 1 7.5 17H19" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M7.5 3H19v18H7.5A2.5 2.5 0 0 1 5 18.5v-13A2.5 2.5 0 0 1 7.5 3z" fill={color} fillOpacity={0.16} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Line x1={9} y1={8.5} x2={15.5} y2={8.5} stroke={color} strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={9} y1={12.5} x2={14} y2={12.5} stroke={color} strokeWidth={1.6} strokeLinecap="round" />
        </>
      );
    case 'map':
      return (
        <>
          <Circle cx={6} cy={17} r={2.3} fill={color} fillOpacity={0.3} stroke={color} strokeWidth={1.8} />
          <Circle cx={12} cy={12} r={2.3} fill={color} fillOpacity={0.3} stroke={color} strokeWidth={1.8} />
          <Circle cx={18} cy={7} r={2.6} fill={color} stroke={color} strokeWidth={1.8} />
          <Line x1={7.8} y1={15.2} x2={10.2} y2={13.5} stroke={color} strokeWidth={1.7} />
          <Line x1={13.8} y1={10.2} x2={16} y2={8.5} stroke={color} strokeWidth={1.7} />
        </>
      );
    default:
      return <ExtraRelicGlyph iconKey={iconKey} color={color} />;
  }
}

export function RelicVectorIcon({ iconKey, color, size = 20 }: IconProps) {
  const resolvedColor = resolveRelicAccentColor(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <RelicGlyph iconKey={iconKey} color={resolvedColor} />
    </Svg>
  );
}

/**
 * Hexagonal medallion frame wrapping a relic glyph for cards and the detail modal.
 * Uses a centered View overlay instead of nested <Svg> so Android renders it centered.
 */
export function RelicEmblem({
  iconKey,
  color,
  size = 44,
}: {
  readonly iconKey: string;
  readonly color: string;
  readonly size?: number;
}) {
  const resolvedColor = resolveRelicAccentColor(color);
  const innerSize = Math.round(size * 0.5);
  return (
    <View style={[emblemStyles.box, { width: size, height: size }]}>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        style={StyleSheet.absoluteFill}
      >
        <Polygon
          points={hexPolygonPoints(24, 24, 21.5)}
          fill={resolvedColor}
          fillOpacity={0.14}
          stroke={resolvedColor}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <Polygon
          points={hexPolygonPoints(24, 24, 17)}
          fill={resolvedColor}
          fillOpacity={0.08}
          stroke={resolvedColor}
          strokeOpacity={0.35}
          strokeWidth={1}
        />
      </Svg>
      <RelicVectorIcon iconKey={iconKey} color={resolvedColor} size={innerSize} />
    </View>
  );
}

const emblemStyles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const PATTERN_SAMPLES: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
  flower: [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]],
  trident: [[0, 0], [1, 0], [0, -1], [-1, 1]],
  diamond: [[0, 0], [1, 0], [0, 1], [1, -1]],
  chain: [[-1, 0], [0, 0], [1, 0], [1, -1]],
  prisma: [[0, 0], [1, 0], [0, 1]],
  line: [[-1, 0], [0, 0], [1, 0]],
  triangle: [[0, 0], [1, 0], [0, 1]],
  pair: [[0, 0], [1, 0]],
  high_tile: [[0, 0]],
};

const PRISMA_COLORS = ['#06B6D4', '#F59E0B', '#8B5CF6'];

export function MiniPatternDiagram({
  patternKey,
  accentColor,
}: {
  readonly patternKey: string;
  readonly accentColor: string;
}) {
  const coords = PATTERN_SAMPLES[patternKey] ?? PATTERN_SAMPLES.triangle;
  const size = 7.2;
  const pixels = coords.map(([q, r]) => axialToPixel(q, r, size));
  const cx = (Math.min(...pixels.map((p) => p.x)) + Math.max(...pixels.map((p) => p.x))) / 2;
  const cy = (Math.min(...pixels.map((p) => p.y)) + Math.max(...pixels.map((p) => p.y))) / 2;

  return (
    <Svg width={44} height={36} viewBox="-22 -18 44 36">
      {pixels.map((pt, idx) => (
        <Polygon
          key={`${patternKey}-${idx}`}
          points={hexPolygonPoints(pt.x - cx, pt.y - cy, size - 0.8)}
          fill={patternKey === 'prisma' ? PRISMA_COLORS[idx % 3] : accentColor}
          stroke="#FFFFFF"
          strokeWidth={0.9}
        />
      ))}
    </Svg>
  );
}
