import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AnimatedFade,
  AnimatedOutcomeConfettiDot,
  AnimatedOutcomeEmblem,
  MOTION_TIMINGS,
  useReducedMotion,
} from '../motion';
import {
  BORDER_WIDTH,
  ICON_SIZE,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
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

  const emblemColor =
    result === 'win' ? theme.success : result === 'loss' ? theme.danger : accentColor;
  const winTileBg = blendHex(theme.surface, theme.success, TINT_RATIO.soft);
  const lossTileBg = blendHex(theme.surface, theme.danger, TINT_RATIO.soft);

  return (
    <AnimatedFade
      triggerKey={`online-outcome-${result}`}
      animateOnMount
      fromOpacity={0}
      fromScale={0.9}
      durationMs={MOTION_TIMINGS.cardFade.durationMs}
      reduceMotion={reduceMotion}
      style={styles.wrapper}
    >
      <View testID={`online-outcome-${result}`} style={styles.inner}>
        <View style={styles.emblemStage}>
          {result === 'win' &&
            CONFETTI_SPECS.map((spec, index) => (
              <AnimatedOutcomeConfettiDot
                key={`confetti-${index}`}
                {...spec}
                reduceMotion={reduceMotion}
              />
            ))}
          <AnimatedOutcomeEmblem variant={result} reduceMotion={reduceMotion}>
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
          </AnimatedOutcomeEmblem>
        </View>

        <Text testID="online-outcome-title" accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={[styles.reasonPill, { backgroundColor: theme.surfaceSubdued }]}>
          <Text style={styles.reasonText}>{reason}</Text>
        </View>

        <View style={styles.scoreCard}>
          <View
            style={[
              styles.scoreColumnTile,
              {
                backgroundColor:
                  result === 'win' ? winTileBg : theme.surfaceSubdued,
              },
            ]}
          >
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

          <View
            style={[
              styles.scoreColumnTile,
              {
                backgroundColor:
                  result === 'loss' ? lossTileBg : theme.surfaceSubdued,
              },
            ]}
          >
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
        </View>

        <AppButton
          testID="online-outcome-back-button"
          theme={theme}
          isDark={isDark}
          variant="primary"
          size="l"
          fullWidth
          label={backLabel}
          onPress={onBack}
          style={styles.backButton}
        />
      </View>
    </AnimatedFade>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    wrapper: {
      width: '100%',
    },
    inner: {
      width: '100%',
      alignItems: 'center',
      gap: SPACING.s3,
      paddingVertical: SPACING.s4,
    },
    emblemStage: {
      width: 180,
      height: 108,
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
      flexDirection: 'row',
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s3,
      gap: SPACING.s3,
    },
    scoreColumnTile: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: RADIUS.lg,
      paddingVertical: SPACING.s4,
      paddingHorizontal: SPACING.s3,
      gap: SPACING.s1,
    },
    playerLabel: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      fontWeight: '800',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.overline,
    },
    scoreValue: {
      fontSize: 28,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    backButton: {
      width: '100%',
      marginTop: SPACING.s1,
    },
  });
}
