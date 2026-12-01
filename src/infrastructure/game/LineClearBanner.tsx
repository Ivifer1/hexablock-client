import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

interface LineClearBannerProps {
  readonly triggerKey: number;
  readonly linesCleared: number;
  readonly pointsEarned: number;
  readonly streak: number;
  readonly accentColor: string;
}

/**
 * React Bits-inspired spring pop + overshoot + glow burst banner displayed
 * in the center of the board whenever 1 or more lines are cleared.
 */
export function LineClearBanner({
  triggerKey,
  linesCleared,
  pointsEarned,
  streak,
  accentColor,
}: LineClearBannerProps) {
  const [scale] = useState(() => new Animated.Value(0.3));
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(18));
  const [ringScale] = useState(() => new Animated.Value(0.6));
  const [ringOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (linesCleared <= 0 || triggerKey <= 0) return;

    scale.setValue(0.35);
    opacity.setValue(0);
    translateY.setValue(18);
    ringScale.setValue(0.6);
    ringOpacity.setValue(0.75);

    const anim = Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1.08,
          friction: 5,
          tension: 140,
          useNativeDriver: false,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 140,
          useNativeDriver: false,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 200,
          useNativeDriver: false,
        }),
        Animated.timing(ringScale, {
          toValue: 1.9,
          duration: 520,
          useNativeDriver: false,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0,
          duration: 520,
          useNativeDriver: false,
        }),
      ]),
      Animated.delay(520),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(translateY, {
          toValue: -26,
          duration: 300,
          useNativeDriver: false,
        }),
      ]),
    ]);

    anim.start();
    return () => anim.stop();
  }, [triggerKey, linesCleared, scale, opacity, translateY, ringScale, ringOpacity]);

  if (linesCleared <= 0) return null;

  const headline =
    linesCleared >= 3
      ? `¡MEGA COMBO x${linesCleared}!`
      : linesCleared === 2
        ? '¡COMBO x2!'
        : '¡LÍNEA!';

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View
        style={[
          styles.burstRing,
          {
            borderColor: accentColor,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.pill,
          {
            backgroundColor: accentColor,
            opacity,
            transform: [{ scale }, { translateY }],
          },
        ]}
      >
        <Text selectable={false} style={styles.headline}>
          {headline}
        </Text>
        <Text selectable={false} style={styles.subline}>
          +{pointsEarned} pts{streak > 1 ? `  ·  Racha x${streak}` : ''}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstRing: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 5,
  },
  pill: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  headline: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  subline: {
    color: '#F8FAFC',
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 2,
  },
});
