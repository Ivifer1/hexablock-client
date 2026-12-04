import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  AppState,
  BackHandler,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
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
  HEX_BOARD_HEX_SIZE,
  HEX_BOARD_VIEW_SIZE,
  HexBoardSvg,
  axialToPixel,
  pixelToAxial,
} from './game/HexBoardSvg';
import { LineClearBanner } from './game/LineClearBanner';
import { MiniPieceSvg, PieceTray } from './game/PieceTray';
import { computeHomeLayoutMetrics } from './homeLayout';
import {
  AnimatedDragGhost,
  AnimatedFade,
  AnimatedPulse,
  AnimatedScale,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useDragGhostController,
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

interface GamePlayScreenProps {
  readonly view: GamePlayViewDTO;
  readonly controller: IGamePlayController;
  readonly pieceActions: IGamePieceActionsController;
  readonly textCatalog: ITextCatalog;
  readonly themeController: IThemeController;
  readonly locale: LocaleCode;
  readonly onPause?: () => void;
}

interface BoardBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const GHOST_SIZE = 88;
const GHOST_HALF_SIZE = GHOST_SIZE / 2;
const DRAG_FINGER_OFFSET_Y = Platform.OS === 'web' ? 0 : 72;
const GHOST_ACTIVE_OPACITY = 0.78;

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

export function GamePlayScreen({
  view,
  controller,
  pieceActions,
  textCatalog,
  themeController,
  locale,
  onPause,
}: GamePlayScreenProps) {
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

  const t = (key: string) => textCatalog.resolve(key, locale);
  const sfx = useSoundEffects();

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
  const [isPausePressed, setIsPausePressed] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hadProgress, setHadProgress] = useState(false);
  const reduceMotion = useReducedMotion();

  const isFreshMatch = view.moveCount === 0 && view.score === 0;
  if (!isFreshMatch && !hadProgress) {
    setHadProgress(true);
  } else if (isFreshMatch && hadProgress) {
    setHadProgress(false);
    setElapsedSeconds(0);
  }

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
      const liftedY = pageY - DRAG_FINGER_OFFSET_Y;
      dragGhost.start(pageX, liftedY, GHOST_ACTIVE_OPACITY, reduceMotion);
      setDraggingIndex(trayIndex);
    },
    [measureBoard, dragGhost, reduceMotion],
  );

  const handleDragMove = useCallback(
    (trayIndex: number, pageX: number, pageY: number) => {
      const liftedY = pageY - DRAG_FINGER_OFFSET_Y;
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
      const liftedY = pageY - DRAG_FINGER_OFFSET_Y;
      const axial = resolveAxialFromPage(trayIndex, pageX, liftedY);
      lastPreviewKeyRef.current = null;
      setDraggingIndex(null);
      if (axial) {
        void pieceActions.placePieceAt(trayIndex, axial.q, axial.r);
      } else {
        pieceActions.clearPreview();
      }
    },
    [pieceActions, resolveAxialFromPage],
  );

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

  const feedbackSummary = view.lastPointsEarned
    ? `+${view.lastPointsEarned} pts${
        view.lastLinesCleared > 1
          ? ` · COMBO x${view.lastLinesCleared}`
          : view.lastLinesCleared === 1
            ? ' · ¡Línea!'
            : ''
      }${view.streak > 1 ? ` · Racha x${view.streak}` : ''}`
    : null;

  return (
    <MenuScreenShell
      theme={theme}
      isDark={isDark}
      horizontalPadding={layout.horizontalPadding}
      topSafeInset={layout.topSafeInset}
      bodyPaddingTop={SPACING.s2}
      bodyPaddingBottom={layout.bottomSafeInset + SPACING.s3}
      transitionKey="gameplay-screen"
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
      overlay={
        draggingIndex !== null && draggedPiece ? (
          <AnimatedDragGhost
            controller={dragGhost}
            offsetX={GHOST_HALF_SIZE}
            offsetY={GHOST_HALF_SIZE}
            style={styles.floatingGhost}
          >
            <MiniPieceSvg
              piece={draggedPiece}
              hexSize={16}
              svgSize={GHOST_SIZE}
              theme={theme}
              isDark={isDark}
            />
          </AnimatedDragGhost>
        ) : null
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
                <Text style={styles.scoreValue}>{view.score}</Text>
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
                <Text style={styles.bestValue}>{view.bestScore}</Text>
              </AnimatedPulse>
            </View>
          </View>
        </View>

        <View style={styles.feedbackSlot}>
          {feedbackSummary ? (
            <AnimatedFade
              triggerKey={`feedback-${view.moveCount}`}
              animateOnMount
              fromOpacity={0}
              fromScale={0.94}
              durationMs={MOTION_TIMINGS.cardFade.durationMs}
              reduceMotion={reduceMotion}
              style={styles.feedbackBadge}
            >
              <Text testID="game-feedback-badge" style={styles.feedbackText}>
                {feedbackSummary}
              </Text>
            </AnimatedFade>
          ) : null}
        </View>

        <View style={styles.boardSection}>
          <View ref={boardRef} onLayout={measureBoard} style={styles.boardBox}>
            <HexBoardSvg
              cells={view.cells}
              moveCount={view.moveCount}
              isDark={isDark}
              theme={theme}
              onCellPress={(q, r) => {
                void controller.placeAtCell(q, r);
              }}
            />
            <LineClearBanner
              triggerKey={view.moveCount}
              linesCleared={view.lastLinesCleared}
              pointsEarned={view.lastPointsEarned ?? 0}
              streak={view.streak}
              accentColor={resolvedAccent}
              theme={theme}
            />
          </View>
        </View>

        <View style={styles.statsBar}>
          <View style={styles.statPill}>
            <Text style={styles.statLabel}>{t('common.moves')}</Text>
            <Text testID="game-moves-value" style={styles.statValue}>
              {view.moveCount}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statPill}>
            <Text style={styles.statLabel}>{t('common.time')}</Text>
            <Text testID="game-time-value" style={styles.statValue}>
              {formatElapsedTime(elapsedSeconds)}
            </Text>
          </View>
        </View>

        <View style={styles.traySection}>
          <PieceTray
            tray={view.tray}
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
    scoreSection: {
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: SPACING.s4,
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
    body: {
      flex: 1,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'space-between',
      userSelect: 'none',
    } as Record<string, unknown>,
    feedbackSlot: {
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: SPACING.s1,
    },
    feedbackBadge: {
      paddingHorizontal: SPACING.s3,
      paddingVertical: 5,
      borderRadius: RADIUS.sm,
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.subtle),
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.borderDefault, accentColor, TINT_RATIO.strong),
    },
    feedbackText: {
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
      maxWidth: 380,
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
      marginTop: SPACING.s1,
      marginBottom: SPACING.s5,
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
    traySection: {
      width: '100%',
      alignItems: 'center',
      paddingTop: SPACING.s2,
    },
    floatingGhost: {
      position: 'absolute',
      left: 0,
      top: 0,
      width: GHOST_SIZE,
      height: GHOST_SIZE,
      zIndex: 50,
      opacity: 0.92,
    },
  });
}
