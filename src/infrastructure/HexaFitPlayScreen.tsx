import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import type { FitCellViewDTO, FitPieceViewDTO, FitPlayViewDTO } from '../application/dtos';
import type {
  IFitHistoryController,
  IFitMoveActionsController,
  IFitSessionController,
  ITextCatalog,
  IThemeController,
  LocaleCode,
} from '../application/ports';
import {
  STANDARD_DRAG_FINGER_OFFSET_Y,
  STANDARD_DRAG_GHOST_HALF_SIZE,
  STANDARD_DRAG_GHOST_OPACITY,
  STANDARD_DRAG_GHOST_SIZE,
  computePieceCentroidSvgOffset,
  isPointInsideBounds,
  type BoardBounds,
} from './game/dragInteraction';
import { FitPieceTray, MiniFitPieceSvg } from './game/FitPieceTray';
import { GameScreenLayout } from './game/GameScreenLayout';
import {
  FIT_BOARD_VIEW_SIZE,
  HexFitBoardSvg,
  computeFitBoardLayout,
  fitPixelToAxial,
} from './game/HexFitBoardSvg';
import { useUndoKeyboardShortcut } from './game/useUndoKeyboardShortcut';
import {
  AnimatedDragGhost,
  useDragGhostController,
  useReducedMotion,
} from './motion';
import { resolveAccentColor, useTheme } from './theme';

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

function formatElapsedTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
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
  const boardWrapperRef = useRef<ComponentRef<typeof View>>(null);
  const boardBoundsRef = useRef<BoardBounds | null>(null);
  const lastPreviewKeyRef = useRef<string | null>(null);
  const [draggingPiece, setDraggingPiece] = useState<FitPieceViewDTO | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [trackedLevel, setTrackedLevel] = useState(view.levelNumber);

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

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (onBack) {
        onBack();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [onBack]);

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
    boardWrapperRef.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        boardBoundsRef.current = { x, y, width, height };
      }
    });
  }, []);

  const resolveAxialFromLiftedPage = useCallback(
    (
      piece: FitPieceViewDTO | null,
      pageX: number,
      liftedPageY: number,
    ): { readonly q: number; readonly r: number } | null => {
      const bounds = boardBoundsRef.current;
      if (!bounds || !isPointInsideBounds(pageX, liftedPageY, bounds)) {
        return null;
      }
      const localX = ((pageX - bounds.x) / bounds.width) * FIT_BOARD_VIEW_SIZE;
      const localY = ((liftedPageY - bounds.y) / bounds.height) * FIT_BOARD_VIEW_SIZE;
      const centroid = piece
        ? computePieceCentroidSvgOffset(piece.cells, boardLayout.hexSize)
        : { x: 0, y: 0 };
      return fitPixelToAxial(localX - centroid.x, localY - centroid.y, boardLayout);
    },
    [boardLayout],
  );

  const selectedPiece = useMemo(
    () => view.trayPieces.find((piece) => piece.id === view.selectedPieceId) ?? null,
    [view.trayPieces, view.selectedPieceId],
  );

  const handleDragStart = useCallback(
    (piece: FitPieceViewDTO, pageX: number, pageY: number) => {
      measureBoard();
      lastPreviewKeyRef.current = null;
      moveActions.selectPiece(piece.id);
      setDraggingPiece(piece);
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      dragGhost.start(pageX, liftedY, STANDARD_DRAG_GHOST_OPACITY, reduceMotion);
      const axial = resolveAxialFromLiftedPage(piece, pageX, liftedY);
      if (axial) {
        lastPreviewKeyRef.current = `${axial.q},${axial.r}`;
        moveActions.previewPlacement(piece.id, axial.q, axial.r);
      }
    },
    [measureBoard, moveActions, dragGhost, reduceMotion, resolveAxialFromLiftedPage],
  );

  const handleDragMove = useCallback(
    (piece: FitPieceViewDTO, pageX: number, pageY: number) => {
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      dragGhost.move(pageX, liftedY, reduceMotion);
      const axial = resolveAxialFromLiftedPage(piece, pageX, liftedY);
      if (!axial) {
        if (lastPreviewKeyRef.current !== null) {
          lastPreviewKeyRef.current = null;
          moveActions.clearPreview();
        }
        return;
      }
      const key = `${axial.q},${axial.r}`;
      if (key !== lastPreviewKeyRef.current) {
        lastPreviewKeyRef.current = key;
        moveActions.previewPlacement(piece.id, axial.q, axial.r);
      }
    },
    [dragGhost, resolveAxialFromLiftedPage, moveActions, reduceMotion],
  );

  const handleDragEnd = useCallback(
    (piece: FitPieceViewDTO, pageX: number, pageY: number) => {
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      const axial = resolveAxialFromLiftedPage(piece, pageX, liftedY);
      lastPreviewKeyRef.current = null;
      setDraggingPiece(null);
      moveActions.clearPreview();
      if (axial) {
        void moveActions.placePiece(piece.id, axial.q, axial.r);
      }
    },
    [resolveAxialFromLiftedPage, moveActions],
  );

  const handleCellHoverIn = useCallback(
    (cell: FitCellViewDTO) => {
      if (draggingPiece || !selectedPiece || cell.pieceId) {
        return;
      }
      moveActions.previewPlacement(selectedPiece.id, cell.q, cell.r);
    },
    [draggingPiece, selectedPiece, moveActions],
  );

  const handleCellHoverOut = useCallback(() => {
    if (draggingPiece) return;
    moveActions.clearPreview();
  }, [draggingPiece, moveActions]);

  const handleCellPress = useCallback(
    (cell: FitCellViewDTO) => {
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

  const levelTitle =
    locale === 'es'
      ? `Nivel ${view.levelNumber} · ${view.levelNameEs}`
      : `Level ${view.levelNumber} · ${view.levelNameEn}`;

  const threeStar = view.starThresholds.find((t) => t.stars === 3);
  const twoStar = view.starThresholds.find((t) => t.stars === 2);

  return (
    <GameScreenLayout
      title={levelTitle}
      backLabel={textCatalog.resolve('common.back', locale)}
      pauseLabel={textCatalog.resolve('game.pause', locale)}
      transitionKey={`fit-${view.levelNumber}`}
      theme={theme}
      isDark={isDark}
      accentColor={resolvedAccent}
      primaryMetrics={[
        {
          key: 'coverage',
          label: textCatalog.resolve('fit.hud.coverage', locale),
          value: `${view.coveredCells}/${view.totalCells}`,
          accented: true,
          testID: 'fit-hud-coverage',
        },
        {
          key: 'moves',
          label: textCatalog.resolve('fit.hud.moves', locale),
          value: view.moveCount,
          testID: 'fit-hud-moves',
        },
        {
          key: 'time',
          label: textCatalog.resolve('fit.hud.time', locale),
          value: formatElapsedTime(elapsedSeconds),
          testID: 'fit-hud-time',
        },
      ]}
      feedbackText={view.feedbackBadgeText}
      feedbackTriggerKey={`${view.feedbackNonce}`}
      stats={[
        {
          key: 'stars-3',
          label: '★★★',
          value: threeStar ? `≤${threeStar.maxMoves}m · ${threeStar.maxSeconds}s` : '—',
        },
        {
          key: 'stars-2',
          label: '★★',
          value: twoStar ? `≤${twoStar.maxMoves}m · ${twoStar.maxSeconds}s` : '—',
        },
        {
          key: 'pieces-left',
          label: textCatalog.resolve('fit.hud.pieces', locale),
          value: view.trayPieces.length,
        },
      ]}
      board={
        <View ref={boardWrapperRef} onLayout={measureBoard} collapsable={false}>
          <HexFitBoardSvg
            cells={view.cells}
            theme={theme}
            isDark={isDark}
            accentColor={resolvedAccent}
            onCellPress={handleCellPress}
            onCellHoverIn={handleCellHoverIn}
            onCellHoverOut={handleCellHoverOut}
          />
        </View>
      }
      tray={
        <FitPieceTray
          pieces={view.trayPieces}
          selectedPieceId={view.selectedPieceId}
          draggingPieceId={draggingPiece?.id ?? null}
          canUndo={view.canUndo}
          canRedo={view.canRedo}
          rotateLabel={textCatalog.resolve('fit.action.rotate', locale)}
          undoLabel={textCatalog.resolve('fit.action.undo', locale)}
          redoLabel={textCatalog.resolve('fit.action.redo', locale)}
          trayTitle={textCatalog.resolve('fit.tray.title', locale)}
          theme={theme}
          isDark={isDark}
          accentColor={resolvedAccent}
          onSelectPiece={(pieceId) => moveActions.selectPiece(pieceId)}
          onRotatePiece={(pieceId) => {
            void moveActions.rotatePiece(pieceId, 1);
          }}
          onRotateSelected={() => {
            if (view.selectedPieceId) {
              void moveActions.rotatePiece(view.selectedPieceId, 1);
            }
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
            style={styles.dragGhost}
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
      onBackPress={onBack ?? (() => sessionController.exitToHome())}
      onPausePress={onPause ?? (() => sessionController.togglePause())}
    />
  );
}

const styles = StyleSheet.create({
  dragGhost: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: STANDARD_DRAG_GHOST_SIZE,
    height: STANDARD_DRAG_GHOST_SIZE,
    zIndex: 50,
  },
});
