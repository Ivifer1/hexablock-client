import Svg, { Circle, Line, Path, Polygon } from 'react-native-svg';
import { axialToPixel, hexPolygonPoints } from '../game/HexBoardSvg';

interface IconProps {
  readonly iconKey: string;
  readonly color: string;
  readonly size?: number;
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
      return (
        <>
          <Polygon points="12,2.5 21,12 12,21.5 3,12" fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Polygon points="12,7 16.5,12 12,17 7.5,12" fill={color} fillOpacity={0.42} />
          <Line x1={12} y1={2.5} x2={12} y2={21.5} stroke={color} strokeWidth={1.2} strokeOpacity={0.6} />
        </>
      );
  }
}

export function RelicVectorIcon({ iconKey, color, size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <RelicGlyph iconKey={iconKey} color={color} />
    </Svg>
  );
}

/**
 * Hexagonal medallion frame wrapping a relic glyph for cards and the detail modal.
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
  const innerSize = Math.round(size * 0.56);
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Polygon
        points={hexPolygonPoints(24, 24, 21.5)}
        fill={color}
        fillOpacity={0.14}
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Polygon
        points={hexPolygonPoints(24, 24, 17)}
        fill={color}
        fillOpacity={0.08}
        stroke={color}
        strokeOpacity={0.35}
        strokeWidth={1}
      />
      <Svg x={(48 - innerSize) / 2} y={(48 - innerSize) / 2} width={innerSize} height={innerSize} viewBox="0 0 24 24">
        <RelicGlyph iconKey={iconKey} color={color} />
      </Svg>
    </Svg>
  );
}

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
