import { useEffect, useMemo, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  LETTER_SPACING,
  LIGHT_THEME,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';

interface LineClearBannerProps {
  readonly triggerKey: number;
  readonly linesCleared: number;
  readonly pointsEarned: number;
  readonly streak: number;
  readonly accentColor: string;
  readonly theme?: Theme;
}

type ComboTier = 1 | 2 | 3 | 4;

interface TierVisualConfig {
  readonly tier: ComboTier;
  readonly color: string;
  readonly headline: string;
  readonly holdMs: number;
  readonly peakScale: number;
  readonly sparkleCount: number;
  readonly isElevated: boolean;
}

const SPARKLE_OFFSETS: readonly { readonly x: number; readonly y: number; readonly size: number }[] =
  [
    { x: -18, y: -12, size: 7 },
    { x: 18, y: -12, size: 7 },
    { x: -26, y: 10, size: 5 },
    { x: 26, y: 10, size: 5 },
    { x: -8, y: -18, size: 5 },
    { x: 8, y: -18, size: 5 },
  ];

function resolveComboTierConfig(
  linesCleared: number,
  streak: number,
  accentColor: string,
  theme: Theme,
): TierVisualConfig {
  const intensity = Math.max(linesCleared, streak >= 2 ? streak : 1);

  if (intensity >= 4 || linesCleared >= 4) {
    return {
      tier: 4,
      color: theme.modeAccents.amber ?? theme.warning,
      headline: linesCleared > 1 ? `MEGA COMBO ×${linesCleared}` : `MEGA RACHA ×${streak}`,
      holdMs: 920,
      peakScale: 1.08,
      sparkleCount: 6,
      isElevated: true,
    };
  }

  if (intensity === 3) {
    return {
      tier: 3,
      color: theme.modeAccents.violet ?? accentColor,
      headline: linesCleared > 1 ? `SUPER COMBO ×${linesCleared}` : `SUPER RACHA ×${streak}`,
      holdMs: 780,
      peakScale: 1.06,
      sparkleCount: 4,
      isElevated: true,
    };
  }

  if (intensity === 2) {
    return {
      tier: 2,
      color: theme.modeAccents.emerald ?? accentColor,
      headline: linesCleared > 1 ? `COMBO ×${linesCleared}` : `RACHA ×${streak}`,
      holdMs: 640,
      peakScale: 1.04,
      sparkleCount: 2,
      isElevated: false,
    };
  }

  return {
    tier: 1,
    color: accentColor,
    headline: '¡LÍNEA!',
    holdMs: 480,
    peakScale: 1.02,
    sparkleCount: 0,
    isElevated: false,
  };
}

/**
 * Tiered, non-intrusive floating combo banner displayed near the top of the
 * board when 1 or more lines are cleared. Visual intensity scales with combo
 * and streak level without obstructing gameplay (pointerEvents="none").
 */
export function LineClearBanner({
  triggerKey,
  linesCleared,
  pointsEarned,
  streak,
  accentColor,
  theme = LIGHT_THEME,
}: LineClearBannerProps) {
  const reduceMotion = useReducedMotion();
  const tierConfig = useMemo(
    () => resolveComboTierConfig(linesCleared, streak, accentColor, theme),
    [linesCleared, streak, accentColor, theme],
  );
  const styles = useMemo(
    () => createStyles(theme, tierConfig),
    [theme, tierConfig],
  );

  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(12));
  const [scale] = useState(() => new Animated.Value(0.84));
  const [sparkleProgress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (linesCleared <= 0 || triggerKey <= 0) return;

    opacity.setValue(0);
    translateY.setValue(reduceMotion ? 0 : 12);
    scale.setValue(reduceMotion ? 1 : 0.82);
    sparkleProgress.setValue(0);

    const anim = Animated.sequence([
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: reduceMotion ? 70 : 130,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: reduceMotion ? 0 : 180,
          useNativeDriver: true,
        }),
        reduceMotion
          ? Animated.timing(scale, {
              toValue: 1,
              duration: 0,
              useNativeDriver: true,
            })
          : Animated.sequence([
              Animated.spring(scale, {
                toValue: tierConfig.peakScale,
                friction: 6,
                tension: 210,
                useNativeDriver: true,
              }),
              Animated.spring(scale, {
                toValue: 1,
                friction: 8,
                tension: 180,
                useNativeDriver: true,
              }),
            ]),
        Animated.timing(sparkleProgress, {
          toValue: 1,
          duration: reduceMotion ? 0 : 460,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(tierConfig.holdMs),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: reduceMotion ? 80 : 220,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: reduceMotion ? 0 : -14,
          duration: reduceMotion ? 0 : 220,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: reduceMotion ? 1 : 0.94,
          duration: reduceMotion ? 0 : 220,
          useNativeDriver: true,
        }),
      ]),
    ]);

    anim.start();
    return () => anim.stop();
  }, [
    triggerKey,
    linesCleared,
    reduceMotion,
    tierConfig.holdMs,
    tierConfig.peakScale,
    opacity,
    translateY,
    scale,
    sparkleProgress,
  ]);

  if (linesCleared <= 0) return null;

  const sparkles = reduceMotion
    ? []
    : SPARKLE_OFFSETS.slice(0, tierConfig.sparkleCount);
  const showStreakSubTag = linesCleared > 1 && streak > 1;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View
        testID="line-clear-banner"
        style={[
          styles.wrapper,
          {
            opacity,
            transform: [{ translateY }, { scale }],
          },
        ]}
      >
        {sparkles.map((sp, index) => {
          const spTranslateX = sparkleProgress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, sp.x],
          });
          const spTranslateY = sparkleProgress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, sp.y],
          });
          const spOpacity = sparkleProgress.interpolate({
            inputRange: [0, 0.25, 0.85, 1],
            outputRange: [0, 0.95, 0.7, 0],
          });
          return (
            <Animated.View
              key={`sparkle-${index}`}
              style={[
                styles.sparkle,
                {
                  width: sp.size,
                  height: sp.size,
                  opacity: spOpacity,
                  transform: [
                    { translateX: spTranslateX },
                    { translateY: spTranslateY },
                    { rotate: '45deg' },
                  ],
                },
              ]}
            />
          );
        })}

        <View style={styles.pill}>
          <Text selectable={false} style={styles.headline}>
            {tierConfig.headline}
          </Text>
          {showStreakSubTag ? (
            <Text selectable={false} style={styles.streakTag}>
              ×{streak}
            </Text>
          ) : null}
          <View style={styles.pointsChip}>
            <Text selectable={false} style={styles.points}>
              +{pointsEarned}
            </Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

function createStyles(theme: Theme, tierConfig: TierVisualConfig) {
  const { color, tier, isElevated } = tierConfig;
  const pillBg =
    tier >= 3
      ? blendHex(theme.surface, color, TINT_RATIO.soft)
      : blendHex(theme.surface, color, TINT_RATIO.subtle);
  const pillBorder =
    tier >= 2
      ? color
      : blendHex(theme.borderDefault, color, TINT_RATIO.strong);

  return StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: SPACING.s2,
      right: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'flex-start',
    },
    wrapper: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    sparkle: {
      position: 'absolute',
      borderRadius: 2,
      backgroundColor: color,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
      paddingVertical: tier >= 3 ? 7 : 6,
      paddingLeft: SPACING.s3,
      paddingRight: SPACING.s2,
      borderRadius: RADIUS.full,
      backgroundColor: pillBg,
      borderWidth: tier >= 2 ? BORDER_WIDTH.thick : BORDER_WIDTH.thin,
      borderColor: pillBorder,
      ...(isElevated
        ? {
            ...theme.shadowGlowPrimary,
            shadowColor: color,
          }
        : theme.shadowLow),
    },
    headline: {
      color: tier >= 3 ? color : theme.textPrimary,
      fontSize: tier >= 4 ? 14 : tier >= 3 ? 13 : TYPOGRAPHY.caption.fontSize,
      lineHeight: tier >= 3 ? 18 : TYPOGRAPHY.caption.lineHeight,
      fontWeight: '800',
      letterSpacing: LETTER_SPACING.wide,
    },
    streakTag: {
      color: color,
      fontSize: TYPOGRAPHY.overline.fontSize,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: '800',
    },
    pointsChip: {
      paddingHorizontal: SPACING.s2,
      paddingVertical: 2,
      borderRadius: RADIUS.full,
      backgroundColor: color,
    },
    points: {
      color: theme.primaryFg,
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
  });
}
