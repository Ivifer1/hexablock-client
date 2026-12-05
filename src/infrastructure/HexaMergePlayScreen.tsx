import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  BackHandler,
  PanResponder,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import type { MergePlayViewDTO } from '../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type IMergeGamePlayController,
  type ITextCatalog,
  type IThemeController,
  type LocaleCode,
} from '../application/ports';
import { HexDirection } from '../domain/topology/hex-direction';
import { useSoundEffects } from './audio';
import { GameBoardView, NumericTileContentRenderer } from './board';
import { HexDirectionPad } from './game/HexDirectionPad';
import {
  MERGE_TURN_ANIMATION_TOTAL_MS,
  MergeBoardMotionOverlay,
  maskAnimatedBoardCells,
} from './game/MergeBoardMotionOverlay';
import { resolveSwipeDirection } from './game/mergeSwipeDirection';
import { useHexArrowKeyboardControls } from './game/useHexArrowKeyboardControls';
import { useUndoKeyboardShortcut } from './game/useUndoKeyboardShortcut';
import { computeHomeLayoutMetrics } from './homeLayout';
import {
  AnimatedFade,
  AnimatedPulse,
  AnimatedScale,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useReducedMotion,
} from './motion';
import {
  BORDER_WIDTH,
  ICON_SIZE,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  resolveAccentColor,
  useTheme,
  type Theme,
} from './theme';
import { MenuScreenShell } from './ui';
import { PauseBarsIcon } from './ui-icons/PauseIcons';

export interface HexaMergePlayScreenProps {
  readonly view: MergePlayViewDTO;
  readonly controller: IMergeGamePlayController;
  readonly textCatalog: ITextCatalog;
  readonly themeController: IThemeController;
  readonly locale: LocaleCode;
  readonly isPauseOverlayVisible?: boolean;
  readonly onPause?: () => void;
}

const NUMERIC_CONTENT_RENDERER = new NumericTileContentRenderer();

function createMergeSwipeResponder(
  isInteractionDisabled: boolean,
  onSlide: (direction: HexDirection) => void,
) {
  let swipeHandled = false;
  return PanResponder.create({
    onStartShouldSetPanResponder: () => !isInteractionDisabled,
    onMoveShouldSetPanResponder: (_, gestureState) =>
      !isInteractionDisabled && Math.hypot(gestureState.dx, gestureState.dy) >= 8,
    onPanResponderGrant: () => {
      swipeHandled = false;
    },
    onPanResponderMove: (_, gestureState) => {
      if (swipeHandled) {
        return;
      }
      const direction = resolveSwipeDirection(gestureState.dx, gestureState.dy);
      if (direction) {
        swipeHandled = true;
        onSlide(direction);
      }
    },
    onPanResponderRelease: (_, gestureState) => {
      if (!swipeHandled) {
        const direction = resolveSwipeDirection(gestureState.dx, gestureState.dy);
        if (direction) {
          onSlide(direction);
        }
      }
      swipeHandled = false;
    },
    onPanResponderTerminate: () => {
      swipeHandled = false;
    },
  });
}

export function HexaMergePlayScreen({
  view,
  controller,
  textCatalog,
  themeController,
  locale,
  isPauseOverlayVisible = false,
  onPause,
}: HexaMergePlayScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const resolvedAccent = resolveAccentColor(view.accentColor, theme);
  const styles = useMemo(() => createStyles(theme, resolvedAccent), [theme, resolvedAccent]);
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();

  const layout = computeHomeLayoutMetrics(
    viewportWidth,
    viewportHeight,
    Platform.OS,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0,
  );

  const t = useCallback(
    (key: string, parameters?: Readonly<Record<string, string | number>>) =>
      parameters
        ? textCatalog.resolve({ key, parameters }, locale)
        : textCatalog.resolve(key, locale),
    [textCatalog, locale],
  );
  const sfx = useSoundEffects();
  const reduceMotion = useReducedMotion();
  const [isPausePressed, setIsPausePressed] = useState(false);
  const [showDirectionPad, setShowDirectionPad] = useState(false);
  const [boardSize, setBoardSize] = useState<{ readonly width: number; readonly height: number } | null>(null);
  const [completedSequenceId, setCompletedSequenceId] = useState<number | null>(null);

  const reservedVerticalSpace = showDirectionPad
    ? layout.compact
      ? 395
      : 425
    : layout.compact
      ? 260
      : 290;
  const maxBoardSize = Math.max(
    180,
    Math.min(
      showDirectionPad ? 340 : 360,
      viewportWidth - layout.horizontalPadding * 2,
      viewportHeight - reservedVerticalSpace,
    ),
  );

  const handleBoardBoxLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.max(1, event.nativeEvent.layout.width);
    const nextHeight = Math.max(1, event.nativeEvent.layout.height);
    setBoardSize((prev) =>
      prev && prev.width === nextWidth && prev.height === nextHeight
        ? prev
        : { width: nextWidth, height: nextHeight },
    );
  }, []);

  const candidateTransition = reduceMotion ? null : (view.turnTransition ?? null);
  const activeTransition =
    candidateTransition && candidateTransition.sequenceId !== completedSequenceId
      ? candidateTransition
      : null;

  useEffect(() => {
    if (!activeTransition) {
      return undefined;
    }
    const sequenceId = activeTransition.sequenceId;
    const timer = setTimeout(() => {
      setCompletedSequenceId(sequenceId);
    }, MERGE_TURN_ANIMATION_TOTAL_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [activeTransition]);

  const displayBoard = useMemo(
    () => maskAnimatedBoardCells(view.board, activeTransition),
    [view.board, activeTransition],
  );

  const handlePausePress = useCallback(() => {
    sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
    onPause?.();
  }, [onPause, sfx]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handlePausePress();
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [handlePausePress]);

  useEffect(() => {
    if (!onPause) {
      return undefined;
    }
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        onPause();
      }
    });
    return () => {
      subscription.remove();
    };
  }, [onPause]);

  const isInteractionDisabled = view.isPaused || view.isGameOver || isPauseOverlayVisible;

  const handleSlide = useCallback(
    (direction: HexDirection) => {
      if (isInteractionDisabled) {
        return;
      }
      void controller.slide(direction);
    },
    [controller, isInteractionDisabled],
  );

  const handleUndo = useCallback(() => {
    if (isInteractionDisabled || !view.canUndo) {
      return;
    }
    void controller.undo();
  }, [controller, isInteractionDisabled, view.canUndo]);

  useUndoKeyboardShortcut({
    enabled: view.canUndo && !isInteractionDisabled,
    onUndo: handleUndo,
  });

  useHexArrowKeyboardControls({
    enabled: !isInteractionDisabled,
    onSlide: handleSlide,
  });

  const panResponder = useMemo(
    () => createMergeSwipeResponder(isInteractionDisabled, handleSlide),
    [handleSlide, isInteractionDisabled],
  );

  const directionLabels: Readonly<Record<HexDirection, string>> = useMemo(
    () => ({
      [HexDirection.EAST]: t('merge.dir.east'),
      [HexDirection.NORTHEAST]: t('merge.dir.northeast'),
      [HexDirection.NORTHWEST]: t('merge.dir.northwest'),
      [HexDirection.WEST]: t('merge.dir.west'),
      [HexDirection.SOUTHWEST]: t('merge.dir.southwest'),
      [HexDirection.SOUTHEAST]: t('merge.dir.southeast'),
    }),
    [t],
  );

  return (
    <MenuScreenShell
      theme={theme}
      isDark={isDark}
      horizontalPadding={layout.horizontalPadding}
      topSafeInset={layout.topSafeInset}
      bodyPaddingTop={SPACING.s2}
      bodyPaddingBottom={layout.bottomSafeInset + SPACING.s3}
      transitionKey="merge-gameplay-screen"
      header={
        <View style={styles.hud}>
          <Text style={styles.title} numberOfLines={1}>
            {t(view.titleKey)}
          </Text>

          <AnimatedScale
            scale={isPausePressed ? 0.92 : 1}
            spring={MOTION_SPRINGS.snappy}
            reduceMotion={reduceMotion}
          >
            <Pressable
              testID="game-pause-button"
              accessibilityRole="button"
              accessibilityLabel={t('game.pause')}
              onPress={handlePausePress}
              onPressIn={() => setIsPausePressed(true)}
              onPressOut={() => setIsPausePressed(false)}
              style={styles.pauseBtn}
            >
              <PauseBarsIcon color={theme.textPrimary} size={ICON_SIZE.md} />
            </Pressable>
          </AnimatedScale>
        </View>
      }
    >
      <View style={styles.body}>
        <View style={styles.scoreSection}>
          <View style={styles.scores}>
            <View style={styles.scoreColumn}>
              <Text style={styles.scoreLabel}>{t('common.score')}</Text>
              <AnimatedPulse
                triggerKey={String(view.score)}
                fromScale={1.14}
                spring={MOTION_SPRINGS.snappy}
                reduceMotion={reduceMotion}
              >
                <Text testID="merge-score-value" style={styles.scoreValue}>
                  {view.score}
                </Text>
              </AnimatedPulse>
            </View>

            <View style={styles.scoreDivider} />

            <View style={styles.scoreColumn}>
              <Text style={styles.scoreLabel}>{t('common.best')}</Text>
              <AnimatedPulse
                triggerKey={String(view.bestScore)}
                fromScale={1.14}
                spring={MOTION_SPRINGS.snappy}
                reduceMotion={reduceMotion}
              >
                <Text testID="merge-best-value" style={styles.bestValue}>
                  {view.bestScore}
                </Text>
              </AnimatedPulse>
            </View>
          </View>
        </View>

        <View style={styles.bannerSlot}>
          {view.milestoneBannerValue !== null ? (
            <AnimatedFade
              triggerKey={`milestone-${view.milestoneBannerValue}`}
              animateOnMount
              fromOpacity={0}
              fromScale={0.92}
              durationMs={MOTION_TIMINGS.cardFade.durationMs}
              reduceMotion={reduceMotion}
              style={styles.milestoneBanner}
            >
              <Text testID="merge-milestone-banner" style={styles.milestoneText}>
                {t('merge.milestone_banner', { value: view.milestoneBannerValue })}
              </Text>
            </AnimatedFade>
          ) : view.lastPointsEarned ? (
            <AnimatedFade
              triggerKey={`points-${view.moveCount}`}
              animateOnMount
              fromOpacity={0}
              fromScale={0.94}
              durationMs={MOTION_TIMINGS.cardFade.durationMs}
              reduceMotion={reduceMotion}
              style={styles.pointsBadge}
            >
              <Text testID="merge-points-badge" style={styles.pointsText}>
                {`+${view.lastPointsEarned} pts`}
              </Text>
            </AnimatedFade>
          ) : null}
        </View>

        <View style={styles.boardSection} {...panResponder.panHandlers}>
          <View
            style={[styles.boardBox, { maxWidth: maxBoardSize, maxHeight: maxBoardSize }]}
            onLayout={handleBoardBoxLayout}
          >
            <GameBoardView
              testID="merge-board-view"
              board={displayBoard}
              width={boardSize?.width}
              height={boardSize?.height}
              theme={theme}
              accentColor={resolvedAccent}
              contentRenderer={NUMERIC_CONTENT_RENDERER}
              accessibilityLabel={t(view.titleKey)}
            />
            {activeTransition ? (
              <MergeBoardMotionOverlay
                board={view.board}
                transition={activeTransition}
                width={boardSize?.width ?? 320}
                height={boardSize?.height ?? 320}
                theme={theme}
                reduceMotion={reduceMotion}
              />
            ) : null}
          </View>
        </View>

        <View style={styles.statsBar}>
          <View style={styles.statPill}>
            <Text style={styles.statLabel}>{t('merge.highest_tile')}</Text>
            <Text testID="merge-highest-value" style={styles.statValue}>
              {view.highestTile}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statPill}>
            <Text style={styles.statLabel}>{t('common.moves')}</Text>
            <Text testID="merge-moves-value" style={styles.statValue}>
              {view.moveCount}
            </Text>
          </View>
        </View>

        <View style={styles.controlsSection}>
          <HexDirectionPad
            accentColor={resolvedAccent}
            theme={theme}
            canUndo={view.canUndo}
            disabled={isInteractionDisabled}
            showDirections={showDirectionPad}
            undoLabel={t('merge.undo')}
            showControlsLabel={t('merge.show_controls')}
            hideControlsLabel={t('merge.hide_controls')}
            directionLabels={directionLabels}
            onSlide={handleSlide}
            onUndo={handleUndo}
            onToggleDirections={() => setShowDirectionPad((prev) => !prev)}
          />
        </View>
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
    body: {
      flex: 1,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    scoreSection: {
      width: '100%',
      alignItems: 'center',
      paddingTop: SPACING.s3,
      paddingBottom: SPACING.s1,
    },
    scores: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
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
    scoreValue: {
      fontSize: 34,
      lineHeight: 40,
      fontWeight: '800',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    bestValue: {
      fontSize: 34,
      lineHeight: 40,
      fontWeight: '800',
      color: accentColor,
      fontVariant: ['tabular-nums'],
    },
    bannerSlot: {
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: SPACING.s1,
    },
    milestoneBanner: {
      paddingHorizontal: SPACING.s4,
      paddingVertical: 6,
      borderRadius: RADIUS.full,
      backgroundColor: accentColor,
    },
    milestoneText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '800',
      color: theme.primaryFg,
    },
    pointsBadge: {
      paddingHorizontal: SPACING.s3,
      paddingVertical: 5,
      borderRadius: RADIUS.sm,
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.subtle),
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.borderDefault, accentColor, TINT_RATIO.strong),
    },
    pointsText: {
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
    boardBox: {
      width: '100%',
      maxWidth: 340,
      aspectRatio: 1,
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
      marginVertical: SPACING.s1,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surfaceSubdued,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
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
    controlsSection: {
      width: '100%',
      alignItems: 'center',
      paddingTop: SPACING.s1,
    },
  });
}
