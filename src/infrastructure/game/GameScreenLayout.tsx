import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  STANDARD_SOUND_EFFECTS,
  type ITextCatalog,
  type LocaleCode,
} from '../../application/ports';
import { useSoundEffects } from '../audio';
import { computeHomeLayoutMetrics } from '../homeLayout';
import {
  AnimatedFade,
  AnimatedPulse,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useReducedMotion,
} from '../motion';
import {
  BORDER_WIDTH,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';
import { HEADER_ACTION_ICON_SIZE, HeaderIconButton, MenuScreenShell } from '../ui';
import { PauseBarsIcon } from '../ui-icons/PauseIcons';
import { BackArrowIcon } from '../ui-icons/SettingsIcons';
import {
  GameInfoIcon,
  GameTutorialSheet,
  buildGameTutorialContent,
  resolveGameTutorialVariant,
  type GameTutorialContent,
} from './GameTutorialSheet';

export interface GamePrimaryMetric {
  readonly key: string;
  readonly label: string;
  readonly value: string | number;
  readonly subtitle?: string;
  readonly subtitleTestID?: string;
  readonly accented?: boolean;
  readonly labelAccentColor?: string;
  readonly valueAccentColor?: string;
  readonly topAccessory?: ReactNode;
  readonly reserveTopAccessorySpace?: boolean;
  readonly testID?: string;
  readonly accessibilityLabel?: string;
}

export interface GameStatItem {
  readonly key: string;
  readonly label: string;
  readonly value: string | number;
  readonly testID?: string;
}

export interface GameScreenLayoutProps {
  readonly title: string;
  readonly titleBadge?: ReactNode;
  readonly gameId?: string;
  readonly textCatalog?: ITextCatalog;
  readonly locale?: LocaleCode;
  readonly tutorial?: GameTutorialContent;
  readonly backLabel?: string;
  readonly backTestID?: string;
  readonly pauseLabel: string;
  readonly pauseTestID?: string;
  readonly transitionKey: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly accentColor: string;
  readonly primaryMetrics: readonly GamePrimaryMetric[];
  readonly metricsHeader?: ReactNode;
  readonly metricsFooter?: ReactNode;
  readonly scoreShimmerTriggerKey?: number;
  readonly feedbackText?: string | null;
  readonly feedbackTriggerKey?: string;
  readonly feedbackNode?: ReactNode;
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
  titleBadge,
  gameId,
  textCatalog,
  locale,
  tutorial,
  backLabel = 'Back',
  backTestID = 'game-back-button',
  pauseLabel,
  pauseTestID = 'game-pause-button',
  transitionKey,
  theme,
  isDark,
  accentColor,
  primaryMetrics,
  metricsHeader,
  metricsFooter,
  scoreShimmerTriggerKey = 0,
  feedbackText = null,
  feedbackTriggerKey = 'feedback',
  feedbackNode,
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
  const reduceMotion = useReducedMotion();
  const sfx = useSoundEffects();
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const resolvedTutorial = useMemo(() => {
    if (tutorial) return tutorial;
    if (!gameId || !textCatalog || !locale) return null;
    const variant = resolveGameTutorialVariant(gameId);
    if (!variant) return null;
    return buildGameTutorialContent(variant, title, textCatalog, locale);
  }, [tutorial, gameId, textCatalog, locale, title]);
  const [shimmerProgress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (scoreShimmerTriggerKey <= 0 || reduceMotion) {
      return undefined;
    }
    shimmerProgress.setValue(0);
    const anim = Animated.timing(shimmerProgress, {
      toValue: 1,
      duration: 760,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [scoreShimmerTriggerKey, reduceMotion, shimmerProgress]);

  const shimmerTranslateX = shimmerProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-220, 260],
  });
  const shimmerOpacity = shimmerProgress.interpolate({
    inputRange: [0, 0.25, 0.75, 1],
    outputRange: [0, 0.36, 0.28, 0],
  });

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
            <HeaderIconButton
              testID={backTestID}
              accessibilityLabel={backLabel}
              onPress={onBackPress}
            >
              <BackArrowIcon color={theme.textPrimary} size={HEADER_ACTION_ICON_SIZE} />
            </HeaderIconButton>
          ) : (
            <View style={styles.headerSpacer} />
          )}

          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {titleBadge ?? null}
            {resolvedTutorial ? (
              <Pressable
                testID="game-tutorial-info-button"
                accessibilityRole="button"
                accessibilityLabel={resolvedTutorial.buttonAccessibilityLabel}
                hitSlop={10}
                onPress={() => {
                  sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                  setIsTutorialOpen(true);
                }}
                style={({ pressed }) => [
                  styles.infoButton,
                  pressed && styles.infoButtonPressed,
                ]}
              >
                <GameInfoIcon color={theme.textSecondary} size={18} />
              </Pressable>
            ) : null}
          </View>

          <HeaderIconButton
            testID={pauseTestID}
            accessibilityLabel={pauseLabel}
            onPress={onPausePress}
          >
            <PauseBarsIcon color={theme.textPrimary} size={HEADER_ACTION_ICON_SIZE} />
          </HeaderIconButton>
        </View>
      }
      overlay={
        overlay || (isTutorialOpen && resolvedTutorial) ? (
          <>
            {overlay}
            {isTutorialOpen && resolvedTutorial ? (
              <GameTutorialSheet
                content={resolvedTutorial}
                accentColor={accentColor}
                theme={theme}
                isDark={isDark}
                onClose={() => {
                  sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                  setIsTutorialOpen(false);
                }}
              />
            ) : null}
          </>
        ) : undefined
      }
    >
      <View style={styles.body}>
        <View style={styles.scoreSection}>
          {metricsHeader ? (
            <View style={styles.metricsHeader}>{metricsHeader}</View>
          ) : null}
          {scoreShimmerTriggerKey > 0 && !reduceMotion ? (
            <View pointerEvents="none" style={styles.shimmerClip}>
              <Animated.View
                testID="score-record-shimmer"
                style={[
                  styles.shimmerBeam,
                  {
                    opacity: shimmerOpacity,
                    transform: [{ translateX: shimmerTranslateX }, { skewX: '-18deg' }],
                  },
                ]}
              />
            </View>
          ) : null}
          <View
            style={[
              styles.scores,
              primaryMetrics.length >= 3 && styles.scoresCompact,
            ]}
          >
            {primaryMetrics.map((metric, idx) => {
              const hasTopSlot = primaryMetrics.some(
                (item) => Boolean(item.topAccessory) || Boolean(item.reserveTopAccessorySpace),
              );
              const isCompact = primaryMetrics.length >= 3;
              return (
                <View
                  key={metric.key}
                  style={[styles.metricGroup, isCompact && styles.metricGroupCompact]}
                >
                  {idx > 0 ? (
                    <View
                      style={[
                        styles.scoreDivider,
                        isCompact && styles.scoreDividerCompact,
                        hasTopSlot && styles.scoreDividerWithTopSlot,
                      ]}
                    />
                  ) : null}
                  <View
                    style={[
                      styles.scoreColumn,
                      isCompact && styles.scoreColumnCompact,
                    ]}
                  >
                    {hasTopSlot ? (
                      <View style={styles.topAccessorySlot}>
                        {metric.topAccessory ?? null}
                      </View>
                    ) : null}
                    <Text
                      style={[
                        styles.scoreLabel,
                        metric.labelAccentColor ? { color: metric.labelAccentColor } : null,
                      ]}
                    >
                      {metric.label}
                    </Text>
                    <AnimatedPulse
                      triggerKey={String(metric.value)}
                      fromScale={1.14}
                      spring={MOTION_SPRINGS.snappy}
                      reduceMotion={reduceMotion}
                    >
                      <Text
                        testID={metric.testID}
                        accessibilityLabel={metric.accessibilityLabel}
                        style={[
                          metric.accented ? styles.accentValue : styles.primaryValue,
                          isCompact && styles.compactValue,
                          metric.valueAccentColor ? { color: metric.valueAccentColor } : null,
                        ]}
                      >
                        {metric.value}
                      </Text>
                    </AnimatedPulse>
                    {metric.subtitle ? (
                      <Text
                        testID={metric.subtitleTestID}
                        style={styles.metricSubtitle}
                        numberOfLines={1}
                      >
                        {metric.subtitle}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
          {metricsFooter ? (
            <View style={styles.metricsFooter}>{metricsFooter}</View>
          ) : null}
        </View>

        <View style={styles.feedbackSlot}>
          {feedbackNode !== undefined ? (
            feedbackNode
          ) : feedbackText ? (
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
      maxWidth: 480,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s3,
    },
    headerSpacer: {
      width: SPACING.touchTargetMin,
      height: SPACING.touchTargetMin,
    },
    titleRow: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s2,
    },
    title: {
      flexShrink: 1,
      minWidth: 0,
      textAlign: 'center',
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: 24,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.3,
    },
    infoButton: {
      width: 26,
      height: 26,
      borderRadius: RADIUS.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
    infoButtonPressed: {
      opacity: 0.6,
    },
    scoreSection: {
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: SPACING.s3,
      paddingBottom: SPACING.s1,
      position: 'relative',
      overflow: 'hidden',
    },
    metricsHeader: {
      width: '100%',
      alignItems: 'center',
      marginBottom: SPACING.s2,
    },
    metricsFooter: {
      width: '100%',
      alignItems: 'center',
      marginTop: SPACING.s2,
    },
    shimmerClip: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    shimmerBeam: {
      width: 96,
      height: '120%',
      backgroundColor: theme.modeAccents.amber ?? theme.warning,
    },
    scores: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'center',
      gap: SPACING.s6,
    },
    scoresCompact: {
      gap: SPACING.s3,
    },
    metricGroup: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: SPACING.s6,
    },
    metricGroupCompact: {
      gap: SPACING.s3,
    },
    scoreDivider: {
      width: BORDER_WIDTH.thin,
      height: 36,
      alignSelf: 'center',
      backgroundColor: theme.borderDefault,
    },
    scoreDividerCompact: {
      height: 30,
    },
    scoreDividerWithTopSlot: {
      marginTop: 14,
    },
    scoreColumn: {
      alignItems: 'center',
      minWidth: 84,
    },
    scoreColumnCompact: {
      minWidth: 68,
    },
    topAccessorySlot: {
      height: 16,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 2,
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
    compactValue: {
      fontSize: 28,
      lineHeight: 34,
    },
    metricSubtitle: {
      marginTop: 2,
      fontSize: TYPOGRAPHY.overline.fontSize,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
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
      height: 46,
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: SPACING.s1,
      overflow: 'visible',
      zIndex: 10,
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
