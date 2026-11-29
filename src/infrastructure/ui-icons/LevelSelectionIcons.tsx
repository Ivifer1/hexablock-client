import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';

export interface LevelSelectionIconProps {
  readonly color: string;
  readonly size?: number;
}

export interface StarIconProps extends LevelSelectionIconProps {
  readonly filled: boolean;
  readonly emptyColor?: string;
}

export function LockIcon({ color, size = 18 }: LevelSelectionIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x={5}
        y={11}
        width={14}
        height={10}
        rx={2.5}
        stroke={color}
        strokeWidth={2}
      />
      <Path
        d="M8 11V7.5a4 4 0 0 1 8 0V11"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function CheckCircleIcon({ color, size = 16 }: LevelSelectionIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9.5} stroke={color} strokeWidth={2} />
      <Path
        d="M8.5 12.2l2.3 2.3 4.8-5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function StarIcon({
  color,
  size = 14,
  filled,
  emptyColor = color,
}: StarIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polygon
        points="12,2.5 14.9,8.5 21.5,9.4 16.7,14.1 17.9,20.7 12,17.5 6.1,20.7 7.3,14.1 2.5,9.4 9.1,8.5"
        fill={filled ? color : 'none'}
        stroke={filled ? color : emptyColor}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function PlayTriangleIcon({ color, size = 12 }: LevelSelectionIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polygon points="6,4 20,12 6,20" fill={color} />
    </Svg>
  );
}

export function OfflineCloudIcon({ color, size = 18 }: LevelSelectionIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.5 18H18a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 8.1 8.4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M3 3l18 18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function AlertCircleIcon({ color, size = 20 }: LevelSelectionIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9.5} stroke={color} strokeWidth={2} />
      <Path
        d="M12 7.5v5.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Circle cx={12} cy={16.5} r={1.2} fill={color} />
    </Svg>
  );
}
