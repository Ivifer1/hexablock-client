import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MOTION_TIMINGS, useReducedMotion } from '../motion';
import {
  blendHex,
  BORDER_WIDTH,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton } from '../ui';
import { RelicEmblem } from './RelicSvgIcons';

type TranslateFn = (key: string, params?: Readonly<Record<string, string | number>>) => string;

interface RelicBossIntroBannerProps {
  readonly level: number;
  readonly bossName: string;
  readonly bossRule: string;
  readonly targetScore: number;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly t: TranslateFn;
  readonly onDismiss: () => void;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function RelicBossIntroBanner({
  level,
  bossName,
  bossRule,
  targetScore,
  theme,
  isDark,
  t,
  onDismiss,
}: RelicBossIntroBannerProps) {
  const reduceMotion = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(reduceMotion ? 1 : 0.85));
  const [opacity] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [pulse] = useState(() => new Animated.Value(1));
  const isDismissingRef = useRef(false);

  const handleDismiss = useCallback(() => {
    if (isDismissingRef.current) return;
    isDismissingRef.current = true;
    if (reduceMotion) {
      onDismiss();
      return;
    }
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: MOTION_TIMINGS.modalExit.durationMs,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(scale, {
        toValue: 0.94,
        duration: MOTION_TIMINGS.modalExit.durationMs,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(() => {
      onDismiss();
    });
  }, [onDismiss, opacity, reduceMotion, scale]);

  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      opacity.setValue(1);
      pulse.setValue(1);
      return undefined;
    }

    const enterAnim = Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        stiffness: 200,
        damping: 16,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    enterAnim.start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.06,
          duration: 650,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 650,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => {
      enterAnim.stop();
      loop.stop();
    };
  }, [opacity, pulse, reduceMotion, scale]);

  return (
    <Animated.View
      style={[styles.backdrop, { backgroundColor: theme.backdrop, opacity }]}
    >
      <Pressable style={styles.hitArea} onPress={handleDismiss}>
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.danger,
              transform: [{ scale }],
            },
          ]}
        >
          <View
            style={[
              styles.alertBadge,
              {
                backgroundColor: blendHex(theme.surface, theme.danger, TINT_RATIO.subtle),
                borderColor: theme.danger,
              },
            ]}
          >
            <Text style={[styles.alertText, { color: theme.danger }]}>
              {t('relic.boss_badge', { n: level })}
            </Text>
          </View>

          <Animated.View style={{ transform: [{ scale: pulse }] }}>
            <RelicEmblem iconKey="crown" color={theme.danger} size={64} />
          </Animated.View>

          <Text
            style={[
              TYPOGRAPHY.title2,
              { color: theme.textPrimary, textAlign: 'center' },
            ]}
          >
            {bossName}
          </Text>

          <View
            style={[
              styles.ruleBox,
              {
                backgroundColor: blendHex(theme.surface, theme.danger, TINT_RATIO.subtle),
                borderColor: blendHex(theme.borderDefault, theme.danger, TINT_RATIO.strong),
              },
            ]}
          >
            <Text style={[styles.ruleLabel, { color: theme.danger }]}>
              {t('relic.boss_condition')}
            </Text>
            <Text
              style={[
                TYPOGRAPHY.subtitle,
                { color: theme.textPrimary, textAlign: 'center' },
              ]}
            >
              {bossRule}
            </Text>
          </View>

          <Text style={[styles.targetText, { color: theme.textSecondary }]}>
            {t('relic.stage_target', { score: targetScore })}
          </Text>

          <AppButton
            label={t('relic.boss_face')}
            size="l"
            fullWidth
            theme={theme}
            isDark={isDark}
            onPress={handleDismiss}
          />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    inset: 0,
    zIndex: 65,
  },
  hitArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.s6,
  },
  card: {
    width: '100%',
    maxWidth: 300,
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thick,
    padding: SPACING.s5,
    alignItems: 'center',
    gap: SPACING.s3,
  },
  alertBadge: {
    paddingHorizontal: SPACING.s3,
    paddingVertical: SPACING.s1,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
  },
  alertText: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.wide,
  },
  ruleBox: {
    width: '100%',
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s3,
    alignItems: 'center',
    gap: SPACING.s1,
  },
  ruleLabel: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.overline,
  },
  targetText: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
