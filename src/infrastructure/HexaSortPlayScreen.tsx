import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  BackHandler,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { SortPlayViewDTO } from '../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type ISortMoveActionsController,
  type ISortSessionController,
  type ITextCatalog,
  type IThemeController,
  type LocaleCode,
} from '../application/ports';
import { useSoundEffects } from './audio';
import {
  STANDARD_DRAG_FINGER_OFFSET_Y,
  STANDARD_DRAG_GHOST_HALF_SIZE,
  STANDARD_DRAG_GHOST_OPACITY,
  STANDARD_DRAG_GHOST_SIZE,
  measureBoardNode,
  useBoardTouchPreview,
  type BoardBounds,
  type MeasurableBoardNode,
} from './game/dragInteraction';
import { EndlessFeedbackBanner } from './game/EndlessFeedbackBanner';
import { GameScreenLayout } from './game/GameScreenLayout';
import {
  HexStackBoardSvg,
  SORT_BOARD_VIEW_SIZE,
  sortPixelToAxial,
} from './game/HexStackBoardSvg';
import { MiniStackSvg, SortStackTray } from './game/SortStackTray';
import { useUndoKeyboardShortcut } from './game/useUndoKeyboardShortcut';
import {
  AnimatedDragGhost,
  useDragGhostController,
  useReducedMotion,
} from './motion';
import {
  LETTER_SPACING,
  SPACING,
  TYPOGRAPHY,
  resolveAccentColor,
  useTheme,
} from './theme';

interface HexaSortPlayScreenProps {
  readonly view: SortPlayViewDTO;
  readonly sessionController: ISortSessionController;
  readonly moveActions: ISortMoveActionsController;
  readonly textCatalog: ITextCatalog;
  readonly themeController: IThemeController;
  readonly locale: LocaleCode;
  readonly onBack?: () => void;
  readonly onPause?: () => void;
}

function formatElapsedTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function HexaSortPlayScreen({
  view,
  sessionController,
  moveActions,
  textCatalog,
  themeController,
  locale,
  onBack,
  onPause,
}: HexaSortPlayScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const resolvedAccent = resolveAccentColor(view.accentColor, theme);
  const boardWrapperRef = useRef<ComponentRef<typeof View>>(null);
  const boardBoundsRef = useRef<BoardBounds | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [trackedLevel, setTrackedLevel] = useState(view.levelNumber);

  if (trackedLevel !== view.levelNumber || (view.moveCount === 0 && view.score === 0 && elapsedSeconds > 0)) {
    setTrackedLevel(view.levelNumber);
    setElapsedSeconds(0);
  }

  useEffect(() => {
    if (view.isPaused || view.isWon || view.isLost) {
      return undefined;
    }
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [view.isPaused, view.isWon, view.isLost]);

  const sfx = useSoundEffects();
  const reduceMotion = useReducedMotion();
  const dragGhost = useDragGhostController();

  const measureBoard = useCallback(() => {
    measureBoardNode(boardWrapperRef.current as MeasurableBoardNode | null, (bounds) => {
      boardBoundsRef.current = bounds;
    });
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (onPause) {
        onPause();
      } else {
        sessionController.togglePause();
      }
      return true;
    });
    return () => sub.remove();
  }, [sessionController, onPause]);

  const pageToAxial = useCallback(
    (pageX: number, targetPageY: number): { q: number; r: number } | null => {
      const bounds = boardBoundsRef.current;
      if (!bounds || bounds.width <= 0 || bounds.height <= 0) {
        return null;
      }
      const relX = pageX - bounds.x;
      const relY = targetPageY - bounds.y;
      if (relX < -24 || relY < -24 || relX > bounds.width + 24 || relY > bounds.height + 24) {
        return null;
      }
      const svgX = (relX / bounds.width) * SORT_BOARD_VIEW_SIZE - SORT_BOARD_VIEW_SIZE / 2;
      const svgY =
        (relY / bounds.height) * SORT_BOARD_VIEW_SIZE - (SORT_BOARD_VIEW_SIZE / 2 + 16);
      return sortPixelToAxial(svgX, svgY);
    },
    [],
  );

  const handleDragStart = useCallback(
    (pageX: number, pageY: number) => {
      measureBoard();
      setIsDragging(true);
      sfx?.playSfx(STANDARD_SOUND_EFFECTS.PIECE_SELECT);
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      dragGhost.start(pageX, liftedY, STANDARD_DRAG_GHOST_OPACITY, reduceMotion);
      const coord = pageToAxial(pageX, liftedY);
      if (coord) {
        moveActions.previewCell(coord.q, coord.r);
      }
    },
    [moveActions, dragGhost, measureBoard, pageToAxial, reduceMotion, sfx],
  );

  const handleDragMove = useCallback(
    (pageX: number, pageY: number) => {
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      dragGhost.move(pageX, liftedY, reduceMotion);
      const coord = pageToAxial(pageX, liftedY);
      if (coord) {
        moveActions.previewCell(coord.q, coord.r);
      } else {
        moveActions.clearPreview();
      }
    },
    [moveActions, dragGhost, pageToAxial, reduceMotion],
  );

  const handleDragEnd = useCallback(
    (pageX: number, pageY: number) => {
      setIsDragging(false);
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      const coord = pageToAxial(pageX, liftedY);
      if (coord) {
        void moveActions.placeAt(coord.q, coord.r);
      } else {
        moveActions.clearPreview();
      }
    },
    [moveActions, pageToAxial],
  );

  const handleDragCancel = useCallback(() => {
    setIsDragging(false);
    moveActions.clearPreview();
  }, [moveActions]);

  const handleCellPress = useCallback(
    (q: number, r: number) => {
      void moveActions.placeAt(q, r);
    },
    [moveActions],
  );

  const boardTouchResponder = useBoardTouchPreview({
    enabled: !view.isPaused && !view.isAnimating && !view.isWon && !view.isLost,
    onMeasureBoard: measureBoard,
    resolveCoord: pageToAxial,
    onPreview: useCallback((q: number, r: number) => moveActions.previewCell(q, r), [moveActions]),
    onClearPreview: useCallback(() => moveActions.clearPreview(), [moveActions]),
    onCommit: handleCellPress,
  });

  const handleBackPress = useCallback(() => {
    sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
    if (onBack) {
      onBack();
    } else {
      sessionController.exitToHome();
    }
  }, [onBack, sessionController, sfx]);

  const handlePausePress = useCallback(() => {
    sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
    if (onPause) {
      onPause();
    } else {
      sessionController.togglePause();
    }
  }, [sessionController, onPause, sfx]);

  const handleUndo = useCallback(() => {
    if (!view.canUndo || view.isPaused || view.isAnimating || view.isWon || view.isLost) {
      return;
    }
    void moveActions.undo();
  }, [moveActions, view.canUndo, view.isPaused, view.isAnimating, view.isWon, view.isLost]);

  useUndoKeyboardShortcut({
    enabled: view.canUndo && !view.isPaused && !view.isAnimating && !view.isWon && !view.isLost,
    onUndo: handleUndo,
  });

  const t = useCallback(
    (key: string, parameters?: Readonly<Record<string, string | number>>) =>
      parameters
        ? textCatalog.resolve({ key, parameters }, locale)
        : textCatalog.resolve(key, locale),
    [textCatalog, locale],
  );
  const levelHeaderLabel = `${t('sort.level_badge', { n: view.levelNumber })} / ${view.totalLevels}`;
  const hasTurnPoints = view.lastPointsEarned !== null && view.lastPointsEarned > 0;
  const sortComboMultiplier = hasTurnPoints
    ? Math.max(1, view.lastCascadeDepth, view.lastStacksCleared)
    : 0;

  return (
    <GameScreenLayout
      title={t(view.titleKey)}
      backLabel={t('common.back')}
      backTestID="sort-back-button"
      pauseLabel={t('game.pause')}
      pauseTestID="sort-pause-button"
      transitionKey="sort-gameplay-screen"
      theme={theme}
      isDark={isDark}
      accentColor={resolvedAccent}
      onBackPress={handleBackPress}
      onPausePress={handlePausePress}
      metricsHeader={
        <View style={styles.levelHeaderRow}>
          <Text
            testID="sort-level-value"
            style={[styles.levelHeaderText, { color: theme.textSecondary }]}
            numberOfLines={1}
          >
            {levelHeaderLabel}
          </Text>
        </View>
      }
      primaryMetrics={[
        {
          key: 'score',
          label: t('common.score'),
          value: String(view.score),
          accessibilityLabel: 'sort-score-value',
        },
        {
          key: 'goal',
          label: t('sort.goal_short'),
          value: `${view.goalsCompleted} / ${view.goalTarget}`,
          accented: true,
          accessibilityLabel: 'sort-goal-progress',
        },
      ]}
      feedbackNode={
        <EndlessFeedbackBanner
          triggerKey={view.moveCount}
          comboMultiplier={sortComboMultiplier}
          pointsEarned={view.lastPointsEarned ?? 0}
          accentColor={resolvedAccent}
          theme={theme}
          comboTestID="sort-combo-banner"
          labels={{
            singleLabel:
              view.lastStacksCleared > 0 ? t('sort.stack_cleared') : t('sort.cascade_single'),
            comboLabel: t('game.combo_label'),
            superComboLabel: t('game.super_combo_label'),
            megaComboLabel: t('game.mega_combo_label'),
            newBestLabel: t('common.new_best'),
          }}
        />
      }
      stats={[
        {
          key: 'moves',
          label: t('common.moves'),
          value: String(view.moveCount),
          testID: 'sort-moves-value',
        },
        {
          key: 'time',
          label: t('common.time'),
          value: formatElapsedTime(elapsedSeconds),
          testID: 'sort-time-value',
        },
      ]}
      board={
        <View
          ref={boardWrapperRef}
          onLayout={measureBoard}
          style={styles.boardBox}
          {...boardTouchResponder.panHandlers}
        >
          <HexStackBoardSvg
            cells={view.cells}
            activePlacement={view.activePlacement}
            activeTransfer={view.activeTransfer}
            activeClear={view.activeClear}
            moveCount={view.moveCount}
            isDark={isDark}
            theme={theme}
            onCellPress={handleCellPress}
          />
        </View>
      }
      tray={
        <SortStackTray
          nextStack={view.nextStack}
          nextStackLabel={t('sort.next_stack')}
          subtitleHint={t('sort.subtitle_hint')}
          undoLabel={t('sort.undo')}
          canUndo={view.canUndo}
          isAnimating={view.isAnimating}
          isDark={isDark}
          theme={theme}
          accentColor={resolvedAccent}
          onUndo={handleUndo}
          onDragStart={handleDragStart}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        />
      }
      overlay={
        isDragging ? (
          <AnimatedDragGhost
            controller={dragGhost}
            offsetX={STANDARD_DRAG_GHOST_HALF_SIZE}
            offsetY={STANDARD_DRAG_GHOST_HALF_SIZE}
            style={styles.dragGhost}
          >
            <MiniStackSvg
              stack={view.nextStack}
              isDark={isDark}
              theme={theme}
              size={STANDARD_DRAG_GHOST_SIZE}
            />
          </AnimatedDragGhost>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  levelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.s2,
  },
  levelHeaderText: {
    flexShrink: 1,
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.overline,
    textTransform: 'uppercase',
  },
  boardBox: {
    width: '100%',
    maxWidth: 380,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragGhost: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: STANDARD_DRAG_GHOST_SIZE,
    height: STANDARD_DRAG_GHOST_SIZE,
    zIndex: 50,
  },
});
