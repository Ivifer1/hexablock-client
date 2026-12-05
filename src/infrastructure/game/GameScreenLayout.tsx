import { useMemo, useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { computeHomeLayoutMetrics } from '../homeLayout';
import {
  AnimatedFade,
  AnimatedPulse,
  AnimatedScale,
  MOTION_SPRINGS,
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
import { MenuScreenShell } from '../ui';
import { PauseBarsIcon } from '../ui-icons/PauseIcons';
import { BackArrowIcon } from '../ui-icons/SettingsIcons';

export interface GamePrimaryMetric {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly accented?: boolean;
  readonly accessibilityLabel?: string;
}

export interface GameStatItem {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  readonly testID?: string;
}

export interface GameScreenLayoutProps {
  readonly title: string;
  readonly backLabel?: string;
  readonly backTestID?: string;
  readonly pauseLabel: string;
  readonly pauseTestID?: string;
  readonly transitionKey: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly accentColor: string;
  readonly primaryMetrics: readonly GamePrimaryMetric[];
  readonly feedbackText: string | null;
  readonly feedbackTriggerKey: string;
  readonly stats: readonly GameStatItem[];
  readonly board: ReactNode;
  readonly tray: ReactNode;
  readonly overlay?: ReactNode;
  readonly onBackPress?: () => void;
  readonly onPausePress: () => void;
}

/**
 * Shared gameplay layout shell for all HexaBlock variants (Hexa Lines, Hexa Sort,
 * Hexa Fit, Hexa Merge). Guarantees consistent header (title + pause), primary
 * metrics, feedback slot, centered board area, secondary stats bar, and tray area
 * while letting each variant customize its own metrics, board, and controls (OCP / DRY).
 */
export function GameScreenLayout({
  title,
  backLabel = 'Back',
  backTestID = 'game-back-button',
  pauseLabel,
  pauseTestID = 'game-pause-button',
  transitionKey,
  theme,
  isDark,
  accentColor,
  primaryMetrics,
  feedbackText,
  feedbackTriggerKey,
  stats,
  board,
  tray,
  overlay,
  onBackPress,
  onPausePress,
}: GameScreenLayoutProps) {
  const styles = useMemo(() => createStyles(theme, accentColor), [theme, accentColor]);
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const layout = computeHomeLayoutMetrics(
    viewportWidth,
    viewportHeight,
    Platform.OS,
    Platform.OS === 'android' ? RNStatusBar.currentHeight ?? 0 : 0,
  );
  const [isBackPressed, setIsBackPressed] = useState(false);
  const [isPausePressed, setIsPausePressed] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <MenuScreenShell
      theme={theme}
      isDark={isDark}
      horizontalPadding={layout.horizontalPadding}
      topSafeInset={layout.topSafeInset}
      bodyPaddingTop={SPACING.s2}
      bodyPaddingBottom={layout.bottomSafeInset + SPACING.s3}
      transitionKey={transitionKey}
      header={
        <View style={styles.hud}>
          {onBackPress ? (
            <AnimatedScale
              scale={isBackPressed ? 0.92 : 1}
              spring={MOTION_SPRINGS.snappy}
              reduceMotion={reduceMotion}
            >
              <Pressable
                testID={backTestID}
                accessibilityRole="button"
                accessibilityLabel={backLabel}
                onPress={onBackPress}
                onPressIn={() => setIsBackPressed(true)}
                onPressOut={() => setIsBackPressed(false)}
                style={styles.pauseBtn}
              >
                <BackArrowIcon color={theme.textPrimary} size={ICON_SIZE.md} />
              </Pressable>
            </AnimatedScale>
          ) : null}

          <Text style={[styles.title, onBackPress && styles.titleCentered]} numberOfLines={1}>
            {title}
          </Text>

          <AnimatedScale
            scale={isPausePressed ? 0.92 : 1}
            spring={MOTION_SPRINGS.snappy}
            reduceMotion={reduceMotion}
          >
            <Pressable
              testID={pauseTestID}
              accessibilityRole="button"
              accessibilityLabel={pauseLabel}
              onPress={onPausePress}
              onPressIn={() => setIsPausePressed(true)}
              onPressOut={() => setIsPausePressed(false)}
              style={styles.pauseBtn}
            >
              <PauseBarsIcon color={theme.textPrimary} size={ICON_SIZE.md} />
            </Pressable>
          </AnimatedScale>
        </View>
      }
      overlay={overlay}
    >
      <View style={styles.body}>
        <View style={styles.scoreSection}>
          <View style={styles.scores}>
            {primaryMetrics.map((metric, idx) => (
              <View key={metric.key} style={styles.metricGroup}>
                {idx > 0 ? <View style={styles.scoreDivider} /> : null}
                <View style={styles.scoreColumn}>
                  <Text style={styles.scoreLabel}>{metric.label}</Text>
                  <AnimatedPulse
                    triggerKey={metric.value}
                    fromScale={1.14}
                    spring={MOTION_SPRINGS.snappy}
                    reduceMotion={reduceMotion}
                  >
                    <Text
                      accessibilityLabel={metric.accessibilityLabel}
                      style={metric.accented ? styles.accentValue : styles.primaryValue}
                    >
                      {metric.value}
                    </Text>
                  </AnimatedPulse>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.feedbackSlot}>
          {feedbackText ? (
            <AnimatedFade
              triggerKey={feedbackTriggerKey}
              animateOnMount
              fromOpacity={0}
              fromScale={0.94}
              durationMs={MOTION_TIMINGS.cardFade.durationMs}
              reduceMotion={reduceMotion}
              style={styles.feedbackBadge}
            >
              <Text testID="game-feedback-badge" style={styles.feedbackText}>
                {feedbackText}
              </Text>
            </AnimatedFade>
          ) : null}
        </View>

        <View style={styles.boardSection}>{board}</View>

        {stats.length > 0 ? (
          <View style={styles.statsBar}>
            {stats.map((stat, idx) => (
              <View key={stat.key} style={styles.statGroup}>
                {idx > 0 ? <View style={styles.statDivider} /> : null}
                <View style={styles.statPill}>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                  <Text testID={stat.testID} style={styles.statValue}>
                    {stat.value}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.traySection}>{tray}</View>
      </View>
    </MenuScreenShell>
  );
}

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    hud: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s3,
    },
    pauseBtn: {
      width: SPACING.touchTargetMin,
      height: SPACING.touchTargetMin,
      borderRadius: RADIUS.md,
      backgroundColor: theme.surface,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      alignItems: 'center',
      justifyContent: 'center',
      ...theme.shadowLow,
    },
    title: {
      flex: 1,
      minWidth: 0,
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: 24,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.3,
    },
    titleCentered: {
      textAlign: 'center',
    },
    scoreSection: {
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: SPACING.s4,
      paddingBottom: SPACING.s1,
    },
    scores: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s6,
    },
    metricGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s6,
    },
    scoreDivider: {
      width: BORDER_WIDTH.thin,
      height: 36,
      backgroundColor: theme.borderDefault,
    },
    scoreColumn: {
      alignItems: 'center',
      minWidth: 84,
    },
    scoreLabel: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: TYPOGRAPHY.overline.fontWeight,
      letterSpacing: LETTER_SPACING.overline,
      textTransform: 'uppercase',
      color: theme.textSecondary,
      marginBottom: 2,
    },
    primaryValue: {
      fontSize: 34,
      lineHeight: 40,
      fontWeight: '800',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    accentValue: {
      fontSize: 34,
      lineHeight: 40,
      fontWeight: '800',
      color: accentColor,
      fontVariant: ['tabular-nums'],
    },
    body: {
      flex: 1,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'space-between',
      userSelect: 'none',
    } as Record<string, unknown>,
    feedbackSlot: {
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: SPACING.s1,
    },
    feedbackBadge: {
      paddingHorizontal: SPACING.s3,
      paddingVertical: 5,
      borderRadius: RADIUS.sm,
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.subtle),
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.borderDefault, accentColor, TINT_RATIO.strong),
    },
    feedbackText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: accentColor,
      fontVariant: ['tabular-nums'],
    },
    boardSection: {
      flex: 1,
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },
    statsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s4,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s2,
      marginTop: SPACING.s1,
      marginBottom: SPACING.s3,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surfaceSubdued,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
    },
    statGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s4,
    },
    statPill: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: SPACING.s2,
    },
    statDivider: {
      width: BORDER_WIDTH.thin,
      height: 14,
      backgroundColor: theme.borderDefault,
    },
    statLabel: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: TYPOGRAPHY.overline.fontWeight,
      letterSpacing: LETTER_SPACING.overline,
      textTransform: 'uppercase',
      color: theme.textSecondary,
    },
    statValue: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    traySection: {
      width: '100%',
      alignItems: 'center',
      paddingTop: SPACING.s2,
    },
  });
}
