import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { buildRoundedHexPath } from '../board/BoardViewportMath';
import { withAlpha } from '../theme';

export interface EmblemShapeRenderProps {
  readonly size: number;
  readonly fillColor: string;
  readonly innerFillColor?: string;
}

/**
 * GoF Strategy (Infrastructure Layer) for geometric emblem silhouettes.
 * Swap or inject a different strategy (e.g. triangle, square, octagon) without
 * modifying any modal, victory, defeat, or progress-marker component.
 */
export type EmblemShapeStrategy = (props: EmblemShapeRenderProps) => ReactNode;

const HEX_OUTER_PATH = buildRoundedHexPath(50, 50, 46);
const HEX_INNER_PATH = buildRoundedHexPath(50, 50, 36);

export const RoundedHexEmblemShape: EmblemShapeStrategy = ({
  size,
  fillColor,
  innerFillColor,
}) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
    <Path d={HEX_OUTER_PATH} fill={fillColor} />
    {innerFillColor ? <Path d={HEX_INNER_PATH} fill={innerFillColor} /> : null}
  </Svg>
);

export const DEFAULT_EMBLEM_SHAPE: EmblemShapeStrategy = RoundedHexEmblemShape;

export interface EmblemMedalProps {
  readonly color: string;
  readonly size?: number;
  readonly isDark?: boolean;
  readonly shapeStrategy?: EmblemShapeStrategy;
  readonly icon: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

/**
 * Unified bi-layer geometric emblem medal shared across modals and end-game screens.
 * Separates the geometric silhouette (Strategy) from the centered semantic glyph.
 */
export function EmblemMedal({
  color,
  size = 58,
  isDark = false,
  shapeStrategy = DEFAULT_EMBLEM_SHAPE,
  icon,
  style,
  testID,
}: EmblemMedalProps) {
  const innerFillColor = withAlpha('#FFFFFF', isDark ? '24' : '33');

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          width: size,
          height: size,
          shadowColor: color,
        },
        style,
      ]}
    >
      {shapeStrategy({
        size,
        fillColor: color,
        innerFillColor,
      })}
      <View pointerEvents="none" style={styles.iconLayer}>
        {icon}
      </View>
    </View>
  );
}

export interface ShapeMarkerProps {
  readonly color: string;
  readonly size?: number;
  readonly shapeStrategy?: EmblemShapeStrategy;
  readonly testID?: string;
}

/**
 * Compact geometric marker (e.g. objective progress indicators) that reuses the
 * same EmblemShapeStrategy as EmblemMedal for suite-wide shape consistency.
 */
export function ShapeMarker({
  color,
  size = 12,
  shapeStrategy = DEFAULT_EMBLEM_SHAPE,
  testID,
}: ShapeMarkerProps) {
  return (
    <View testID={testID} style={[styles.marker, { width: size, height: size }]}>
      {shapeStrategy({ size, fillColor: color })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 4,
  },
  iconLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
