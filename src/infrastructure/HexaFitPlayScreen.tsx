import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  PanResponder,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import type { FitCellViewDTO, FitPieceViewDTO, FitPlayViewDTO } from '../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type IFitHistoryController,
  type IFitMoveActionsController,
  type IFitSessionController,
  type ITextCatalog,
  type IThemeController,
  type LocaleCode,
} from '../application/ports';
import { useSoundEffects } from './audio';
import {
  BoardScaledPieceGhostSvg,
  computeBoardGhostMetrics,
} from './game/BoardScaledPieceGhost';
import { EndlessFeedbackBanner } from './game/EndlessFeedbackBanner';
import { FitPieceTray } from './game/FitPieceTray';
import { GameScreenLayout } from './game/GameScreenLayout';
import {
  FIT_BOARD_VIEW_SIZE,
  HexFitBoardSvg,
  computeFitBoardLayout,
} from './game/HexFitBoardSvg';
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

interface HexaFitPlayScreenProps {
  readonly view: FitPlayViewDTO;
  readonly sessionController: IFitSessionController;
  readonly moveActions: IFitMoveActionsController;
  readonly historyController: IFitHistoryController;
  readonly textCatalog: ITextCatalog;
  readonly themeController: IThemeController;
  readonly locale: LocaleCode;
  readonly onBack?: () => void;
  readonly onPause?: () => void;
  readonly onElapsedSecondsChange?: (seconds: number) => void;
}

const FEEDBACK_KEY_BY_TEXT: Readonly<Record<string, string>> = {
  'PERFECT FIT!': 'fit.feedback.perfect',
  'ALMOST THERE!': 'fit.feedback.almost',
  'HALFWAY!': 'fit.feedback.halfway',
  'GREAT FIT!': 'fit.feedback.great',
};

function formatElapsedTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function resolveFitFeedbackMultiplier(
  tier: FitPlayViewDTO['feedbackTier'],
  hasText: boolean,
): number {
  if (!hasText) return 0;
  switch (tier) {
    case 'mega':
      return 4;
    case 'super':
      return 3;
    case 'combo':
      return 2;
    default:
      return 1;
  }
}

function computeCurrentAchievableStars(
  thresholds: FitPlayViewDTO['starThresholds'],
  moveCount: number,
  elapsedSeconds: number,
): number {
  const sorted = [...thresholds].sort((a, b) => b.stars - a.stars);
  for (const t of sorted) {
    if (moveCount <= t.maxMoves && elapsedSeconds <= t.maxSeconds) {
      return t.stars;
    }
  }
  return 1;
}

const BOARD_DRAG_ACTIVATION_DISTANCE = 5;

interface BoardDragControllerCallbacks {
  readonly canStartImmediateDrag: () => boolean;
  readonly canStartDrag: () => boolean;
  readonly onStart: (pageX: number, pageY: number) => void;
  readonly onMove: (pageX: number, pageY: number) => void;
  readonly onEnd: (pageX: number, pageY: number) => void;
}

function createStableBoardDragController(initial: BoardDragControllerCallbacks) {
  let callbacks = initial;
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => callbacks.canStartImmediateDrag(),
    onMoveShouldSetPanResponderCapture: (_evt, gestureState) =>
      callbacks.canStartDrag() &&
      Math.hypot(gestureState.dx, gestureState.dy) >= BOARD_DRAG_ACTIVATION_DISTANCE,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (evt, gestureState) => {
      callbacks.onStart(
        gestureState.moveX || evt.nativeEvent.pageX,
        gestureState.moveY || evt.nativeEvent.pageY,
      );
    },
    onPanResponderMove: (evt, gestureState) => {
      callbacks.onMove(
        gestureState.moveX || evt.nativeEvent.pageX,
        gestureState.moveY || evt.nativeEvent.pageY,
      );
    },
    onPanResponderRelease: (evt, gestureState) => {
      callbacks.onEnd(
        gestureState.moveX || evt.nativeEvent.pageX,
        gestureState.moveY || evt.nativeEvent.pageY,
      );
    },
    onPanResponderTerminate: (evt, gestureState) => {
      callbacks.onEnd(
        gestureState.moveX || evt.nativeEvent.pageX,
        gestureState.moveY || evt.nativeEvent.pageY,
      );
    },
  });

  return {
    panHandlers: panResponder.panHandlers,
    setCallbacks(next: BoardDragControllerCallbacks) {
      callbacks = next;
    },
  };
}

function buildPlacedPieceSnapshot(
  cells: readonly FitCellViewDTO[],
  pieceId: string,
): FitPieceViewDTO | null {
  const owned = cells.filter((cell) => cell.pieceId === pieceId);
  if (owned.length === 0) return null;
  const origin = owned[0];
  return {
    id: pieceId,
    color: origin.color ?? 'cyan',
    rotationSteps: 0,
    cells: owned.map((cell) => ({ q: cell.q - origin.q, r: cell.r - origin.r })),
    isSelected: true,
  };
}

export function HexaFitPlayScreen({
  view,
  sessionController,
  moveActions,
  historyController,
  textCatalog,
  themeController,
  locale,
  onBack,
  onPause,
  onElapsedSecondsChange,
}: HexaFitPlayScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const resolvedAccent = resolveAccentColor(view.accentColor, theme);
  const sfx = useSoundEffects();
  const pressedBoardPieceIdRef = useRef<string | null>(null);
  const pressedEmptyBoardRef = useRef<boolean>(false);
  const pressedPreviewCoordRef = useRef<{ readonly q: number; readonly r: number } | null>(null);
  const pressTokenRef = useRef<number>(0);
  const suppressBoardPressUntilRef = useRef<number>(0);
  const activeBoardDragRef = useRef<
    | {
        readonly mode: 'placed';
        readonly pieceId: string;
        readonly fallbackPiece: FitPieceViewDTO;
        lastX: number;
        lastY: number;
      }
    | {
        readonly mode: 'selected';
        readonly piece: FitPieceViewDTO;
        lastX: number;
        lastY: number;
      }
    | null
  >(null);
  const pendingBoardRemoveRef = useRef<Promise<boolean> | null>(null);
  const cellsRef = useRef(view.cells);
  const trayPiecesRef = useRef(view.trayPieces);
  const selectedPieceIdRef = useRef(view.selectedPieceId);
  const isBoardInteractiveRef = useRef(!view.isPaused && !view.isWon);
  const [draggingPiece, setDraggingPiece] = useState<FitPieceViewDTO | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [trackedLevel, setTrackedLevel] = useState(view.levelNumber);

  useEffect(() => {
    cellsRef.current = view.cells;
    trayPiecesRef.current = view.trayPieces;
    selectedPieceIdRef.current = view.selectedPieceId;
    isBoardInteractiveRef.current = !view.isPaused && !view.isWon;
  }, [view.cells, view.trayPieces, view.selectedPieceId, view.isPaused, view.isWon]);

  const t = useCallback(
    (key: string, parameters?: Readonly<Record<string, string | number>>) =>
      parameters
        ? textCatalog.resolve({ key, parameters }, locale)
        : textCatalog.resolve(key, locale),
    [textCatalog, locale],
  );

  if (
    trackedLevel !== view.levelNumber ||
    (view.moveCount === 0 && view.score === 0 && elapsedSeconds > 0)
  ) {
    setTrackedLevel(view.levelNumber);
    setElapsedSeconds(0);
  }

  useEffect(() => {
    onElapsedSecondsChange?.(elapsedSeconds);
  }, [elapsedSeconds, onElapsedSecondsChange]);

  useEffect(() => {
    if (view.isPaused || view.isWon) {
      return undefined;
    }
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [view.isPaused, view.isWon]);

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
  }, [onPause, sessionController, sfx]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handlePausePress();
      return true;
    });
    return () => subscription.remove();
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
    return () => subscription.remove();
  }, [onPause]);

  useUndoKeyboardShortcut({
    enabled: !view.isPaused && !view.isWon && view.canUndo,
    onUndo: useCallback(() => {
      void historyController.undo();
    }, [historyController]),
  });

  const boardLayout = useMemo(() => computeFitBoardLayout(view.cells), [view.cells]);
  const fitGridLayout = useMemo<BoardGridLayout>(
    () => ({
      viewWidth: FIT_BOARD_VIEW_SIZE,
      viewHeight: FIT_BOARD_VIEW_SIZE,
      hexSize: boardLayout.hexSize,
      offsetX: boardLayout.offsetX,
      offsetY: boardLayout.offsetY,
      edgeMarginPx: 16,
    }),
    [boardLayout],
  );

  const cellOwnerMap = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const cell of view.cells) {
      map.set(cell.key, cell.pieceId);
    }
    return map;
  }, [view.cells]);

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
  } = useHexDragAndDrop<FitPieceViewDTO>({
    layout: fitGridLayout,
    getPieceCells: (piece) => piece.cells,
    isCellOnBoard: (q, r) => cellOwnerMap.has(`${q},${r}`),
    isCellAvailable: (q, r, piece) => {
      const owner = cellOwnerMap.get(`${q},${r}`);
      return owner === null || owner === piece.id;
    },
  });

  const handleDragStart = useCallback(
    (piece: FitPieceViewDTO, pageX: number, pageY: number) => {
      moveActions.selectPiece(piece.id);
      setDraggingPiece(piece);
      startDrag(piece, pageX, pageY);
    },
    [startDrag, moveActions],
  );

  const handleDragMove = useCallback(
    (piece: FitPieceViewDTO, pageX: number, pageY: number) => {
      moveDrag(piece, pageX, pageY);
    },
    [moveDrag],
  );

  const handleDragEnd = useCallback(
    (piece: FitPieceViewDTO, pageX: number, pageY: number) => {
      const axial = endDrag(piece, pageX, pageY);
      suppressBoardPressUntilRef.current = Date.now() + 250;
      setDraggingPiece(null);
      if (axial) {
        void moveActions.placePiece(piece.id, axial.q, axial.r);
      }
    },
    [endDrag, moveActions],
  );

  const handleSelectPiece = useCallback(
    (pieceId: string) => {
      moveActions.selectPiece(pieceId);
    },
    [moveActions],
  );

  const handleRotatePiece = useCallback(
    (pieceId: string) => {
      void moveActions.rotatePiece(pieceId, 1);
    },
    [moveActions],
  );

  const handleUndo = useCallback(() => {
    void historyController.undo();
  }, [historyController]);

  const handleRedo = useCallback(() => {
    void historyController.redo();
  }, [historyController]);

  const handleCellPressIn = useCallback(
    (cell: FitCellViewDTO, event?: GestureResponderEvent) => {
      pressTokenRef.current += 1;
      if (!isBoardInteractiveRef.current) {
        pressedBoardPieceIdRef.current = null;
        pressedEmptyBoardRef.current = false;
        pressedPreviewCoordRef.current = null;
        return;
      }
      measureBoard();
      if (cell.pieceId) {
        pressedBoardPieceIdRef.current = cell.pieceId;
        pressedEmptyBoardRef.current = false;
        pressedPreviewCoordRef.current = null;
        return;
      }
      pressedBoardPieceIdRef.current = null;
      const selectedId = selectedPieceIdRef.current;
      if (!selectedId) {
        pressedEmptyBoardRef.current = false;
        pressedPreviewCoordRef.current = null;
        return;
      }
      pressedEmptyBoardRef.current = true;
      const selected = trayPiecesRef.current.find((p) => p.id === selectedId);
      if (!selected) {
        pressedPreviewCoordRef.current = null;
        return;
      }
      const pageX = event?.nativeEvent?.pageX;
      const pageY = event?.nativeEvent?.pageY;
      const resolved =
        typeof pageX === 'number' &&
        typeof pageY === 'number' &&
        Number.isFinite(pageX) &&
        Number.isFinite(pageY)
          ? resolveCoord(selected, pageX, pageY)
          : null;
      const target = resolved ?? { q: cell.q, r: cell.r };
      pressedPreviewCoordRef.current = target;
      previewAtCoord(selected, target.q, target.r);
    },
    [measureBoard, previewAtCoord, resolveCoord],
  );

  const handleCellPressOut = useCallback(() => {
    const token = pressTokenRef.current;
    void Promise.resolve().then(() => {
      if (
        pressTokenRef.current === token &&
        !activeBoardDragRef.current &&
        pressedPreviewCoordRef.current !== null
      ) {
        pressedEmptyBoardRef.current = false;
        pressedPreviewCoordRef.current = null;
        clearPreview();
      }
    });
  }, [clearPreview]);

  const handleCellPress = useCallback(
    (cell: FitCellViewDTO) => {
      if (Date.now() < suppressBoardPressUntilRef.current) {
        return;
      }
      const previewTarget = pressedPreviewCoordRef.current;
      pressedBoardPieceIdRef.current = null;
      pressedEmptyBoardRef.current = false;
      pressedPreviewCoordRef.current = null;
      clearPreview();
      moveActions.clearPreview();
      if (cell.pieceId) {
        void moveActions.removePlacedPiece(cell.pieceId);
        return;
      }
      const selectedId = selectedPieceIdRef.current;
      if (selectedId) {
        const target = previewTarget ?? { q: cell.q, r: cell.r };
        void moveActions.placePiece(selectedId, target.q, target.r);
      }
    },
    [clearPreview, moveActions],
  );

  const [boardDragController] = useState(() =>
    createStableBoardDragController({
      canStartImmediateDrag: () => false,
      canStartDrag: () => false,
      onStart: () => {},
      onMove: () => {},
      onEnd: () => {},
    }),
  );

  useEffect(() => {
    boardDragController.setCallbacks({
      canStartImmediateDrag: () =>
        isBoardInteractiveRef.current && selectedPieceIdRef.current !== null,
      canStartDrag: () =>
        isBoardInteractiveRef.current &&
        (pressedBoardPieceIdRef.current !== null ||
          pressedEmptyBoardRef.current ||
          selectedPieceIdRef.current !== null),
      onStart: (pageX: number, pageY: number) => {
        const pieceId = pressedBoardPieceIdRef.current;
        pressedBoardPieceIdRef.current = null;
        pressedEmptyBoardRef.current = false;
        pressedPreviewCoordRef.current = null;

        if (pieceId) {
          const snapshot = buildPlacedPieceSnapshot(cellsRef.current, pieceId);
          if (!snapshot) return;
          activeBoardDragRef.current = {
            mode: 'placed',
            pieceId,
            fallbackPiece: snapshot,
            lastX: pageX,
            lastY: pageY,
          };
          setDraggingPiece(snapshot);
          startDrag(snapshot, pageX, pageY, { previewImmediately: true });
          pendingBoardRemoveRef.current = moveActions.removePlacedPiece(pieceId);
          return;
        }

        const selectedId = selectedPieceIdRef.current;
        if (selectedId) {
          const selected = trayPiecesRef.current.find((p) => p.id === selectedId);
          if (!selected) return;
          activeBoardDragRef.current = {
            mode: 'selected',
            piece: selected,
            lastX: pageX,
            lastY: pageY,
          };
          measureBoard();
          const coord = resolveCoord(selected, pageX, pageY);
          if (coord) {
            previewAtCoord(selected, coord.q, coord.r);
          } else {
            clearPreview();
          }
        }
      },
      onMove: (pageX: number, pageY: number) => {
        const active = activeBoardDragRef.current;
        if (!active) return;
        active.lastX = pageX;
        active.lastY = pageY;
        if (active.mode === 'selected') {
          const coord = resolveCoord(active.piece, pageX, pageY);
          if (coord) {
            previewAtCoord(active.piece, coord.q, coord.r);
          } else {
            clearPreview();
          }
          return;
        }
        const piece =
          trayPiecesRef.current.find((item) => item.id === active.pieceId) ??
          active.fallbackPiece;
        moveDrag(piece, pageX, pageY);
      },
      onEnd: (pageX: number, pageY: number) => {
        const active = activeBoardDragRef.current;
        if (!active) return;
        activeBoardDragRef.current = null;
        suppressBoardPressUntilRef.current = Date.now() + 250;
        const dropX = pageX || active.lastX;
        const dropY = pageY || active.lastY;
        setDraggingPiece(null);

        if (active.mode === 'placed') {
          const pendingRemove = pendingBoardRemoveRef.current;
          pendingBoardRemoveRef.current = null;
          const initialPiece =
            trayPiecesRef.current.find((item) => item.id === active.pieceId) ??
            active.fallbackPiece;
          const axial = endDrag(initialPiece, dropX, dropY);
          void (async () => {
            if (pendingRemove) {
              await pendingRemove;
            }
            if (axial) {
              await moveActions.placePiece(active.pieceId, axial.q, axial.r);
            }
          })();
          return;
        }

        const axial = resolveCoord(active.piece, dropX, dropY);
        clearPreview();
        if (axial) {
          void moveActions.placePiece(active.piece.id, axial.q, axial.r);
        }
      },
    });
  }, [
    boardDragController,
    clearPreview,
    endDrag,
    measureBoard,
    moveActions,
    moveDrag,
    previewAtCoord,
    resolveCoord,
    startDrag,
  ]);

  const levelName = locale === 'es' ? view.levelNameEs : view.levelNameEn;
  const levelHeaderLabel = `${t('fit.level_label', { n: view.levelNumber })} · ${levelName}`;
  const currentStars = computeCurrentAchievableStars(
    view.starThresholds,
    view.moveCount,
    elapsedSeconds,
  );
  const threeStar = view.starThresholds.find((threshold) => threshold.stars === 3);
  const twoStar = view.starThresholds.find((threshold) => threshold.stars === 2);
  const activeStarThreshold =
    currentStars === 3 ? threeStar : currentStars === 2 ? twoStar : undefined;
  const amber = theme.modeAccents.amber ?? theme.warning;

  const starGoalLabel = activeStarThreshold
    ? `${'★'.repeat(activeStarThreshold.stars)} ${t('fit.hud.star_goal')}`
    : `★ ${t('fit.hud.star_goal')}`;
  const starGoalValue = activeStarThreshold
    ? `≤ ${activeStarThreshold.maxMoves}`
    : t('fit.hud.any_moves');

  const localizedFeedback = view.feedbackBadgeText
    ? FEEDBACK_KEY_BY_TEXT[view.feedbackBadgeText]
      ? t(FEEDBACK_KEY_BY_TEXT[view.feedbackBadgeText])
      : view.feedbackBadgeText
    : null;
  const feedbackMultiplier = resolveFitFeedbackMultiplier(
    view.feedbackTier,
    Boolean(localizedFeedback),
  );

  const timeDisplay = activeStarThreshold
    ? `${formatElapsedTime(elapsedSeconds)} / ${formatElapsedTime(activeStarThreshold.maxSeconds)}`
    : formatElapsedTime(elapsedSeconds);

  const stats = [
    {
      key: 'time',
      label: t('fit.hud.time'),
      value: timeDisplay,
      testID: 'fit-hud-time',
    },
    {
      key: 'pieces-left',
      label: t('fit.hud.pieces'),
      value: view.trayPieces.length,
      testID: 'fit-hud-pieces',
    },
  ];

  const boardScale = boardWidth / FIT_BOARD_VIEW_SIZE;
  const ghostHexSizePx = boardLayout.hexSize * boardScale;
  const ghostDrawRadiusPx = boardLayout.hexSize * 0.91 * boardScale;
  const draggedGhostMetrics = draggingPiece
    ? computeBoardGhostMetrics(draggingPiece.cells, ghostHexSizePx, ghostDrawRadiusPx)
    : null;

  return (
    <GameScreenLayout
      title={t('game.fit.name')}
      gameId={view.gameId}
      textCatalog={textCatalog}
      locale={locale}
      backLabel={t('common.back')}
      backTestID="fit-back-button"
      pauseLabel={t('game.pause')}
      pauseTestID="fit-pause-button"
      transitionKey={`fit-${view.levelNumber}`}
      theme={theme}
      isDark={isDark}
      accentColor={resolvedAccent}
      metricsHeader={
        <View style={styles.levelHeaderRow}>
          <Text
            style={[styles.levelHeaderText, { color: theme.textSecondary }]}
            numberOfLines={1}
          >
            {levelHeaderLabel}
          </Text>
          <View style={styles.starsRow} accessibilityLabel={`${currentStars} stars`}>
            {[1, 2, 3].map((starIndex) => (
              <Text
                key={starIndex}
                style={[
                  styles.starGlyph,
                  { color: starIndex <= currentStars ? amber : theme.borderStrong },
                ]}
              >
                ★
              </Text>
            ))}
          </View>
        </View>
      }
      primaryMetrics={[
        {
          key: 'moves',
          label: t('fit.hud.moves'),
          value: view.moveCount,
          testID: 'fit-hud-moves',
        },
        {
          key: 'star-goal',
          label: starGoalLabel,
          value: starGoalValue,
          accented: true,
          labelAccentColor: activeStarThreshold ? amber : undefined,
          valueAccentColor: activeStarThreshold ? amber : undefined,
          testID: 'fit-hud-star-goal',
        },
      ]}
      feedbackNode={
        <EndlessFeedbackBanner
          triggerKey={view.feedbackNonce}
          comboMultiplier={feedbackMultiplier}
          pointsEarned={0}
          customHeadline={localizedFeedback}
          accentColor={resolvedAccent}
          theme={theme}
          comboTestID="fit-feedback-banner"
          labels={{
            singleLabel: t('fit.feedback.great'),
            comboLabel: t('game.combo_label'),
            superComboLabel: t('game.super_combo_label'),
            megaComboLabel: t('game.mega_combo_label'),
            newBestLabel: t('common.new_best'),
          }}
        />
      }
      stats={stats}
      board={
        <View
          ref={setBoardNode}
          onLayout={measureBoard}
          collapsable={false}
          style={styles.boardBox}
          {...boardDragController.panHandlers}
        >
          <HexFitBoardSvg
            cells={view.cells}
            moveCount={view.moveCount}
            theme={theme}
            isDark={isDark}
            previewController={previewController}
            suppressedExitPieceId={draggingPiece?.id ?? null}
            onCellPress={handleCellPress}
            onCellPressIn={handleCellPressIn}
            onCellPressOut={handleCellPressOut}
          />
        </View>
      }
      tray={
        <FitPieceTray
          pieces={view.trayPieces}
          draggingPieceId={draggingPiece?.id ?? null}
          canUndo={view.canUndo}
          canRedo={view.canRedo}
          undoLabel={t('fit.action.undo')}
          redoLabel={t('fit.action.redo')}
          theme={theme}
          isDark={isDark}
          accentColor={resolvedAccent}
          onSelectPiece={handleSelectPiece}
          onRotatePiece={handleRotatePiece}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onDragStart={handleDragStart}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
        />
      }
      overlay={
        draggingPiece && draggedGhostMetrics ? (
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
              pieceId={draggingPiece.id}
              cells={draggingPiece.cells}
              colorKey={draggingPiece.color}
              hexSizePx={ghostHexSizePx}
              drawRadiusPx={ghostDrawRadiusPx}
              metrics={draggedGhostMetrics}
              theme={theme}
              isDark={isDark}
            />
          </AnimatedDragGhost>
        ) : null
      }
      onBackPress={handleBackPress}
      onPausePress={handlePausePress}
    />
  );
}

const styles = StyleSheet.create({
  levelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s2,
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
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  starGlyph: {
    fontSize: 12,
    lineHeight: 14,
  },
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
