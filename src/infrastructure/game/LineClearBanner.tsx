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

/**
 * Compact, design-system-aligned floating toast displayed briefly near the top
 * of the board when 1 or more lines are cleared without obstructing gameplay.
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
  const styles = useMemo(() => createStyles(theme, accentColor), [theme, accentColor]);
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(8));

  useEffect(() => {
    if (linesCleared <= 0 || triggerKey <= 0) return;

    opacity.setValue(0);
    translateY.setValue(reduceMotion ? 0 : 8);

    const anim = Animated.sequence([
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: reduceMotion ? 80 : 120,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: reduceMotion ? 0 : 140,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(380),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: reduceMotion ? 80 : 200,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: reduceMotion ? 0 : -10,
          duration: reduceMotion ? 0 : 200,
          useNativeDriver: true,
        }),
      ]),
    ]);

    anim.start();
    return () => anim.stop();
  }, [triggerKey, linesCleared, reduceMotion, opacity, translateY]);

  if (linesCleared <= 0) return null;

  const headline =
    linesCleared >= 3
      ? `MEGA COMBO ×${linesCleared}`
      : linesCleared === 2
        ? 'COMBO ×2'
        : 'LÍNEA';

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View
        style={[
          styles.badge,
          {
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={styles.accentBar} />
        <Text selectable={false} style={styles.headline}>
          {headline}
        </Text>
        <Text selectable={false} style={styles.points}>
          +{pointsEarned}
          {streak > 1 ? ` · ×${streak}` : ''}
        </Text>
      </Animated.View>
    </View>
  );
}

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: SPACING.s2,
      right: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'flex-start',
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
      paddingVertical: 6,
      paddingHorizontal: SPACING.s3,
      borderRadius: RADIUS.md,
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.subtle),
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.borderDefault, accentColor, TINT_RATIO.strong),
      ...theme.shadowLow,
    },
    accentBar: {
      width: 3,
      height: 14,
      borderRadius: RADIUS.xs,
      backgroundColor: accentColor,
    },
    headline: {
      color: theme.textPrimary,
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '800',
      letterSpacing: LETTER_SPACING.overline,
    },
    points: {
      color: accentColor,
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
  });
}
