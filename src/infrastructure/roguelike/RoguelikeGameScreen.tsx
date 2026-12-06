import { useCallback, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';
import type {
  RoguelikeHandTileDTO,
  RoguelikeRelicDTO,
  RoguelikeViewDTO,
} from '../../application/dtos';
import type {
  IRoguelikeActionsController,
  IRoguelikeController,
  IRoguelikePackController,
  IRoguelikeShopController,
  IThemeController,
} from '../../application/ports';
import {
  CELL_COLOR_PALETTE,
  hexPolygonPoints,
  pixelToAxial,
} from '../game/HexBoardSvg';
import {
  BORDER_WIDTH,
  RADIUS,
  resolveAccentColor,
  SPACING,
  TYPOGRAPHY,
  useTheme,
} from '../theme';
import { AppButton, MenuBackground } from '../ui';
import {
  RELIC_BOARD_HEX_SIZE,
  RELIC_BOARD_VIEW_HEIGHT,
  RELIC_BOARD_VIEW_WIDTH,
  RelicBoardView,
} from './RelicBoardView';
import { RelicBossIntroBanner } from './RelicBossIntroBanner';
import { RelicDetailModal } from './RelicDetailModal';
import { RelicHandTray } from './RelicHandTray';
import { RelicHudHeader } from './RelicHudHeader';
import { RelicPatternsSheet } from './RelicPatternsSheet';
import { RelicRoadmapSheet } from './RelicRoadmapSheet';
import { RelicScoreOverlay } from './RelicScoreOverlay';
import { RelicShopSheet } from './RelicShopSheet';
import { RelicEmblem } from './RelicSvgIcons';

export interface RoguelikeGameScreenProps {
  readonly view: RoguelikeViewDTO;
  readonly controller: IRoguelikeController;
  readonly actionsController: IRoguelikeActionsController;
  readonly shopController: IRoguelikeShopController;
  readonly packController: IRoguelikePackController;
  readonly themeController: IThemeController;
}

interface BoardBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface DragState {
  readonly tile: RoguelikeHandTileDTO;
  readonly x: number;
  readonly y: number;
  readonly moved: boolean;
}

interface PendingScoreSnapshot {
  readonly initialChips: number;
  readonly initialMult: number;
  readonly preHandScore: number;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const ANDROID_TOP_INSET =
  Platform.OS === 'android' ? (StatusBar.currentHeight ?? 28) + 8 : 0;

export function RoguelikeGameScreen({
  view,
  controller,
  actionsController,
  shopController,
  packController,
  themeController,
}: RoguelikeGameScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const accentColor = resolveAccentColor(view.accentColor, theme);
  const [showPatterns, setShowPatterns] = useState(false);
  const [showRoadmap, setShowRoadmap] = useState(false);
  const [inspectedRelic, setInspectedRelic] = useState<RoguelikeRelicDTO | null>(null);
  const [dismissedBossTag, setDismissedBossTag] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [settledMoveNumber, setSettledMoveNumber] = useState<number>(0);
  const [scoreSnap, setScoreSnap] = useState<PendingScoreSnapshot | null>(null);

  const boardRef = useRef<ComponentRef<typeof View>>(null);
  const boardBoundsRef = useRef<BoardBounds | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragLastRef = useRef<{ x: number; y: number } | null>(null);
  const [scoreScale] = useState(() => new Animated.Value(1));

  const isScoreOverlayOpen =
    view.lastHand !== null && view.lastHand.moveNumber > settledMoveNumber;

  const handleFinishScoreOverlay = useCallback(() => {
    if (view.lastHand) {
      setSettledMoveNumber(view.lastHand.moveNumber);
    }
    setScoreSnap(null);
    scoreScale.setValue(1.22);
    Animated.spring(scoreScale, {
      toValue: 1,
      stiffness: 200,
      damping: 12,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [scoreScale, view.lastHand]);

  const handlePlayHand = useCallback(() => {
    if (!view.canPlayHand || isScoreOverlayOpen) return;
    setScoreSnap({
      initialChips: view.previewChips,
      initialMult: view.previewMult,
      preHandScore: view.roundScore,
    });
    controller.playHand();
  }, [controller, isScoreOverlayOpen, view]);

  const measureBoard = useCallback(() => {
    const node = boardRef.current as
      | (ComponentRef<typeof View> & {
          getBoundingClientRect?: () => { left: number; top: number; width: number; height: number };
          measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void;
        })
      | null;
    if (!node) return;
    if (Platform.OS === 'web' && typeof node.getBoundingClientRect === 'function') {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        boardBoundsRef.current = {
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
        };
      }
      return;
    }
    node.measureInWindow?.((x, y, width, height) => {
      if (width > 0 && height > 0) {
        boardBoundsRef.current = { x, y, width, height };
      }
    });
  }, []);

  const resolveAxialFromPage = useCallback(
    (pageX: number, pageY: number): { q: number; r: number } | null => {
      const b = boardBoundsRef.current;
      if (!b) return null;
      const inside =
        pageX >= b.x && pageX <= b.x + b.width && pageY >= b.y && pageY <= b.y + b.height;
      if (!inside) return null;
      const svgX = ((pageX - b.x) / b.width) * RELIC_BOARD_VIEW_WIDTH - RELIC_BOARD_VIEW_WIDTH / 2;
      const svgY = ((pageY - b.y) / b.height) * RELIC_BOARD_VIEW_HEIGHT - RELIC_BOARD_VIEW_HEIGHT / 2;
      return pixelToAxial(svgX, svgY, RELIC_BOARD_HEX_SIZE);
    },
    [],
  );

  const handleDragStart = useCallback(
    (tile: RoguelikeHandTileDTO, x: number, y: number) => {
      measureBoard();
      dragStartRef.current = { x, y };
      dragLastRef.current = { x, y };
      setDragState({ tile, x, y, moved: false });
    },
    [measureBoard],
  );

  const handleDragMove = useCallback(
    (x: number, y: number) => {
      const nextX = x || dragLastRef.current?.x || 0;
      const nextY = y || dragLastRef.current?.y || 0;
      dragLastRef.current = { x: nextX, y: nextY };
      const start = dragStartRef.current;
      const moved = start ? Math.hypot(nextX - start.x, nextY - start.y) >= 8 : false;
      setDragState((prev) => (prev ? { ...prev, x: nextX, y: nextY, moved } : null));
      if (moved) {
        const axial = resolveAxialFromPage(nextX, nextY);
        setHoverKey(axial ? `${axial.q},${axial.r}` : null);
      }
    },
    [resolveAxialFromPage],
  );

  const handleDragEnd = useCallback(
    (index: number, x: number, y: number) => {
      const finalX = x || dragLastRef.current?.x || 0;
      const finalY = y || dragLastRef.current?.y || 0;
      const start = dragStartRef.current;
      const moved = start ? Math.hypot(finalX - start.x, finalY - start.y) >= 8 : false;
      const axial = moved ? resolveAxialFromPage(finalX, finalY) : null;
      dragStartRef.current = null;
      dragLastRef.current = null;
      setDragState(null);
      setHoverKey(null);
      if (axial) {
        controller.selectHandTile(index);
        controller.pressBoardCell(axial.q, axial.r);
      }
    },
    [controller, resolveAxialFromPage],
  );

  const showBossIntro =
    view.isBoss &&
    view.phase === 'PLAYING' &&
    !view.isDefeated &&
    view.roundScore === 0 &&
    dismissedBossTag !== view.stageTag;

  const shownRoundScore =
    isScoreOverlayOpen && scoreSnap ? scoreSnap.preHandScore : view.roundScore;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
      <MenuBackground theme={theme} isDark={isDark} />

      <View style={styles.container}>
        <RelicHudHeader
          ante={view.ante}
          anteStages={view.anteStages}
          stageName={view.stageName}
          isBoss={view.isBoss}
          bossRule={view.bossRule}
          roundScore={shownRoundScore}
          targetScore={view.targetScore}
          handsRemaining={view.handsRemaining}
          discardsRemaining={view.discardsRemaining}
          coins={view.coins}
          accentColor={accentColor}
          scoreScale={scoreScale}
          theme={theme}
          onExitHome={() => controller.exitToHome()}
          onOpenPatterns={() => setShowPatterns(true)}
          onOpenRoadmap={() => setShowRoadmap(true)}
        />

        {/* Active Relics Strip */}
        <View style={styles.relicStrip}>
          {Array.from({ length: view.maxRelics }).map((_, idx) => {
            const relic = view.relics[idx];
            if (!relic) {
              return (
                <View
                  key={`empty-${idx}`}
                  style={[
                    styles.relicSlot,
                    styles.relicEmpty,
                    { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderDefault },
                  ]}
                />
              );
            }
            return (
              <Pressable
                key={`${relic.id}-${idx}`}
                onPress={() => setInspectedRelic(relic)}
                style={[
                  styles.relicSlot,
                  { backgroundColor: theme.surface, borderColor: relic.accentColor },
                ]}
              >
                <RelicEmblem iconKey={relic.iconKey} color={relic.accentColor} size={30} />
                <Text
                  style={[styles.relicName, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  {relic.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Live Pattern Preview Bar */}
        <View
          style={[
            styles.evalBar,
            { backgroundColor: theme.surface, borderColor: theme.borderDefault },
          ]}
        >
          <View style={styles.evalLeft}>
            <Text
              style={[
                styles.evalPattern,
                {
                  color: view.previewPatternName ? theme.textPrimary : theme.textTertiary,
                },
              ]}
              numberOfLines={1}
            >
              {view.hideHandColors && view.pendingCount > 0
                ? 'Figura Oculta (Jefe)'
                : view.previewPatternName
                  ? `${view.previewPatternName} · Nv.${view.previewPatternLevel}`
                  : 'Arrastra o toca fichas al tablero'}
            </Text>
            <Text style={[styles.evalSub, { color: theme.textSecondary }]} numberOfLines={1}>
              {view.hideHandColors && view.pendingCount > 0
                ? `${view.pendingCount} fichas colocadas · se revelan al puntuar`
                : view.previewPatternName
                  ? `${view.previewCount} fichas activas`
                  : 'Forma figuras para multiplicar puntos'}
            </Text>
          </View>
          <View style={styles.formulaRow}>
            <View style={[styles.numPill, { backgroundColor: '#0891B2' }]}>
              <Text style={styles.numText}>
                {view.hideHandColors && view.pendingCount > 0
                  ? '?'
                  : view.previewPatternName
                    ? view.previewChips
                    : 0}
              </Text>
            </View>
            <Text style={[styles.timesText, { color: theme.textTertiary }]}>×</Text>
            <View style={[styles.numPill, { backgroundColor: accentColor }]}>
              <Text style={styles.numText}>
                {view.hideHandColors && view.pendingCount > 0
                  ? '?'
                  : view.previewPatternName
                    ? view.previewMult
                    : 0}
              </Text>
            </View>
          </View>
        </View>

        {/* Compact Dynamic-Shape Board */}
        <View ref={boardRef} onLayout={measureBoard} style={styles.boardBox}>
          <RelicBoardView
            cells={view.cells}
            hoverKey={isScoreOverlayOpen ? null : hoverKey}
            hideBoardTiles={view.hideHandColors}
            disabledColor={view.disabledColor}
            theme={theme}
            isDark={isDark}
            onCellPress={(q, r) => {
              if (!isScoreOverlayOpen) controller.pressBoardCell(q, r);
            }}
          />
        </View>

        {/* Bottom Hand Dock */}
        <View
          style={[
            styles.dock,
            { backgroundColor: theme.surface, borderColor: theme.borderDefault },
          ]}
        >
          <View style={styles.dockHeader}>
            <Text style={[styles.dockLabel, { color: theme.textSecondary }]}>
              {view.hideHandColors ? 'MANO OCULTA' : 'TU MANO'}
            </Text>
            <Pressable
              disabled={view.pendingCount === 0 || isScoreOverlayOpen}
              onPress={() => actionsController.recallAll()}
            >
              <Text
                style={[
                  styles.recallText,
                  { color: view.pendingCount > 0 ? accentColor : theme.textTertiary },
                ]}
              >
                Devolver fichas
              </Text>
            </Pressable>
          </View>

          <RelicHandTray
            hand={view.hand}
            hideHandColors={view.hideHandColors}
            disabledColor={view.disabledColor}
            draggingIndex={dragState?.moved ? dragState.tile.index : null}
            accentColor={accentColor}
            theme={theme}
            onSelectTile={(idx) => controller.selectHandTile(idx)}
            onDragStart={handleDragStart}
            onDragMove={handleDragMove}
            onDragEnd={handleDragEnd}
          />

          <View style={styles.actionsRow}>
            <View style={styles.discardWrap}>
              <AppButton
                label="Descartar"
                size="m"
                variant="secondary"
                fullWidth
                theme={theme}
                isDark={isDark}
                disabled={!view.canDiscard || isScoreOverlayOpen}
                onPress={() => actionsController.discardSelected()}
              />
            </View>
            <View style={styles.playWrap}>
              <AppButton
                label={
                  view.canPlayHand
                    ? 'Jugar Mano'
                    : view.minTilesToPlay > 1 && view.pendingCount < view.minTilesToPlay
                      ? `Min. ${view.minTilesToPlay} fichas`
                      : 'Coloca fichas'
                }
                size="m"
                variant="primary"
                fullWidth
                theme={theme}
                isDark={isDark}
                disabled={!view.canPlayHand || isScoreOverlayOpen}
                onPress={handlePlayHand}
              />
            </View>
          </View>
        </View>
      </View>

      {/* Drag Ghost Hex */}
      {dragState?.moved ? (
        <View
          pointerEvents="none"
          style={[
            styles.dragGhost,
            { left: dragState.x - 28, top: dragState.y - 42 },
          ]}
        >
          <Svg width={56} height={56} viewBox="-26 -26 52 52">
            <Polygon
              points={hexPolygonPoints(0, 0, 22)}
              fill={
                view.hideHandColors
                  ? '#475569'
                  : (CELL_COLOR_PALETTE[dragState.tile.color] ?? accentColor)
              }
              stroke="#FFFFFF"
              strokeWidth={2}
            />
            <SvgText
              x={0}
              y={5}
              fontSize={13}
              fontWeight="800"
              fill="#FFFFFF"
              textAnchor="middle"
            >
              {view.hideHandColors ? '?' : String(dragState.tile.value)}
            </SvgText>
          </Svg>
        </View>
      ) : null}

      {/* Centered Balatro-Style Scoring Overlay Modal */}
      {isScoreOverlayOpen && view.lastHand ? (
        <RelicScoreOverlay
          key={`score-${view.lastHand.moveNumber}`}
          hand={view.lastHand}
          patternKey={view.lastHand.steps[0]?.sourceId ?? 'triangle'}
          initialChips={scoreSnap?.initialChips ?? view.lastHand.baseChips}
          initialMult={scoreSnap?.initialMult ?? view.lastHand.baseMult}
          relics={view.relics}
          accentColor={accentColor}
          theme={theme}
          onFinish={handleFinishScoreOverlay}
        />
      ) : null}

      {view.phase === 'SHOP' && view.shop && !isScoreOverlayOpen ? (
        <RelicShopSheet
          shop={view.shop}
          equippedRelics={view.relics}
          coins={view.coins}
          maxRelics={view.maxRelics}
          nextStageName={view.nextStageName}
          nextStageIsBoss={view.nextStageIsBoss}
          accentColor={accentColor}
          theme={theme}
          isDark={isDark}
          shopController={shopController}
          packController={packController}
        />
      ) : null}

      {showBossIntro && view.bossRule ? (
        <RelicBossIntroBanner
          level={view.ante}
          bossName={view.stageName}
          bossRule={view.bossRule}
          targetScore={view.targetScore}
          theme={theme}
          isDark={isDark}
          onDismiss={() => setDismissedBossTag(view.stageTag)}
        />
      ) : null}

      {showPatterns ? (
        <RelicPatternsSheet
          patterns={view.patterns}
          accentColor={accentColor}
          theme={theme}
          onClose={() => setShowPatterns(false)}
        />
      ) : null}

      {showRoadmap ? (
        <RelicRoadmapSheet
          ante={view.ante}
          stages={view.anteStages}
          accentColor={accentColor}
          theme={theme}
          isDark={isDark}
          onClose={() => setShowRoadmap(false)}
        />
      ) : null}

      {inspectedRelic ? (
        <RelicDetailModal
          relic={inspectedRelic}
          theme={theme}
          isDark={isDark}
          onClose={() => setInspectedRelic(null)}
        />
      ) : null}

      {view.isDefeated && !isScoreOverlayOpen ? (
        <View style={[styles.defeatBackdrop, { backgroundColor: theme.backdrop }]}>
          <View
            style={[
              styles.defeatCard,
              { backgroundColor: theme.surface, borderColor: theme.borderDefault },
            ]}
          >
            <Text style={[TYPOGRAPHY.title1, { color: theme.textPrimary }]}>
              Fin de la Run
            </Text>
            <Text
              style={[TYPOGRAPHY.body, { color: theme.textSecondary, textAlign: 'center' }]}
            >
              Te quedaste sin manos en {view.stageTag} ({view.roundScore} / {view.targetScore} pts).
            </Text>
            <Text style={[TYPOGRAPHY.title2, { color: accentColor }]}>
              Total: {view.totalScore} pts
            </Text>
            <AppButton
              label="Nueva Run"
              size="l"
              fullWidth
              theme={theme}
              isDark={isDark}
              onPress={() => {
                setDismissedBossTag(null);
                setSettledMoveNumber(0);
                setScoreSnap(null);
                controller.restartRun();
              }}
            />
            <AppButton
              label="Volver al Inicio"
              size="m"
              variant="secondary"
              fullWidth
              theme={theme}
              isDark={isDark}
              onPress={() => controller.exitToHome()}
            />
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: ANDROID_TOP_INSET,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: SPACING.s3,
    paddingVertical: SPACING.s2,
    gap: SPACING.s2,
  },
  relicStrip: { flexDirection: 'row', gap: 6, height: 54 },
  relicSlot: {
    flex: 1,
    height: 54,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    gap: 2,
  },
  relicEmpty: { borderStyle: 'dashed', opacity: 0.35 },
  relicName: { fontSize: 8.5, fontWeight: '700' },
  evalBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
  },
  evalLeft: { flex: 1 },
  evalPattern: { fontSize: 13, fontWeight: '800' },
  evalSub: { fontSize: 10 },
  formulaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  numPill: {
    minWidth: 42,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  numText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  timesText: { fontSize: 13, fontWeight: '800' },
  boardBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    maxHeight: 225,
  },
  dock: {
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thin,
    padding: 10,
    gap: 8,
  },
  dockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dockLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  recallText: { fontSize: 11, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', gap: 8 },
  discardWrap: { flex: 1 },
  playWrap: { flex: 1.6 },
  dragGhost: { position: 'absolute', zIndex: 80 },
  defeatBackdrop: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.s6,
    zIndex: 70,
  },
  defeatCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s6,
    alignItems: 'center',
    gap: SPACING.s3,
  },
});
