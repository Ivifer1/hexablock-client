import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  ICON_SIZE,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton, EmblemMedal } from '../ui';
import {
  BlockedNoMovesIcon,
  CrownIcon,
  TrophyIcon,
} from '../ui-icons/OutcomeIcons';

export interface OnlineMatchOutcomeViewProps {
  readonly result: 'win' | 'loss' | 'draw';
  readonly title: string;
  readonly subtitle: string;
  readonly reason: string;
  readonly youLabel: string;
  readonly opponentLabel: string;
  readonly score: number;
  readonly opponentScore: number;
  readonly backLabel: string;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onBack: () => void;
}

const CONFETTI_SPECS = [
  { x: -78, y: -38, size: 10, color: '#F59E0B', delay: 40 },
  { x: 74, y: -44, size: 9, color: '#10B981', delay: 90 },
  { x: -56, y: -64, size: 8, color: '#38BDF8', delay: 130 },
  { x: 52, y: -62, size: 11, color: '#F43F5E', delay: 70 },
  { x: -88, y: 12, size: 8, color: '#A855F7', delay: 150 },
  { x: 86, y: 10, size: 9, color: '#FBBF24', delay: 110 },
  { x: 0, y: -76, size: 10, color: '#22D3EE', delay: 60 },
] as const;

function ConfettiDot({
  x,
  y,
  size,
  color,
  delay,
  reduceMotion,
}: {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly color: string;
  readonly delay: number;
  readonly reduceMotion: boolean;
}) {
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      progress.value = 1;
      return;
    }
    progress.value = withDelay(
      delay,
      withSpring(1, { damping: 11, stiffness: 130, mass: 0.7 }),
    );
  }, [delay, progress, reduceMotion]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateX: x * progress.value },
      { translateY: y * progress.value },
      { scale: 0.4 + 0.6 * progress.value },
      { rotate: `${progress.value * 45}deg` },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: 3,
          backgroundColor: color,
        },
        animStyle,
      ]}
    />
  );
}

/**
 * Animated Victory / Defeat / Draw celebration card for online Hexa Sort matches (SRP).
 */
export function OnlineMatchOutcomeView({
  result,
  title,
  subtitle,
  reason,
  youLabel,
  opponentLabel,
  score,
  opponentScore,
  backLabel,
  accentColor,
  theme,
  isDark,
  onBack,
}: OnlineMatchOutcomeViewProps) {
  const reduceMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const cardScale = useSharedValue(reduceMotion ? 1 : 0.88);
  const cardOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const emblemScale = useSharedValue(reduceMotion ? 1 : 0.4);
  const emblemShake = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      cardScale.value = 1;
      cardOpacity.value = 1;
      emblemScale.value = 1;
      emblemShake.value = 0;
      return;
    }
    cardOpacity.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) });
    cardScale.value = withSpring(1, { damping: 14, stiffness: 160 });
    if (result === 'win') {
      emblemScale.value = withSequence(
        withSpring(1.16, { damping: 9, stiffness: 200 }),
        withRepeat(
          withSequence(
            withTiming(1.06, { duration: 650, easing: Easing.inOut(Easing.ease) }),
            withTiming(1.0, { duration: 650, easing: Easing.inOut(Easing.ease) }),
          ),
          -1,
          true,
        ),
      );
    } else if (result === 'loss') {
      emblemScale.value = withSpring(1, { damping: 15, stiffness: 180 });
      emblemShake.value = withDelay(
        180,
        withSequence(
          withTiming(-9, { duration: 65 }),
          withTiming(9, { duration: 65 }),
          withTiming(-6, { duration: 65 }),
          withTiming(6, { duration: 65 }),
          withTiming(0, { duration: 65 }),
        ),
      );
    } else {
      emblemScale.value = withSpring(1, { damping: 12, stiffness: 150 });
    }
  }, [cardOpacity, cardScale, emblemScale, emblemShake, reduceMotion, result]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ scale: cardScale.value }],
  }));

  const emblemAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: emblemScale.value }, { translateX: emblemShake.value }],
  }));

  const emblemColor =
    result === 'win' ? theme.success : result === 'loss' ? theme.danger : accentColor;
  const maxScore = Math.max(1, score, opponentScore);
  const myPct = Math.round((score / maxScore) * 100);
  const rivalPct = Math.round((opponentScore / maxScore) * 100);

  return (
    <Animated.View
      testID={`online-outcome-${result}`}
      style={[styles.wrapper, cardAnimStyle]}
    >
      <View style={styles.emblemStage}>
        {result === 'win' &&
          CONFETTI_SPECS.map((spec, index) => (
            <ConfettiDot
              key={`confetti-${index}`}
              {...spec}
              reduceMotion={reduceMotion}
            />
          ))}
        <Animated.View style={emblemAnimStyle}>
          <EmblemMedal
            testID="online-outcome-emblem"
            color={emblemColor}
            size={76}
            isDark={isDark}
            icon={
              result === 'win' ? (
                <TrophyIcon color={theme.primaryFg} size={ICON_SIZE.lg + 6} />
              ) : result === 'loss' ? (
                <BlockedNoMovesIcon color={theme.primaryFg} size={ICON_SIZE.lg + 4} />
              ) : (
                <CrownIcon color={theme.primaryFg} size={ICON_SIZE.lg + 4} />
              )
            }
          />
        </Animated.View>
      </View>

      <Text testID="online-outcome-title" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <View style={[styles.reasonPill, { backgroundColor: theme.surfaceSubdued }]}>
        <Text style={styles.reasonText}>{reason}</Text>
      </View>

      <View style={styles.scoreCard}>
        <View style={styles.scoreRow}>
          <View style={styles.scoreLabelRow}>
            <Text style={styles.playerLabel}>{youLabel}</Text>
            <Text
              style={[
                styles.scoreValue,
                { color: result === 'win' ? theme.success : theme.textPrimary },
              ]}
            >
              {score}
            </Text>
          </View>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${myPct}%`,
                  backgroundColor: result === 'win' ? theme.success : accentColor,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.scoreRow}>
          <View style={styles.scoreLabelRow}>
            <Text style={styles.playerLabel}>{opponentLabel}</Text>
            <Text
              style={[
                styles.scoreValue,
                { color: result === 'loss' ? theme.danger : theme.textPrimary },
              ]}
            >
              {opponentScore}
            </Text>
          </View>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${rivalPct}%`,
                  backgroundColor: result === 'loss' ? theme.danger : theme.textSecondary,
                },
              ]}
            />
          </View>
        </View>
      </View>

      <AppButton
        testID="online-outcome-back-button"
        theme={theme}
        isDark={isDark}
        variant="primary"
        size="l"
        label={backLabel}
        onPress={onBack}
        style={styles.backButton}
      />
    </Animated.View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    wrapper: {
      width: '100%',
      alignItems: 'center',
      gap: SPACING.s3,
      paddingVertical: SPACING.s4,
    },
    emblemStage: {
      width: 180,
      height: 112,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: 30,
      fontWeight: '800',
      color: theme.textPrimary,
      textAlign: 'center',
      letterSpacing: -0.4,
    },
    subtitle: {
      fontSize: TYPOGRAPHY.bodyLg.fontSize,
      fontWeight: '600',
      color: theme.textSecondary,
      textAlign: 'center',
    },
    reasonPill: {
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s1 + 2,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
    },
    reasonText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '700',
      color: theme.textSecondary,
      letterSpacing: LETTER_SPACING.wide,
    },
    scoreCard: {
      width: '100%',
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s4,
      gap: SPACING.s3,
      ...theme.shadowMedium,
    },
    scoreRow: {
      gap: SPACING.s1 + 2,
    },
    scoreLabelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    playerLabel: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    scoreValue: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    barTrack: {
      width: '100%',
      height: 10,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surfaceSubdued,
      overflow: 'hidden',
    },
    barFill: {
      height: '100%',
      borderRadius: RADIUS.full,
    },
    backButton: {
      width: '100%',
    },
  });
}
