import { useCallback, useEffect, useMemo, useState } from 'react';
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
  STANDARD_DRAG_GHOST_HALF_SIZE,
  STANDARD_DRAG_GHOST_SIZE,
  useBoardTouchPreview,
} from './game/dragInteraction';
import { EndlessFeedbackBanner } from './game/EndlessFeedbackBanner';
import { GameScreenLayout } from './game/GameScreenLayout';
import {
  HexStackBoardSvg,
  SORT_BOARD_HEX_SIZE,
  SORT_BOARD_VIEW_SIZE,
} from './game/HexStackBoardSvg';
import { MiniStackSvg, SortStackTray } from './game/SortStackTray';
import { useHexDragAndDrop, type BoardGridLayout } from './game/useHexDragAndDrop';
import { useUndoKeyboardShortcut } from './game/useUndoKeyboardShortcut';
import { AnimatedDragGhost } from './motion';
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

const SORT_BOARD_LAYOUT: BoardGridLayout = {
  viewWidth: SORT_BOARD_VIEW_SIZE,
  viewHeight: SORT_BOARD_VIEW_SIZE,
  hexSize: SORT_BOARD_HEX_SIZE,
  offsetX: SORT_BOARD_VIEW_SIZE / 2,
  offsetY: SORT_BOARD_VIEW_SIZE / 2 + 16,
  edgeMarginPx: 24,
};

const SINGLE_STACK_CELLS = [{ q: 0, r: 0 }] as const;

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

  const cellEmptyMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const cell of view.cells) {
      map.set(cell.key, cell.tiles.length === 0);
    }
    return map;
  }, [view.cells]);

  const {
    setBoardNode,
    dragGhost,
    previewController,
    measureBoard,
    resolveCoord,
    previewAtCoord,
    clearPreview,
    startDrag,
    moveDrag,
    endDrag,
  } = useHexDragAndDrop<null>({
    layout: SORT_BOARD_LAYOUT,
    getPieceCells: () => SINGLE_STACK_CELLS,
    isCellOnBoard: (q, r) => cellEmptyMap.has(`${q},${r}`),
    isCellAvailable: (q, r) => cellEmptyMap.get(`${q},${r}`) === true,
    showOverhang: false,
  });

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

  const handleDragStart = useCallback(
    (pageX: number, pageY: number) => {
      setIsDragging(true);
      sfx?.playSfx(STANDARD_SOUND_EFFECTS.PIECE_SELECT);
      startDrag(null, pageX, pageY, { previewImmediately: true });
    },
    [startDrag, sfx],
  );

  const handleDragMove = useCallback(
    (pageX: number, pageY: number) => {
      moveDrag(null, pageX, pageY);
    },
    [moveDrag],
  );

  const handleDragEnd = useCallback(
    (pageX: number, pageY: number) => {
      setIsDragging(false);
      const coord = endDrag(null, pageX, pageY);
      if (coord) {
        void moveActions.placeAt(coord.q, coord.r);
      } else {
        moveActions.clearPreview();
      }
    },
    [endDrag, moveActions],
  );

  const handleDragCancel = useCallback(() => {
    clearPreview();
    setIsDragging(false);
    moveActions.clearPreview();
  }, [clearPreview, moveActions]);

  const handleCellPress = useCallback(
    (q: number, r: number) => {
      clearPreview();
      void moveActions.placeAt(q, r);
    },
    [clearPreview, moveActions],
  );

  const resolveDirectCoord = useCallback(
    (pageX: number, liftedPageY: number) => resolveCoord(null, pageX, liftedPageY),
    [resolveCoord],
  );

  const handleDirectPreview = useCallback(
    (q: number, r: number) => previewAtCoord(null, q, r),
    [previewAtCoord],
  );

  const boardTouchResponder = useBoardTouchPreview({
    enabled: !view.isPaused && !view.isAnimating && !view.isWon && !view.isLost,
    onMeasureBoard: measureBoard,
    resolveCoord: resolveDirectCoord,
    onPreview: handleDirectPreview,
    onClearPreview: clearPreview,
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
      gameId={view.gameId}
      textCatalog={textCatalog}
      locale={locale}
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
          subtitle: t('sort.stack_size_hint', { n: view.clearThreshold }),
          subtitleTestID: 'sort-stack-threshold',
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
          ref={setBoardNode}
          onLayout={measureBoard}
          collapsable={false}
          style={styles.boardBox}
          {...boardTouchResponder.panHandlers}
        >
          <HexStackBoardSvg
            cells={view.cells}
            activePlacement={view.activePlacement}
            activeTransfer={view.activeTransfer}
            activeClear={view.activeClear}
            moveCount={view.moveCount}
            levelNumber={view.levelNumber}
            isDark={isDark}
            theme={theme}
            previewController={previewController}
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
          isDragging={isDragging}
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
