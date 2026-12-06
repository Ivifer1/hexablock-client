import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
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
import {
  STANDARD_DRAG_FINGER_OFFSET_Y,
  STANDARD_DRAG_GHOST_HALF_SIZE,
  STANDARD_DRAG_GHOST_OPACITY,
  STANDARD_DRAG_GHOST_SIZE,
  useBoardTouchPreview,
} from './game/dragInteraction';
import { GameScreenLayout } from './game/GameScreenLayout';
import {
  HEX_BOARD_HEX_SIZE,
  HEX_BOARD_VIEW_SIZE,
  HexBoardSvg,
  axialToPixel,
  pickRandomLinesTealShade,
  pixelToAxial,
} from './game/HexBoardSvg';
import {
  EndlessFeedbackBanner,
  useNewBestFeedbackState,
} from './game/EndlessFeedbackBanner';
import { MiniPieceSvg, PieceTray } from './game/PieceTray';
import {
  AnimatedDragGhost,
  useDragGhostController,
  useReducedMotion,
} from './motion';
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

interface BoardBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

function formatElapsedTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function computePieceCentroidSvgOffset(
  piece: TrayPieceViewDTO | null,
): { readonly x: number; readonly y: number } {
  if (!piece || piece.cells.length === 0) {
    return { x: 0, y: 0 };
  }
  const pixels = piece.cells.map((c) => axialToPixel(c.q, c.r, HEX_BOARD_HEX_SIZE));
  const minX = Math.min(...pixels.map((p) => p.x));
  const maxX = Math.max(...pixels.map((p) => p.x));
  const minY = Math.min(...pixels.map((p) => p.y));
  const maxY = Math.max(...pixels.map((p) => p.y));
  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
  };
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

  const boardRef = useRef<ComponentRef<typeof View>>(null);
  const boardBoundsRef = useRef<BoardBounds | null>(null);
  const lastPreviewKeyRef = useRef<string | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hadProgress, setHadProgress] = useState(false);
  const reduceMotion = useReducedMotion();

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
  const dragGhost = useDragGhostController();

  const measureBoard = useCallback(() => {
    const node = boardRef.current as
      | (ComponentRef<typeof View> & {
          measureInWindow?: (
            cb: (x: number, y: number, width: number, height: number) => void,
          ) => void;
        })
      | null;
    node?.measureInWindow?.((x: number, y: number, width: number, height: number) => {
      if (width > 0 && height > 0) {
        boardBoundsRef.current = { x, y, width, height };
      }
    });
  }, []);

  const resolveAxialFromPage = useCallback(
    (trayIndex: number, pageX: number, liftedPageY: number): { q: number; r: number } | null => {
      const bounds = boardBoundsRef.current;
      if (!bounds) return null;
      const inside =
        pageX >= bounds.x &&
        pageX <= bounds.x + bounds.width &&
        liftedPageY >= bounds.y &&
        liftedPageY <= bounds.y + bounds.height;
      if (!inside) return null;

      const scaleX = HEX_BOARD_VIEW_SIZE / bounds.width;
      const scaleY = HEX_BOARD_VIEW_SIZE / bounds.height;
      const svgX = (pageX - bounds.x) * scaleX - HEX_BOARD_VIEW_SIZE / 2;
      const svgY = (liftedPageY - bounds.y) * scaleY - HEX_BOARD_VIEW_SIZE / 2;
      const centroid = computePieceCentroidSvgOffset(view.tray[trayIndex] ?? null);
      return pixelToAxial(svgX - centroid.x, svgY - centroid.y, HEX_BOARD_HEX_SIZE);
    },
    [view.tray],
  );

  const handleDragStart = useCallback(
    (trayIndex: number, pageX: number, pageY: number) => {
      measureBoard();
      lastPreviewKeyRef.current = null;
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      dragGhost.start(pageX, liftedY, STANDARD_DRAG_GHOST_OPACITY, reduceMotion);
      setDraggingIndex(trayIndex);
    },
    [measureBoard, dragGhost, reduceMotion],
  );

  const handleDragMove = useCallback(
    (trayIndex: number, pageX: number, pageY: number) => {
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      dragGhost.move(pageX, liftedY, reduceMotion);
      const axial = resolveAxialFromPage(trayIndex, pageX, liftedY);
      const nextPreviewKey = axial ? `${axial.q},${axial.r}` : null;
      if (nextPreviewKey === lastPreviewKeyRef.current) {
        return;
      }
      lastPreviewKeyRef.current = nextPreviewKey;
      if (axial) {
        pieceActions.previewPlacement(trayIndex, axial.q, axial.r);
      } else {
        pieceActions.clearPreview();
      }
    },
    [pieceActions, resolveAxialFromPage, dragGhost, reduceMotion],
  );

  const handleDragEnd = useCallback(
    (trayIndex: number, pageX: number, pageY: number) => {
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      const axial = resolveAxialFromPage(trayIndex, pageX, liftedY);
      lastPreviewKeyRef.current = null;
      setDraggingIndex(null);
      if (axial) {
        stagePlacementColors(trayIndex, axial.q, axial.r);
        void pieceActions.placePieceAt(trayIndex, axial.q, axial.r);
      } else {
        pieceActions.clearPreview();
      }
    },
    [pieceActions, resolveAxialFromPage, stagePlacementColors],
  );

  const selectedIndex = view.selectedTrayIndex;
  const resolveDirectBoardCoord = useCallback(
    (pageX: number, pageY: number) => {
      if (selectedIndex === null) return null;
      return resolveAxialFromPage(selectedIndex, pageX, pageY);
    },
    [resolveAxialFromPage, selectedIndex],
  );

  const handleDirectPreview = useCallback(
    (q: number, r: number) => {
      if (selectedIndex === null) return;
      const nextKey = `${q},${r}`;
      if (nextKey === lastPreviewKeyRef.current) return;
      lastPreviewKeyRef.current = nextKey;
      pieceActions.previewPlacement(selectedIndex, q, r);
    },
    [pieceActions, selectedIndex],
  );

  const handleDirectClear = useCallback(() => {
    lastPreviewKeyRef.current = null;
    pieceActions.clearPreview();
  }, [pieceActions]);

  const handleDirectCommit = useCallback(
    (q: number, r: number) => {
      lastPreviewKeyRef.current = null;
      if (selectedIndex === null) return;
      stagePlacementColors(selectedIndex, q, r);
      void pieceActions.placePieceAt(selectedIndex, q, r);
    },
    [pieceActions, selectedIndex, stagePlacementColors],
  );

  const boardTouchResponder = useBoardTouchPreview({
    enabled: selectedIndex !== null && !view.isPaused && !view.isGameOver,
    onMeasureBoard: measureBoard,
    resolveCoord: resolveDirectBoardCoord,
    onPreview: handleDirectPreview,
    onClearPreview: handleDirectClear,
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
  const newBestFeedback = useNewBestFeedbackState(view.isNewBest, view.moveCount);
  const amber = theme.modeAccents.amber ?? theme.warning;
  const linesComboMultiplier =
    view.lastLinesCleared > 0
      ? Math.max(view.lastLinesCleared, view.streak >= 2 ? view.streak : 1)
      : 0;

  return (
    <GameScreenLayout
      title={t(view.titleKey)}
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
          ref={boardRef}
          onLayout={measureBoard}
          style={styles.boardBox}
          {...boardTouchResponder.panHandlers}
        >
          <HexBoardSvg
            cells={view.cells}
            cellColors={boardCellColors}
            moveCount={view.moveCount}
            isDark={isDark}
            theme={theme}
            onCellPress={(q, r) => {
              if (selectedIndex !== null) {
                stagePlacementColors(selectedIndex, q, r);
              }
              void controller.placeAtCell(q, r);
            }}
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
        draggingIndex !== null && draggedPiece ? (
          <AnimatedDragGhost
            controller={dragGhost}
            offsetX={STANDARD_DRAG_GHOST_HALF_SIZE}
            offsetY={STANDARD_DRAG_GHOST_HALF_SIZE}
            style={styles.floatingGhost}
          >
            <MiniPieceSvg
              piece={draggedPiece}
              cellColors={trayVisuals[draggingIndex]?.colors}
              hexSize={16}
              svgSize={STANDARD_DRAG_GHOST_SIZE}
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
    width: STANDARD_DRAG_GHOST_SIZE,
    height: STANDARD_DRAG_GHOST_SIZE,
    zIndex: 50,
  },
});
