import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { buildRoundedHexPath } from '../board/BoardViewportMath';
import { ICON_SIZE } from '../theme';

export interface OutcomeIconProps {
  readonly color: string;
  readonly size?: number;
}

export interface HexHeroBadgeIconProps {
  readonly fillColor: string;
  readonly innerFillColor: string;
  readonly strokeColor: string;
  readonly size?: number;
}

export function TrophyIcon({ color, size = ICON_SIZE.hero }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M8 4h8v5a4 4 0 0 1-8 0V4Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d="M8 6H5a2 2 0 0 0 0 4h3M16 6h3a2 2 0 0 1 0 4h-3"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12 13v4M9 20h6M10 17h4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function FlagFinishIcon({ color, size = ICON_SIZE.hero }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M5 4v16" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path
        d="M5 5h12l-2.5 4L17 13H5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SparkleBadgeIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polygon
        points="12,2 14.5,9.5 22,12 14.5,14.5 12,22 9.5,14.5 2,12 9.5,9.5"
        fill={color}
      />
    </Svg>
  );
}

export function ReplayIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 12a8 8 0 1 0 2.34-5.66L4 8.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M4 4v4.5h4.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ArrowRightIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12h14M13 6l6 6-6 6"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function PlayOutlineIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polygon
        points="7,5 19,12 7,19"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function HomeOutlineIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1v-8Z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function LevelsGridIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={4} y={4} width={6} height={6} rx={1.5} stroke={color} strokeWidth={2} />
      <Rect x={14} y={4} width={6} height={6} rx={1.5} stroke={color} strokeWidth={2} />
      <Rect x={4} y={14} width={6} height={6} rx={1.5} stroke={color} strokeWidth={2} />
      <Rect x={14} y={14} width={6} height={6} rx={1.5} stroke={color} strokeWidth={2} />
    </Svg>
  );
}

export function ClockOutlineIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
      <Path
        d="M12 7v5l3 2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function MovesOutlineIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7 17L17 7M17 7H9M17 7v8"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function HexTileIcon({ color, size = ICON_SIZE.md }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={buildRoundedHexPath(12, 12, 9.5)}
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function HexHeroBadgeSvg({
  fillColor,
  innerFillColor,
  strokeColor,
  size = ICON_SIZE.hero,
}: HexHeroBadgeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Path
        d={buildRoundedHexPath(50, 50, 46)}
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d={buildRoundedHexPath(50, 50, 36)}
        fill={innerFillColor}
      />
    </Svg>
  );
}

export function TrendUpIcon({ color, size = ICON_SIZE.xs }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 17l6-6 4 4 8-8M15 7h6v6"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function LightbulbIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.85c.6.44 1 1.13 1 1.88V16h5v-.27c0-.75.4-1.44 1-1.88A6 6 0 0 0 12 3Z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function LayersStackIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polygon
        points="12,3 21,8 12,13 3,8"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d="M3 13l9 5 9-5M3 17l9 5 9-5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function MergesDotsIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={7} cy={7} r={2} fill={color} />
      <Circle cx={17} cy={7} r={2} fill={color} />
      <Circle cx={12} cy={12} r={2.2} fill={color} />
      <Circle cx={7} cy={17} r={2} fill={color} />
      <Circle cx={17} cy={17} r={2} fill={color} />
    </Svg>
  );
}

export function LinesGridIcon({ color, size = ICON_SIZE.sm }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={4} y={4} width={16} height={16} rx={2} stroke={color} strokeWidth={2} />
      <Path
        d="M4 12h16M12 4v16"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function CloseMarkIcon({ color, size = ICON_SIZE.xs }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7 7l10 10M17 7L7 17"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function BlockedNoMovesIcon({ color, size = ICON_SIZE.lg }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={8} stroke={color} strokeWidth={2.3} />
      <Path
        d="M6.6 6.6l10.8 10.8"
        stroke={color}
        strokeWidth={2.3}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function CrownIcon({ color, size = ICON_SIZE.lg }: OutcomeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 17l2-9 5 4 2-6 2 6 5-4 2 9H3Z"
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={2.1}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
