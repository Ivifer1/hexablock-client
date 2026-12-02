import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import type { GamePlayViewDTO } from '../application/dtos';
import type {
  IGamePieceActionsController,
  IGamePlayController,
  ITextCatalog,
  IThemeController,
  LocaleCode,
} from '../application/ports';
import { DefeatOverlay, PauseOverlay } from './game/GameOverlays';
import {
  HEX_BOARD_HEX_SIZE,
  HEX_BOARD_VIEW_SIZE,
  HexBoardSvg,
  pixelToAxial,
} from './game/HexBoardSvg';
import { LineClearBanner } from './game/LineClearBanner';
import { MiniPieceSvg, PieceTray } from './game/PieceTray';
import {
  AnimatedFade,
  AnimatedPulse,
  AnimatedScale,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useReducedMotion,
} from './motion';
import { useTheme } from './theme/useTheme';

interface GamePlayScreenProps {
  readonly view: GamePlayViewDTO;
  readonly controller: IGamePlayController;
  readonly pieceActions: IGamePieceActionsController;
  readonly textCatalog: ITextCatalog;
  readonly themeController: IThemeController;
  readonly locale: LocaleCode;
}

interface BoardBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface DragState {
  readonly trayIndex: number;
  readonly pageX: number;
  readonly pageY: number;
}

export function GamePlayScreen({
  view,
  controller,
  pieceActions,
  textCatalog,
  themeController,
  locale,
}: GamePlayScreenProps) {
  const { mode } = useTheme(themeController);
  const isDark = mode === 'dark';
  const bg = isDark ? '#0F172A' : '#F8FAFC';
  const cardBg = isDark ? '#1E293B' : '#FFFFFF';
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const mutedColor = isDark ? '#94A3B8' : '#64748B';
  const t = (key: string) => textCatalog.resolve(key, locale);

  const boardRef = useRef<ComponentRef<typeof View>>(null);
  const boardBoundsRef = useRef<BoardBounds | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [isPausePressed, setIsPausePressed] = useState(false);
  const reduceMotion = useReducedMotion();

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
    (pageX: number, pageY: number): { q: number; r: number } | null => {
      const bounds = boardBoundsRef.current;
      if (!bounds) return null;
      const inside =
        pageX >= bounds.x &&
        pageX <= bounds.x + bounds.width &&
        pageY >= bounds.y &&
        pageY <= bounds.y + bounds.height;
      if (!inside) return null;

      const scaleX = HEX_BOARD_VIEW_SIZE / bounds.width;
      const scaleY = HEX_BOARD_VIEW_SIZE / bounds.height;
      const svgX = (pageX - bounds.x) * scaleX - HEX_BOARD_VIEW_SIZE / 2;
      const svgY = (pageY - bounds.y) * scaleY - HEX_BOARD_VIEW_SIZE / 2;
      return pixelToAxial(svgX, svgY, HEX_BOARD_HEX_SIZE);
    },
    [],
  );

  const handleDragStart = useCallback(
    (trayIndex: number, pageX: number, pageY: number) => {
      measureBoard();
      setDragState({ trayIndex, pageX, pageY });
    },
    [measureBoard],
  );

  const handleDragMove = useCallback(
    (trayIndex: number, pageX: number, pageY: number) => {
      setDragState({ trayIndex, pageX, pageY });
      const axial = resolveAxialFromPage(pageX, pageY);
      if (axial) {
        pieceActions.previewPlacement(trayIndex, axial.q, axial.r);
      } else {
        pieceActions.clearPreview();
      }
    },
    [pieceActions, resolveAxialFromPage],
  );

  const handleDragEnd = useCallback(
    (trayIndex: number, pageX: number, pageY: number) => {
      const axial = resolveAxialFromPage(pageX, pageY);
      setDragState(null);
      if (axial) {
        void pieceActions.placePieceAt(trayIndex, axial.q, axial.r);
      } else {
        pieceActions.clearPreview();
      }
    },
    [pieceActions, resolveAxialFromPage],
  );

  const draggedPiece = dragState ? view.tray[dragState.trayIndex] ?? null : null;

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: bg }]}>
      <AnimatedFade
        triggerKey="gameplay-hud"
        animateOnMount
        fromOpacity={0}
        durationMs={MOTION_TIMINGS.screenTransition.durationMs}
        reduceMotion={reduceMotion}
        style={styles.hud}
      >
        <AnimatedScale
          scale={isPausePressed ? 0.92 : 1}
          spring={MOTION_SPRINGS.snappy}
          reduceMotion={reduceMotion}
        >
          <Pressable
            testID="game-pause-button"
            onPress={() => controller.togglePause()}
            onPressIn={() => setIsPausePressed(true)}
            onPressOut={() => setIsPausePressed(false)}
            style={[styles.pauseBtn, { backgroundColor: cardBg }]}
          >
            <Text style={[styles.pauseText, { color: textColor }]}>II</Text>
          </Pressable>
        </AnimatedScale>

        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: textColor }]}>{t(view.titleKey)}</Text>
          {view.lastPointsEarned ? (
            <Text style={[styles.feedbackText, { color: view.accentColor }]}>
              +{view.lastPointsEarned} pts
              {view.lastLinesCleared > 1 ? ` · COMBO x${view.lastLinesCleared}!` : ''}
              {view.lastLinesCleared === 1 ? ' · ¡Línea!' : ''}
              {view.streak > 1 ? ` · Racha x${view.streak}` : ''}
            </Text>
          ) : null}
        </View>

        <View style={styles.scores}>
          <View style={[styles.scorePill, { backgroundColor: cardBg }]}>
            <Text style={[styles.scoreLabel, { color: mutedColor }]}>{t('common.score')}</Text>
            <AnimatedPulse
              triggerKey={String(view.score)}
              fromScale={1.16}
              spring={MOTION_SPRINGS.snappy}
              reduceMotion={reduceMotion}
            >
              <Text style={[styles.scoreValue, { color: textColor }]}>{view.score}</Text>
            </AnimatedPulse>
          </View>
          <View style={[styles.scorePill, { backgroundColor: cardBg }]}>
            <Text style={[styles.scoreLabel, { color: mutedColor }]}>{t('common.best')}</Text>
            <AnimatedPulse
              triggerKey={String(view.bestScore)}
              fromScale={1.16}
              spring={MOTION_SPRINGS.snappy}
              reduceMotion={reduceMotion}
            >
              <Text style={[styles.scoreValue, { color: view.accentColor }]}>{view.bestScore}</Text>
            </AnimatedPulse>
          </View>
        </View>
      </AnimatedFade>

      <View style={styles.boardSection}>
        <View ref={boardRef} onLayout={measureBoard} style={styles.boardBox}>
          <HexBoardSvg
            cells={view.cells}
            moveCount={view.moveCount}
            isDark={isDark}
            onCellPress={(q, r) => {
              void controller.placeAtCell(q, r);
            }}
          />
          <LineClearBanner
            triggerKey={view.moveCount}
            linesCleared={view.lastLinesCleared}
            pointsEarned={view.lastPointsEarned ?? 0}
            streak={view.streak}
            accentColor={view.accentColor}
          />
        </View>
      </View>

      <View style={styles.traySection}>
        <PieceTray
          tray={view.tray}
          accentColor={view.accentColor}
          isDark={isDark}
          draggingIndex={dragState?.trayIndex ?? null}
          onSelectPiece={(idx) => controller.selectTrayPiece(idx)}
          onRotatePiece={(idx) => pieceActions.rotateTrayPiece(idx)}
          onDragStart={handleDragStart}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
        />
      </View>

      {dragState && draggedPiece ? (
        <View
          pointerEvents="none"
          style={[
            styles.floatingGhost,
            {
              left: dragState.pageX - 44,
              top: dragState.pageY - 44,
            },
          ]}
        >
          <MiniPieceSvg piece={draggedPiece} hexSize={16} svgSize={88} />
        </View>
      ) : null}

      {view.isPaused ? (
        <PauseOverlay
          title={t('pause.title')}
          resumeLabel={t('pause.resume')}
          restartLabel={t('pause.restart')}
          exitLabel={t('pause.exit')}
          accentColor={view.accentColor}
          isDark={isDark}
          onResume={() => controller.togglePause()}
          onRestart={() => {
            void controller.restart();
          }}
          onExit={() => controller.exitToHome()}
        />
      ) : null}

      {view.isGameOver ? (
        <DefeatOverlay
          title={t('defeat.title_lines')}
          reason={t('defeat.reason_lines')}
          scoreLabel={t('common.score')}
          bestLabel={t('common.best')}
          newBestLabel={t('common.new_best')}
          retryLabel={t('defeat.retry')}
          homeLabel={t('common.home')}
          score={view.score}
          bestScore={view.bestScore}
          isNewBest={view.isNewBest}
          accentColor={view.accentColor}
          isDark={isDark}
          onRetry={() => {
            void controller.restart();
          }}
          onHome={() => controller.exitToHome()}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    userSelect: 'none',
  } as Record<string, unknown>,
  hud: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pauseBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseText: { fontSize: 15, fontWeight: '800', letterSpacing: 1 },
  titleBlock: { flex: 1, paddingHorizontal: 6 },
  title: { fontSize: 18, fontWeight: '700' },
  feedbackText: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  scores: { flexDirection: 'row', gap: 8 },
  scorePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: 66,
  },
  scoreLabel: { fontSize: 10, fontWeight: '600', textTransform: 'uppercase' },
  scoreValue: { fontSize: 16, fontWeight: '800' },
  boardSection: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardBox: {
    width: '100%',
    maxWidth: 380,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  traySection: {
    width: '100%',
    alignItems: 'center',
    paddingBottom: 12,
  },
  floatingGhost: {
    position: 'absolute',
    opacity: 0.9,
  },
});
