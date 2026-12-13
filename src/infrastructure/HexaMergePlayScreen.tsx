import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  BackHandler,
  PanResponder,
  Platform,
  StatusBar as RNStatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import Svg, { Text as SvgText } from 'react-native-svg';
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
import {
  GameBoardView,
  NumericTileContentRenderer,
  boardPointToScreenPoint,
  computeBoardViewport,
} from './board';
import { HexFilledTileSvg } from './game/HexTileSvg';
import {
  EndlessFeedbackBanner,
  MilestoneMedalBadge,
  useNewBestFeedbackState,
} from './game/EndlessFeedbackBanner';
import { GameScreenLayout } from './game/GameScreenLayout';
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
import { AnimatedClearPop, useReducedMotion } from './motion';
import { blendHex, resolveAccentColor, useTheme } from './theme';

export interface HexaMergePlayScreenProps {
  readonly view: MergePlayViewDTO;
  readonly controller: IMergeGamePlayController;
  readonly textCatalog: ITextCatalog;
  readonly themeController: IThemeController;
  readonly locale: LocaleCode;
  readonly isPauseOverlayVisible?: boolean;
  readonly onBack?: () => void;
  readonly onPause?: () => void;
}

const NUMERIC_CONTENT_RENDERER = new NumericTileContentRenderer();
const HERO_TILE_MIN_VALUE = 4;
const HERO_TILE_STROKE_WIDTH = 2.4;
const RESTART_VANISH_DURATION_MS = 260;

function highlightHighestMergeTile(
  board: MergePlayViewDTO['board'],
  highestTile: number,
): MergePlayViewDTO['board'] {
  if (highestTile < HERO_TILE_MIN_VALUE) {
    return board;
  }

  let changed = false;
  const cells = board.cells.map((cell) => {
    if (!cell.occupied || !cell.visual || cell.visual.value !== highestTile) {
      return cell;
    }
    changed = true;
    const heroStroke = cell.visual.fill
      ? blendHex(cell.visual.fill, '#FFFFFF', 0.52)
      : cell.visual.stroke;
    return {
      ...cell,
      visual: {
        ...cell.visual,
        stroke: heroStroke,
        strokeWidth: HERO_TILE_STROKE_WIDTH,
      },
    };
  });

  return changed ? { ...board, cells } : board;
}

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
  onBack,
  onPause,
}: HexaMergePlayScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const resolvedAccent = resolveAccentColor(view.accentColor, theme);
  const styles = useMemo(() => createStyles(), []);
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
  const [showDirectionPad, setShowDirectionPad] = useState(false);
  const [boardSize, setBoardSize] = useState<{ readonly width: number; readonly height: number } | null>(null);
  const [completedSequenceId, setCompletedSequenceId] = useState<number | null>(null);
  const [trackedMoveCount, setTrackedMoveCount] = useState<number>(view.moveCount);
  const [prevBoardSnapshot, setPrevBoardSnapshot] = useState<MergePlayViewDTO['board']>(view.board);
  const [vanishingBoard, setVanishingBoard] = useState<MergePlayViewDTO['board'] | null>(null);
  const [vanishEpoch, setVanishEpoch] = useState<number>(0);

  if (view.moveCount !== trackedMoveCount) {
    if (view.moveCount === 0 && trackedMoveCount > 0) {
      const hadTiles = prevBoardSnapshot.cells.some((c) => c.occupied && c.visual);
      if (hadTiles) {
        setVanishingBoard(prevBoardSnapshot);
        setVanishEpoch((prev) => prev + 1);
      }
    }
    setTrackedMoveCount(view.moveCount);
    setPrevBoardSnapshot(view.board);
  } else if (view.board !== prevBoardSnapshot) {
    setPrevBoardSnapshot(view.board);
  }

  useEffect(() => {
    if (!vanishingBoard) {
      return undefined;
    }
    const timer = setTimeout(() => setVanishingBoard(null), RESTART_VANISH_DURATION_MS + 20);
    return () => clearTimeout(timer);
  }, [vanishingBoard]);

  const reservedVerticalSpace = layout.compact ? 360 : 390;
  const maxBoardSize = Math.max(
    180,
    Math.min(
      340,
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

  const highlightedBoard = useMemo(
    () => highlightHighestMergeTile(view.board, view.highestTile),
    [view.board, view.highestTile],
  );

  const displayBoard = useMemo(
    () => maskAnimatedBoardCells(highlightedBoard, activeTransition),
    [highlightedBoard, activeTransition],
  );

  const handleBackPress = useCallback(() => {
    sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
    if (onBack) {
      onBack();
    } else {
      controller.exitToHome();
    }
  }, [onBack, controller, sfx]);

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

  const newBestFeedback = useNewBestFeedbackState(view.isNewBest, view.moveCount);
  const amber = theme.modeAccents.amber ?? theme.warning;
  const mergeComboMultiplier =
    view.lastPointsEarned && view.lastPointsEarned > 0
      ? Math.max(1, view.mergeChainCount ?? 1)
      : 0;

  const feedbackNode = (
    <EndlessFeedbackBanner
      triggerKey={view.moveCount}
      comboMultiplier={mergeComboMultiplier}
      pointsEarned={view.lastPointsEarned ?? 0}
      accentColor={resolvedAccent}
      theme={theme}
      showNewBestBadge={newBestFeedback.showBadgeForCurrentMove}
      newBestTriggerKey={newBestFeedback.shimmerTriggerKey}
      milestoneValue={view.milestoneBannerValue}
      comboTestID="merge-points-badge"
      milestoneTestID="merge-milestone-banner"
      labels={{
        singleLabel: t('merge.single_merge'),
        comboLabel: t('game.combo_label'),
        superComboLabel: t('game.super_combo_label'),
        megaComboLabel: t('game.mega_combo_label'),
        newBestLabel: t('common.new_best'),
        milestoneTitle:
          view.milestoneBannerValue !== null
            ? t('merge.milestone_title', { value: view.milestoneBannerValue })
            : undefined,
        milestoneSubtitle: t('merge.milestone_subtitle'),
      }}
    />
  );

  return (
    <GameScreenLayout
      title={t(view.titleKey)}
      gameId={view.gameId}
      textCatalog={textCatalog}
      locale={locale}
      titleBadge={
        view.highestTile >= 2048 ? (
          <MilestoneMedalBadge value={2048} theme={theme} />
        ) : undefined
      }
      backLabel={t('common.back')}
      backTestID="merge-back-button"
      pauseLabel={t('game.pause')}
      pauseTestID="game-pause-button"
      transitionKey="merge-gameplay-screen"
      theme={theme}
      isDark={isDark}
      accentColor={resolvedAccent}
      onBackPress={handleBackPress}
      onPausePress={handlePausePress}
      scoreShimmerTriggerKey={newBestFeedback.shimmerTriggerKey}
      primaryMetrics={[
        {
          key: 'score',
          label: t('common.score'),
          value: view.score,
          testID: 'merge-score-value',
        },
        {
          key: 'best',
          label: view.isNewBest ? `★ ${t('common.record_short')}` : t('common.best'),
          value: view.bestScore,
          accented: true,
          labelAccentColor: view.isNewBest ? amber : undefined,
          valueAccentColor: view.isNewBest ? amber : undefined,
          testID: 'merge-best-value',
        },
      ]}
      feedbackNode={feedbackNode}
      stats={[
        {
          key: 'highest',
          label: t('merge.highest_tile'),
          value: view.highestTile,
          testID: 'merge-highest-value',
        },
        {
          key: 'moves',
          label: t('common.moves'),
          value: view.moveCount,
          testID: 'merge-moves-value',
        },
      ]}
      board={
        <View style={styles.boardSwipeArea} {...panResponder.panHandlers}>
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
            {vanishingBoard ? (() => {
              const vw = boardSize?.width ?? 320;
              const vh = boardSize?.height ?? 320;
              const vp = computeBoardViewport(vanishingBoard.bounds, vw, vh);
              const occupied = vanishingBoard.cells.filter((c) => c.occupied && c.visual);
              return (
                <View pointerEvents="none" style={styles.vanishOverlay}>
                  {occupied.map((cell) => {
                    const visual = cell.visual!;
                    const screenPt = boardPointToScreenPoint(cell.center, vp);
                    const screenX = screenPt.x;
                    const screenY = screenPt.y;
                    const screenR = cell.radius * vp.scale;
                    const boxSize = Math.ceil(screenR * 2.4);
                    const halfBox = boxSize / 2;
                    const label = String(visual.value);
                    const fontSize =
                      label.length <= 1
                        ? Math.max(10, screenR * 0.68)
                        : label.length === 2
                          ? Math.max(9, screenR * 0.58)
                          : label.length === 3
                            ? Math.max(8, screenR * 0.48)
                            : Math.max(7, screenR * 0.4);
                    return (
                      <AnimatedClearPop
                        key={`merge-vanish-${vanishEpoch}-${cell.coordKey}`}
                        triggerKey={`merge-vanish-${vanishEpoch}-${cell.coordKey}`}
                        originX={screenX - halfBox}
                        originY={screenY - halfBox}
                        liftDistance={0}
                        durationMs={RESTART_VANISH_DURATION_MS}
                        reduceMotion={reduceMotion}
                        accessibilityLabel="merge-restart-vanish"
                        style={[styles.vanishTileBox, { width: boxSize, height: boxSize }]}
                      >
                        <Svg width={boxSize} height={boxSize} viewBox={`0 0 ${boxSize} ${boxSize}`}>
                          <HexFilledTileSvg
                            cx={halfBox}
                            cy={halfBox}
                            radius={screenR}
                            colorKey="cyan"
                            fillOverride={visual.fill ?? theme.primary}
                            strokeOverride={visual.stroke ?? theme.borderStrong}
                            strokeWidthOverride={1.6}
                            theme={theme}
                            isDark={isDark}
                          />
                          <SvgText
                            x={halfBox}
                            y={halfBox + fontSize * 0.35}
                            fill={visual.textColor ?? theme.primaryFg}
                            fontSize={fontSize}
                            fontWeight="800"
                            textAnchor="middle"
                          >
                            {label}
                          </SvgText>
                        </Svg>
                      </AnimatedClearPop>
                    );
                  })}
                </View>
              );
            })() : null}
            {activeTransition ? (
              <MergeBoardMotionOverlay
                board={highlightedBoard}
                transition={activeTransition}
                width={boardSize?.width ?? 320}
                height={boardSize?.height ?? 320}
                theme={theme}
                reduceMotion={reduceMotion}
              />
            ) : null}
          </View>
        </View>
      }
      tray={
        <HexDirectionPad
          accentColor={resolvedAccent}
          theme={theme}
          isDark={isDark}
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
      }
    />
  );
}

function createStyles() {
  return StyleSheet.create({
    boardSwipeArea: {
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
      position: 'relative',
    },
    vanishOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 12,
    },
    vanishTileBox: {
      position: 'absolute',
      top: 0,
      left: 0,
    },
  });
}
