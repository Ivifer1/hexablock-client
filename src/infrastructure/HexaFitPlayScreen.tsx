import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { AppState, BackHandler, PanResponder, StyleSheet, Text, View } from 'react-native';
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
  STANDARD_DRAG_FINGER_OFFSET_Y,
  STANDARD_DRAG_GHOST_HALF_SIZE,
  STANDARD_DRAG_GHOST_OPACITY,
  STANDARD_DRAG_GHOST_SIZE,
  measureBoardNode,
  type BoardBounds,
  type MeasurableBoardNode,
} from './game/dragInteraction';
import { EndlessFeedbackBanner } from './game/EndlessFeedbackBanner';
import { FitPieceTray, MiniFitPieceSvg } from './game/FitPieceTray';
import { GameScreenLayout } from './game/GameScreenLayout';
import {
  FIT_BOARD_VIEW_SIZE,
  HexFitBoardSvg,
  computeFitBoardLayout,
  fitPixelToAxial,
} from './game/HexFitBoardSvg';
import { axialToPixel } from './game/HexTileSvg';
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

const BOARD_DRAG_ACTIVATION_DISTANCE = 8;

interface BoardDragControllerCallbacks {
  readonly hasPressedPiece: () => boolean;
  readonly onStart: (pageX: number, pageY: number) => void;
  readonly onMove: (pageX: number, pageY: number) => void;
  readonly onEnd: (pageX: number, pageY: number) => void;
}

function createStableBoardDragController(initial: BoardDragControllerCallbacks) {
  let callbacks = initial;
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponderCapture: (_evt, gestureState) =>
      callbacks.hasPressedPiece() &&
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

function computePieceCentroidOffset(
  piece: FitPieceViewDTO,
  hexSize: number,
): { readonly x: number; readonly y: number } {
  if (piece.cells.length === 0) {
    return { x: 0, y: 0 };
  }
  const pixels = piece.cells.map((c) => axialToPixel(c.q, c.r, hexSize));
  const minX = Math.min(...pixels.map((p) => p.x));
  const maxX = Math.max(...pixels.map((p) => p.x));
  const minY = Math.min(...pixels.map((p) => p.y));
  const maxY = Math.max(...pixels.map((p) => p.y));
  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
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
}: HexaFitPlayScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const resolvedAccent = resolveAccentColor(view.accentColor, theme);
  const sfx = useSoundEffects();
  const boardWrapperRef = useRef<ComponentRef<typeof View>>(null);
  const boardBoundsRef = useRef<BoardBounds | null>(null);
  const lastPreviewKeyRef = useRef<string | null>(null);
  const pressedBoardPieceIdRef = useRef<string | null>(null);
  const pressedEmptyBoardRef = useRef<boolean>(false);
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
  const [draggingPiece, setDraggingPiece] = useState<FitPieceViewDTO | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [trackedLevel, setTrackedLevel] = useState(view.levelNumber);

  useEffect(() => {
    cellsRef.current = view.cells;
    trayPiecesRef.current = view.trayPieces;
  }, [view.cells, view.trayPieces]);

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

  const reduceMotion = useReducedMotion();
  const dragGhost = useDragGhostController();
  const boardLayout = useMemo(() => computeFitBoardLayout(view.cells), [view.cells]);

  const measureBoard = useCallback(() => {
    measureBoardNode(boardWrapperRef.current as MeasurableBoardNode | null, (bounds) => {
      boardBoundsRef.current = bounds;
    });
  }, []);

  const pageToAxial = useCallback(
    (
      piece: FitPieceViewDTO,
      pageX: number,
      liftedPageY: number,
    ): { readonly q: number; readonly r: number } | null => {
      const bounds = boardBoundsRef.current;
      if (!bounds || bounds.width <= 0 || bounds.height <= 0) {
        return null;
      }
      const inside =
        pageX >= bounds.x - 16 &&
        pageX <= bounds.x + bounds.width + 16 &&
        liftedPageY >= bounds.y - 16 &&
        liftedPageY <= bounds.y + bounds.height + 16;
      if (!inside) {
        return null;
      }
      const localX = ((pageX - bounds.x) / bounds.width) * FIT_BOARD_VIEW_SIZE;
      const localY = ((liftedPageY - bounds.y) / bounds.height) * FIT_BOARD_VIEW_SIZE;
      const centroid = computePieceCentroidOffset(piece, boardLayout.hexSize);
      return fitPixelToAxial(localX - centroid.x, localY - centroid.y, boardLayout);
    },
    [boardLayout],
  );

  const handleDragStart = useCallback(
    (piece: FitPieceViewDTO, pageX: number, pageY: number) => {
      measureBoard();
      lastPreviewKeyRef.current = null;
      moveActions.selectPiece(piece.id);
      setDraggingPiece(piece);
      dragGhost.start(
        pageX,
        pageY - STANDARD_DRAG_FINGER_OFFSET_Y,
        STANDARD_DRAG_GHOST_OPACITY,
        reduceMotion,
      );
    },
    [measureBoard, moveActions, dragGhost, reduceMotion],
  );

  const handleDragMove = useCallback(
    (piece: FitPieceViewDTO, pageX: number, pageY: number) => {
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      dragGhost.move(pageX, liftedY, reduceMotion);
      const axial = pageToAxial(piece, pageX, liftedY);
      const nextPreviewKey = axial ? `${axial.q},${axial.r}` : null;
      if (nextPreviewKey === lastPreviewKeyRef.current) {
        return;
      }
      lastPreviewKeyRef.current = nextPreviewKey;
      if (axial) {
        moveActions.previewPlacement(piece.id, axial.q, axial.r);
      } else {
        moveActions.clearPreview();
      }
    },
    [dragGhost, pageToAxial, moveActions, reduceMotion],
  );

  const handleDragEnd = useCallback(
    (piece: FitPieceViewDTO, pageX: number, pageY: number) => {
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      const axial = pageToAxial(piece, pageX, liftedY);
      lastPreviewKeyRef.current = null;
      setDraggingPiece(null);
      moveActions.clearPreview();
      if (axial) {
        void moveActions.placePiece(piece.id, axial.q, axial.r);
      }
    },
    [pageToAxial, moveActions],
  );

  const handleCellPressIn = useCallback(
    (cell: FitCellViewDTO) => {
      if (view.isPaused || view.isWon) {
        pressedBoardPieceIdRef.current = null;
        pressedEmptyBoardRef.current = false;
        return;
      }
      measureBoard();
      if (cell.pieceId) {
        pressedBoardPieceIdRef.current = cell.pieceId;
        pressedEmptyBoardRef.current = false;
        return;
      }
      pressedBoardPieceIdRef.current = null;
      if (view.selectedPieceId) {
        pressedEmptyBoardRef.current = true;
        moveActions.previewPlacement(view.selectedPieceId, cell.q, cell.r);
      } else {
        pressedEmptyBoardRef.current = false;
      }
    },
    [measureBoard, moveActions, view.isPaused, view.isWon, view.selectedPieceId],
  );

  const handleCellPress = useCallback(
    (cell: FitCellViewDTO) => {
      pressedBoardPieceIdRef.current = null;
      pressedEmptyBoardRef.current = false;
      moveActions.clearPreview();
      if (cell.pieceId) {
        void moveActions.removePlacedPiece(cell.pieceId);
        return;
      }
      if (view.selectedPieceId) {
        void moveActions.placePiece(view.selectedPieceId, cell.q, cell.r);
      }
    },
    [moveActions, view.selectedPieceId],
  );

  const [boardDragController] = useState(() =>
    createStableBoardDragController({
      hasPressedPiece: () => false,
      onStart: () => {},
      onMove: () => {},
      onEnd: () => {},
    }),
  );

  useEffect(() => {
    boardDragController.setCallbacks({
      hasPressedPiece: () =>
        pressedBoardPieceIdRef.current !== null || pressedEmptyBoardRef.current,
      onStart: (pageX: number, pageY: number) => {
        const pieceId = pressedBoardPieceIdRef.current;
        const isEmptySlide = pressedEmptyBoardRef.current;
        pressedBoardPieceIdRef.current = null;
        pressedEmptyBoardRef.current = false;
        measureBoard();
        lastPreviewKeyRef.current = null;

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
          dragGhost.start(
            pageX,
            pageY - STANDARD_DRAG_FINGER_OFFSET_Y,
            STANDARD_DRAG_GHOST_OPACITY,
            reduceMotion,
          );
          pendingBoardRemoveRef.current = moveActions.removePlacedPiece(pieceId);
          return;
        }

        if (isEmptySlide && view.selectedPieceId) {
          const selected = trayPiecesRef.current.find((p) => p.id === view.selectedPieceId);
          if (!selected) return;
          activeBoardDragRef.current = {
            mode: 'selected',
            piece: selected,
            lastX: pageX,
            lastY: pageY,
          };
          const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
          const axial = pageToAxial(selected, pageX, liftedY);
          if (axial) {
            lastPreviewKeyRef.current = `${axial.q},${axial.r}`;
            moveActions.previewPlacement(selected.id, axial.q, axial.r);
          } else {
            moveActions.clearPreview();
          }
        }
      },
      onMove: (pageX: number, pageY: number) => {
        const active = activeBoardDragRef.current;
        if (!active) return;
        active.lastX = pageX;
        active.lastY = pageY;
        const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;

        if (active.mode === 'placed') {
          dragGhost.move(pageX, liftedY, reduceMotion);
          const piece =
            trayPiecesRef.current.find((item) => item.id === active.pieceId) ??
            active.fallbackPiece;
          const axial = pageToAxial(piece, pageX, liftedY);
          const nextPreviewKey = axial ? `${axial.q},${axial.r}` : null;
          if (nextPreviewKey === lastPreviewKeyRef.current) return;
          lastPreviewKeyRef.current = nextPreviewKey;
          if (axial) {
            moveActions.previewPlacement(active.pieceId, axial.q, axial.r);
          } else {
            moveActions.clearPreview();
          }
          return;
        }

        const axial = pageToAxial(active.piece, pageX, liftedY);
        const nextPreviewKey = axial ? `${axial.q},${axial.r}` : null;
        if (nextPreviewKey === lastPreviewKeyRef.current) return;
        lastPreviewKeyRef.current = nextPreviewKey;
        if (axial) {
          moveActions.previewPlacement(active.piece.id, axial.q, axial.r);
        } else {
          moveActions.clearPreview();
        }
      },
      onEnd: (pageX: number, pageY: number) => {
        const active = activeBoardDragRef.current;
        if (!active) return;
        activeBoardDragRef.current = null;
        const dropX = pageX || active.lastX;
        const dropY = pageY || active.lastY;
        const liftedY = dropY - STANDARD_DRAG_FINGER_OFFSET_Y;
        lastPreviewKeyRef.current = null;
        moveActions.clearPreview();

        if (active.mode === 'placed') {
          const pendingRemove = pendingBoardRemoveRef.current;
          pendingBoardRemoveRef.current = null;
          setDraggingPiece(null);
          void (async () => {
            if (pendingRemove) {
              await pendingRemove;
            }
            const piece =
              trayPiecesRef.current.find((item) => item.id === active.pieceId) ??
              active.fallbackPiece;
            const axial = pageToAxial(piece, dropX, liftedY);
            if (axial) {
              await moveActions.placePiece(active.pieceId, axial.q, axial.r);
            }
          })();
          return;
        }

        const axial = pageToAxial(active.piece, dropX, liftedY);
        if (axial) {
          void moveActions.placePiece(active.piece.id, axial.q, axial.r);
        }
      },
    });
  }, [
    boardDragController,
    dragGhost,
    measureBoard,
    moveActions,
    pageToAxial,
    reduceMotion,
    view.selectedPieceId,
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

  return (
    <GameScreenLayout
      title={t('game.fit.name')}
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
          ref={boardWrapperRef}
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
            onCellPress={handleCellPress}
            onCellPressIn={handleCellPressIn}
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
          onSelectPiece={(pieceId) => moveActions.selectPiece(pieceId)}
          onRotatePiece={(pieceId) => {
            void moveActions.rotatePiece(pieceId, 1);
          }}
          onUndo={() => {
            void historyController.undo();
          }}
          onRedo={() => {
            void historyController.redo();
          }}
          onDragStart={handleDragStart}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
        />
      }
      overlay={
        draggingPiece ? (
          <AnimatedDragGhost
            controller={dragGhost}
            offsetX={STANDARD_DRAG_GHOST_HALF_SIZE}
            offsetY={STANDARD_DRAG_GHOST_HALF_SIZE}
            style={styles.floatingGhost}
          >
            <MiniFitPieceSvg
              piece={draggingPiece}
              size={STANDARD_DRAG_GHOST_SIZE}
              isDark={isDark}
              theme={theme}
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
    width: STANDARD_DRAG_GHOST_SIZE,
    height: STANDARD_DRAG_GHOST_SIZE,
    zIndex: 50,
  },
});
