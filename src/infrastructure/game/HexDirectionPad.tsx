import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { HexDirection } from '../../domain/topology/hex-direction';
import { AnimatedScale, MOTION_SPRINGS, useReducedMotion } from '../motion';
import {
  RADIUS,
  SPACING,
  blendHex,
  type Theme,
} from '../theme';
import {
  ChevronUpActionIcon,
  ControlsPadIcon,
  HexDirectionArrowIcon,
  UndoActionIcon,
} from '../ui-icons/GameActionIcons';
import { GameActionBar } from './GameActionBar';

export interface HexDirectionPadProps {
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark?: boolean;
  readonly canUndo: boolean;
  readonly disabled?: boolean;
  readonly showDirections: boolean;
  readonly undoLabel: string;
  readonly showControlsLabel: string;
  readonly hideControlsLabel: string;
  readonly directionLabels: Readonly<Record<HexDirection, string>>;
  readonly onSlide: (direction: HexDirection) => void;
  readonly onUndo: () => void;
  readonly onToggleDirections: () => void;
}

interface DirectionButtonConfig {
  readonly direction: HexDirection;
  readonly angleDeg: number;
}

const TOP_ROW: readonly DirectionButtonConfig[] = [
  { direction: HexDirection.NORTHWEST, angleDeg: 240 },
  { direction: HexDirection.NORTHEAST, angleDeg: 300 },
];

const MIDDLE_ROW: readonly DirectionButtonConfig[] = [
  { direction: HexDirection.WEST, angleDeg: 180 },
  { direction: HexDirection.EAST, angleDeg: 0 },
];

const BOTTOM_ROW: readonly DirectionButtonConfig[] = [
  { direction: HexDirection.SOUTHWEST, angleDeg: 120 },
  { direction: HexDirection.SOUTHEAST, angleDeg: 60 },
];

const KEY_WIDTH = 48;
const KEY_HEIGHT = 38;
const KEY_BORDER_WIDTH = 1.5;
const PAD_EXPANDED_HEIGHT = 136;
const PAD_OPEN_MS = 230;
const PAD_CLOSE_MS = 190;

interface DirectionKeyButtonProps {
  readonly config: DirectionButtonConfig;
  readonly label: string;
  readonly active: boolean;
  readonly disabled: boolean;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly accentColor: string;
  readonly reduceMotion: boolean;
  readonly onSlide: (direction: HexDirection) => void;
}

function DirectionKeyButton({
  config,
  label,
  active,
  disabled,
  theme,
  isDark,
  accentColor,
  reduceMotion,
  onSlide,
}: DirectionKeyButtonProps) {
  const [pressed, setPressed] = useState(false);
  const isDisabled = disabled || !active;
  const baseBorder = isDark ? theme.borderStrong : theme.borderDefault;
  const pressedBg = blendHex(theme.surface, accentColor, isDark ? 0.2 : 0.14);

  return (
    <AnimatedScale
      scale={pressed && !isDisabled ? 0.91 : 1}
      spring={MOTION_SPRINGS.snappy}
      reduceMotion={reduceMotion}
    >
      <Pressable
        testID={active ? `merge-dir-${config.direction}` : undefined}
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={isDisabled}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onPress={() => onSlide(config.direction)}
        style={[
          styles.dirBtn,
          {
            backgroundColor: pressed && !isDisabled ? pressedBg : theme.surface,
            borderColor: pressed && !isDisabled ? accentColor : baseBorder,
          },
          disabled ? styles.btnDisabled : null,
        ]}
      >
        <HexDirectionArrowIcon
          angleDeg={config.angleDeg}
          color={pressed && !isDisabled ? accentColor : theme.textPrimary}
          size={17}
        />
      </Pressable>
    </AnimatedScale>
  );
}

function CenterHexMarker({ color }: { readonly color: string }) {
  return (
    <View pointerEvents="none" style={styles.centerMarker}>
      <Svg width={20} height={20} viewBox="0 0 24 24">
        <Polygon
          points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5"
          fill={color}
          fillOpacity={0.18}
          stroke={color}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

/**
 * HexDirectionPad (Infrastructure UI Component - P-14)
 *
 * Displays the unified Undo and Controls toggle bar above a smoothly
 * collapsible 6-direction hexagonal pad (Neo-Crisp style, animated height +
 * slide + fade on both enter and exit so the module glides cleanly upward).
 */
export function HexDirectionPad({
  accentColor,
  theme,
  isDark = false,
  canUndo,
  disabled = false,
  showDirections,
  undoLabel,
  showControlsLabel,
  hideControlsLabel,
  directionLabels,
  onSlide,
  onUndo,
  onToggleDirections,
}: HexDirectionPadProps) {
  const reduceMotion = useReducedMotion();
  const [shouldRenderPad, setShouldRenderPad] = useState(showDirections);
  const [expandAnim] = useState(() => new Animated.Value(showDirections ? 1 : 0));

  if (showDirections && !shouldRenderPad) {
    setShouldRenderPad(true);
  }

  useEffect(() => {
    if (reduceMotion) {
      expandAnim.setValue(showDirections ? 1 : 0);
      return undefined;
    }

    const anim = Animated.timing(expandAnim, {
      toValue: showDirections ? 1 : 0,
      duration: showDirections ? PAD_OPEN_MS : PAD_CLOSE_MS,
      easing: showDirections ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: false,
    });

    anim.start(({ finished }) => {
      if (finished && !showDirections) {
        setShouldRenderPad(false);
      }
    });

    return () => anim.stop();
  }, [showDirections, reduceMotion, expandAnim]);

  const isPadRendered = reduceMotion ? showDirections : shouldRenderPad;

  const animatedPadHeight = useMemo(
    () =>
      expandAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, PAD_EXPANDED_HEIGHT],
      }),
    [expandAnim],
  );

  const animatedPadTranslateY = useMemo(
    () =>
      expandAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [14, 0],
      }),
    [expandAnim],
  );

  const animatedPadScale = useMemo(
    () =>
      expandAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.92, 1],
      }),
    [expandAnim],
  );

  const undoDisabled = disabled || !canUndo;
  const toggleLabel = showDirections ? hideControlsLabel : showControlsLabel;

  const renderKey = (config: DirectionButtonConfig) => (
    <DirectionKeyButton
      key={config.direction}
      config={config}
      label={directionLabels[config.direction]}
      active={showDirections}
      disabled={disabled}
      theme={theme}
      isDark={isDark}
      accentColor={accentColor}
      reduceMotion={reduceMotion}
      onSlide={onSlide}
    />
  );

  return (
    <View testID="hex-direction-pad" style={styles.container}>
      <GameActionBar
        theme={theme}
        isDark={isDark}
        accentColor={accentColor}
        actions={[
          {
            key: 'undo',
            testID: 'merge-undo-button',
            label: undoLabel,
            disabled: undoDisabled,
            soundEffect: 'none',
            leftIcon: ({ color, size }) => <UndoActionIcon color={color} size={size} />,
            onPress: onUndo,
          },
          {
            key: 'toggle-controls',
            testID: 'merge-toggle-controls-button',
            label: toggleLabel,
            active: showDirections,
            leftIcon: ({ color, size }) =>
              showDirections ? (
                <ChevronUpActionIcon color={color} size={size} />
              ) : (
                <ControlsPadIcon color={color} size={size} />
              ),
            onPress: onToggleDirections,
          },
        ]}
      />

      {isPadRendered ? (
        <Animated.View
          pointerEvents={showDirections ? 'auto' : 'none'}
          style={[
            styles.padCollapseContainer,
            {
              height: animatedPadHeight,
              opacity: expandAnim,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.padGrid,
              {
                transform: [
                  { translateY: animatedPadTranslateY },
                  { scale: animatedPadScale },
                ],
              },
            ]}
          >
            <View style={styles.diagonalRow}>{TOP_ROW.map(renderKey)}</View>
            <View style={styles.middleRow}>
              {renderKey(MIDDLE_ROW[0])}
              <CenterHexMarker color={accentColor} />
              {renderKey(MIDDLE_ROW[1])}
            </View>
            <View style={styles.diagonalRow}>{BOTTOM_ROW.map(renderKey)}</View>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.s1,
  },
  padCollapseContainer: {
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  padGrid: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: SPACING.s2,
  },
  diagonalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s3,
  },
  middleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s3,
  },
  centerMarker: {
    width: 28,
    height: KEY_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dirBtn: {
    width: KEY_WIDTH,
    height: KEY_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: KEY_BORDER_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.4,
  },
});
