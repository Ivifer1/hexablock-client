import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  BackHandler,
  StyleSheet,
  View,
} from 'react-native';
import type { GamePlayViewDTO, TrayPieceViewDTO } from '../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type IGamePieceActionsController,
  type IGamePlayController,
  type ITextCatalog,
  type IThemeController,
  type LocaleCode,
} from '../application/ports';
import { useSoundEffects } from './audio';
import { useBoardTouchPreview } from './game/dragInteraction';
import {
  BoardScaledPieceGhostSvg,
  computeBoardGhostMetrics,
} from './game/BoardScaledPieceGhost';
import { GameScreenLayout } from './game/GameScreenLayout';
import {
  HEX_BOARD_HEX_SIZE,
  HEX_BOARD_VIEW_SIZE,
  HexBoardSvg,
  pickRandomLinesTealShade,
} from './game/HexBoardSvg';
import { useHexDragAndDrop, type BoardGridLayout } from './game/useHexDragAndDrop';
import {
  EndlessFeedbackBanner,
  useNewBestFeedbackState,
} from './game/EndlessFeedbackBanner';
import { PieceTray } from './game/PieceTray';
import { AnimatedDragGhost } from './motion';
import { resolveAccentColor, useTheme } from './theme';

interface GamePlayScreenProps {
  readonly view: GamePlayViewDTO;
  readonly controller: IGamePlayController;
  readonly pieceActions: IGamePieceActionsController;
  readonly textCatalog: ITextCatalog;
  readonly themeController: IThemeController;
  readonly locale: LocaleCode;
  readonly onBack?: () => void;
  readonly onPause?: () => void;
  readonly onElapsedSecondsChange?: (seconds: number) => void;
}

const LINES_BOARD_LAYOUT: BoardGridLayout = {
  viewWidth: HEX_BOARD_VIEW_SIZE,
  viewHeight: HEX_BOARD_VIEW_SIZE,
  hexSize: HEX_BOARD_HEX_SIZE,
  offsetX: HEX_BOARD_VIEW_SIZE / 2,
  offsetY: HEX_BOARD_VIEW_SIZE / 2,
  edgeMarginPx: 16,
};

function formatElapsedTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

interface TraySlotVisual {
  readonly pieceId: string;
  readonly colors: readonly string[];
}

function buildRandomPieceCellColors(count: number): readonly string[] {
  return Array.from({ length: count }, () => pickRandomLinesTealShade());
}

function syncTrayVisuals(
  prev: readonly (TraySlotVisual | null)[],
  tray: readonly (TrayPieceViewDTO | null)[],
  forceReset: boolean,
): readonly (TraySlotVisual | null)[] {
  let changed = forceReset || prev.length !== tray.length;
  const next = tray.map((piece, idx) => {
    if (!piece) {
      if (prev[idx] !== null) {
        changed = true;
      }
      return null;
    }
    const existing = forceReset ? null : (prev[idx] ?? null);
    if (
      existing &&
      existing.pieceId === piece.id &&
      existing.colors.length === piece.cells.length
    ) {
      return existing;
    }
    changed = true;
    return {
      pieceId: piece.id,
      colors: buildRandomPieceCellColors(piece.cells.length),
    };
  });
  return changed ? next : prev;
}

export function GamePlayScreen({
  view,
  controller,
  pieceActions,
  textCatalog,
  themeController,
  locale,
  onBack,
  onPause,
  onElapsedSecondsChange,
}: GamePlayScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const resolvedAccent = resolveAccentColor(view.accentColor, theme);

  const t = (key: string) => textCatalog.resolve(key, locale);
  const sfx = useSoundEffects();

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
    if (onPause) {
      onPause();
    } else {
      controller.togglePause();
    }
  }, [onPause, controller, sfx]);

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

  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

  const cellEmptyMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const cell of view.cells) {
      map.set(cell.key, cell.color === null);
    }
    return map;
  }, [view.cells]);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hadProgress, setHadProgress] = useState(false);

  const [pendingPlacementColors, setPendingPlacementColors] = useState<
    Readonly<Record<string, string>>
  >({});
  const [trayVisuals, setTrayVisuals] = useState<readonly (TraySlotVisual | null)[]>(() =>
    syncTrayVisuals([], view.tray, true),
  );
  const [boardCellColors, setBoardCellColors] = useState<Readonly<Record<string, string>>>({});

  const isFreshMatch = view.moveCount === 0 && view.score === 0;
  const resetMatchVisuals = isFreshMatch && hadProgress;
  if (!isFreshMatch && !hadProgress) {
    setHadProgress(true);
  } else if (resetMatchVisuals) {
    setHadProgress(false);
    setElapsedSeconds(0);
  }

  const nextTrayVisuals = syncTrayVisuals(trayVisuals, view.tray, resetMatchVisuals);
  if (nextTrayVisuals !== trayVisuals) {
    setTrayVisuals(nextTrayVisuals);
  }

  // Keep per-cell board colors in sync with occupied cells, transferring staged tray colors on placement
  let boardColorsChanged = resetMatchVisuals && Object.keys(boardCellColors).length > 0;
  const nextBoardColors: Record<string, string> = resetMatchVisuals ? {} : { ...boardCellColors };
  for (const cell of view.cells) {
    if (!cell.color) {
      if (Object.prototype.hasOwnProperty.call(nextBoardColors, cell.key)) {
        delete nextBoardColors[cell.key];
        boardColorsChanged = true;
      }
    } else if (!Object.prototype.hasOwnProperty.call(nextBoardColors, cell.key)) {
      nextBoardColors[cell.key] =
        pendingPlacementColors[cell.key] ?? pickRandomLinesTealShade();
      boardColorsChanged = true;
    }
  }
  if (boardColorsChanged) {
    setPendingPlacementColors({});
    setBoardCellColors(nextBoardColors);
  }

  const stagePlacementColors = useCallback(
    (trayIndex: number, anchorQ: number, anchorR: number) => {
      const piece = view.tray[trayIndex];
      const visual = trayVisuals[trayIndex];
      if (!piece || !visual) return;
      const staged: Record<string, string> = {};
      piece.cells.forEach((cellOffset, idx) => {
        const key = `${anchorQ + cellOffset.q},${anchorR + cellOffset.r}`;
        staged[key] = visual.colors[idx] ?? pickRandomLinesTealShade();
      });
      setPendingPlacementColors(staged);
    },
    [view.tray, trayVisuals],
  );

  useEffect(() => {
    onElapsedSecondsChange?.(elapsedSeconds);
  }, [elapsedSeconds, onElapsedSecondsChange]);

  useEffect(() => {
    if (view.isPaused || view.isGameOver) {
      return undefined;
    }
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => {
      clearInterval(interval);
    };
  }, [view.isPaused, view.isGameOver]);
  const {
    setBoardNode,
    boardWidth,
    dragGhost,
    previewController,
    measureBoard,
    resolveCoord,
    previewAtCoord,
    clearPreview,
    startDrag,
    moveDrag,
    endDrag,
  } = useHexDragAndDrop<number>({
    layout: LINES_BOARD_LAYOUT,
    getPieceCells: (trayIndex) => view.tray[trayIndex]?.cells ?? [],
    isCellOnBoard: (q, r) => cellEmptyMap.has(`${q},${r}`),
    isCellAvailable: (q, r) => cellEmptyMap.get(`${q},${r}`) === true,
  });

  const handleDragStart = useCallback(
    (trayIndex: number, pageX: number, pageY: number) => {
      startDrag(trayIndex, pageX, pageY);
      setDraggingIndex(trayIndex);
    },
    [startDrag],
  );

  const handleDragMove = useCallback(
    (trayIndex: number, pageX: number, pageY: number) => {
      moveDrag(trayIndex, pageX, pageY);
    },
    [moveDrag],
  );

  const handleDragEnd = useCallback(
    (trayIndex: number, pageX: number, pageY: number) => {
      const axial = endDrag(trayIndex, pageX, pageY);
      setDraggingIndex(null);
      if (axial) {
        stagePlacementColors(trayIndex, axial.q, axial.r);
        void pieceActions.placePieceAt(trayIndex, axial.q, axial.r);
      } else {
        pieceActions.clearPreview();
      }
    },
    [endDrag, pieceActions, stagePlacementColors],
  );

  const selectedIndex = view.selectedTrayIndex;
  const resolveDirectBoardCoord = useCallback(
    (pageX: number, pageY: number) => {
      if (selectedIndex === null) return null;
      return resolveCoord(selectedIndex, pageX, pageY);
    },
    [resolveCoord, selectedIndex],
  );

  const handleDirectPreview = useCallback(
    (q: number, r: number) => {
      if (selectedIndex === null) return;
      previewAtCoord(selectedIndex, q, r);
    },
    [previewAtCoord, selectedIndex],
  );

  const handleDirectCommit = useCallback(
    (q: number, r: number) => {
      clearPreview();
      if (selectedIndex === null) return;
      stagePlacementColors(selectedIndex, q, r);
      void pieceActions.placePieceAt(selectedIndex, q, r);
    },
    [clearPreview, pieceActions, selectedIndex, stagePlacementColors],
  );

  const boardTouchResponder = useBoardTouchPreview({
    enabled: selectedIndex !== null && !view.isPaused && !view.isGameOver,
    onMeasureBoard: measureBoard,
    resolveCoord: resolveDirectBoardCoord,
    onPreview: handleDirectPreview,
    onClearPreview: clearPreview,
    onCommit: handleDirectCommit,
  });

  const handleSelectPiece = useCallback(
    (idx: number) => {
      controller.selectTrayPiece(idx);
    },
    [controller],
  );

  const handleRotatePiece = useCallback(
    (idx: number) => {
      pieceActions.rotateTrayPiece(idx);
    },
    [pieceActions],
  );

  const draggedPiece = draggingIndex !== null ? view.tray[draggingIndex] ?? null : null;
  const boardScale = boardWidth / HEX_BOARD_VIEW_SIZE;
  const ghostHexSizePx = HEX_BOARD_HEX_SIZE * boardScale;
  const ghostDrawRadiusPx = 20 * boardScale;
  const draggedGhostMetrics = draggedPiece
    ? computeBoardGhostMetrics(draggedPiece.cells, ghostHexSizePx, ghostDrawRadiusPx)
    : null;
  const newBestFeedback = useNewBestFeedbackState(view.isNewBest, view.moveCount);
  const amber = theme.modeAccents.amber ?? theme.warning;
  const linesComboMultiplier =
    view.lastLinesCleared > 0
      ? Math.max(view.lastLinesCleared, view.streak >= 2 ? view.streak : 1)
      : 0;

  return (
    <GameScreenLayout
      title={t(view.titleKey)}
      gameId={view.gameId}
      textCatalog={textCatalog}
      locale={locale}
      backLabel={t('common.back')}
      backTestID="game-back-button"
      pauseLabel={t('game.pause')}
      pauseTestID="game-pause-button"
      transitionKey="gameplay-screen"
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
          value: String(view.score),
        },
        {
          key: 'best',
          label: view.isNewBest ? `★ ${t('common.record_short')}` : t('common.best'),
          value: String(view.bestScore),
          accented: true,
          labelAccentColor: view.isNewBest ? amber : undefined,
          valueAccentColor: view.isNewBest ? amber : undefined,
        },
      ]}
      feedbackNode={
        <EndlessFeedbackBanner
          triggerKey={view.moveCount}
          comboMultiplier={linesComboMultiplier}
          pointsEarned={view.lastPointsEarned ?? 0}
          accentColor={resolvedAccent}
          theme={theme}
          showNewBestBadge={newBestFeedback.showBadgeForCurrentMove}
          newBestTriggerKey={newBestFeedback.shimmerTriggerKey}
          comboTestID="line-clear-banner"
          labels={{
            singleLabel: t('lines.single_clear'),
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
          testID: 'game-moves-value',
        },
        {
          key: 'time',
          label: t('common.time'),
          value: formatElapsedTime(elapsedSeconds),
          testID: 'game-time-value',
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
          <HexBoardSvg
            cells={view.cells}
            cellColors={boardCellColors}
            moveCount={view.moveCount}
            isDark={isDark}
            theme={theme}
            previewController={previewController}
          />
        </View>
      }
      tray={
        <PieceTray
          tray={view.tray}
          trayCellColors={trayVisuals.map((v) => v?.colors)}
          accentColor={resolvedAccent}
          isDark={isDark}
          theme={theme}
          draggingIndex={draggingIndex}
          onSelectPiece={handleSelectPiece}
          onRotatePiece={handleRotatePiece}
          onDragStart={handleDragStart}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
        />
      }
      overlay={
        draggingIndex !== null && draggedPiece && draggedGhostMetrics ? (
          <AnimatedDragGhost
            controller={dragGhost}
            offsetX={draggedGhostMetrics.halfWidth}
            offsetY={draggedGhostMetrics.halfHeight}
            style={[
              styles.floatingGhost,
              { width: draggedGhostMetrics.width, height: draggedGhostMetrics.height },
            ]}
          >
            <BoardScaledPieceGhostSvg
              pieceId={draggedPiece.id}
              cells={draggedPiece.cells}
              colorKey={draggedPiece.color}
              cellColors={trayVisuals[draggingIndex]?.colors}
              hexSizePx={ghostHexSizePx}
              drawRadiusPx={ghostDrawRadiusPx}
              metrics={draggedGhostMetrics}
              theme={theme}
              isDark={isDark}
            />
          </AnimatedDragGhost>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  boardBox: {
    width: '100%',
    maxWidth: 380,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingGhost: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 50,
  },
});
