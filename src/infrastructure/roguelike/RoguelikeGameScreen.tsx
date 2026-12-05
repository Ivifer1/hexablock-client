import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  SafeAreaView,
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
import { RelicShopSheet } from './RelicShopSheet';
import { RelicEmblem } from './RelicSvgIcons';

export interface RoguelikeGameScreenProps {
  readonly view: RoguelikeViewDTO;
  readonly controller: IRoguelikeController;
  readonly actionsController: IRoguelikeActionsController;
  readonly shopController: IRoguelikeShopController;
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
  readonly pageX: number;
  readonly pageY: number;
  readonly startX: number;
  readonly startY: number;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function RoguelikeGameScreen({
  view,
  controller,
  actionsController,
  shopController,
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

  const boardRef = useRef<ComponentRef<typeof View>>(null);
  const boardBoundsRef = useRef<BoardBounds | null>(null);

  const [scoreScale] = useState(() => new Animated.Value(1));
  const [formulaPop] = useState(() => new Animated.Value(1));
  const [relicBounce] = useState(() => new Animated.Value(0));
  const [burstOpacity] = useState(() => new Animated.Value(0));
  const [burstY] = useState(() => new Animated.Value(12));
  const burstText = view.lastHand ? `+${view.lastHand.totalPoints} pts` : null;

  useEffect(() => {
    if (!view.lastHand) return;
    scoreScale.setValue(1.22);
    formulaPop.setValue(1.18);
    relicBounce.setValue(-8);
    burstOpacity.setValue(1);
    burstY.setValue(12);

    Animated.parallel([
      Animated.spring(scoreScale, {
        toValue: 1,
        stiffness: 240,
        damping: 13,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(formulaPop, {
        toValue: 1,
        stiffness: 240,
        damping: 14,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(relicBounce, {
        toValue: 0,
        stiffness: 200,
        damping: 10,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(burstY, {
        toValue: -36,
        duration: 850,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.sequence([
        Animated.delay(450),
        Animated.timing(burstOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]).start();
  }, [view.lastHand, burstOpacity, burstY, formulaPop, relicBounce, scoreScale]);

  const measureBoard = useCallback(() => {
    const node = boardRef.current as
      | (ComponentRef<typeof View> & {
          measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void;
        })
      | null;
    node?.measureInWindow?.((x, y, width, height) => {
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
    (tile: RoguelikeHandTileDTO, pageX: number, pageY: number) => {
      measureBoard();
      setDragState({ tile, pageX, pageY, startX: pageX, startY: pageY });
    },
    [measureBoard],
  );

  const handleDragMove = useCallback(
    (pageX: number, pageY: number) => {
      setDragState((prev) => (prev ? { ...prev, pageX, pageY } : null));
      const axial = resolveAxialFromPage(pageX, pageY);
      setHoverKey(axial ? `${axial.q},${axial.r}` : null);
    },
    [resolveAxialFromPage],
  );

  const handleDragEnd = useCallback(
    (index: number, pageX: number, pageY: number) => {
      const axial = resolveAxialFromPage(pageX, pageY);
      setDragState((prev) => {
        if (prev && axial) {
          const moved = Math.hypot(pageX - prev.startX, pageY - prev.startY);
          if (moved >= 10) {
            controller.selectHandTile(index);
            controller.pressBoardCell(axial.q, axial.r);
          }
        }
        return null;
      });
      setHoverKey(null);
    },
    [controller, resolveAxialFromPage],
  );

  const showBossIntro =
    view.isBoss &&
    view.phase === 'PLAYING' &&
    !view.isDefeated &&
    view.roundScore === 0 &&
    dismissedBossTag !== view.stageTag;

  const isDraggingMoved =
    dragState !== null &&
    Math.hypot(dragState.pageX - dragState.startX, dragState.pageY - dragState.startY) >= 10;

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
          roundScore={view.roundScore}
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

        {/* Active Relics Strip with Trigger Bounce */}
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
                    { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderStrong },
                  ]}
                >
                  <Text style={{ color: theme.textTertiary, fontWeight: '700' }}>+</Text>
                </View>
              );
            }
            const triggered = Boolean(relic.triggerLabel);
            return (
              <Animated.View
                key={`${relic.id}-${idx}`}
                style={[
                  styles.relicWrap,
                  triggered ? { transform: [{ translateY: relicBounce }] } : null,
                ]}
              >
                <Pressable
                  onPress={() => setInspectedRelic(relic)}
                  style={[
                    styles.relicSlot,
                    {
                      backgroundColor: theme.surface,
                      borderColor: triggered ? theme.warning : relic.accentColor,
                    },
                  ]}
                >
                  <RelicEmblem iconKey={relic.iconKey} color={relic.accentColor} size={32} />
                  <Text
                    style={[styles.relicName, { color: theme.textSecondary }]}
                    numberOfLines={1}
                  >
                    {relic.name}
                  </Text>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>

        {/* Live Pattern & Base x Mult */}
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
              {view.previewPatternName
                ? `${view.previewPatternName} · Nv.${view.previewPatternLevel}`
                : view.lastHand
                  ? `Ultima: ${view.lastHand.patternName} (+${view.lastHand.totalPoints})`
                  : 'Arrastra o toca fichas al tablero'}
            </Text>
            <Text style={[styles.evalSub, { color: theme.textSecondary }]} numberOfLines={1}>
              {view.previewPatternName
                ? `${view.previewCount} fichas activas + reliquias`
                : 'Arma figuras para multiplicar puntos'}
            </Text>
          </View>
          <Animated.View
            style={[styles.formulaRow, { transform: [{ scale: formulaPop }] }]}
          >
            <View style={[styles.numPill, { backgroundColor: '#0891B2' }]}>
              <Text style={styles.numText}>
                {view.previewPatternName ? view.previewChips : view.lastHand?.finalChips ?? 0}
              </Text>
            </View>
            <Text style={[styles.timesText, { color: theme.textTertiary }]}>×</Text>
            <View style={[styles.numPill, { backgroundColor: accentColor }]}>
              <Text style={styles.numText}>
                {view.previewPatternName ? view.previewMult : view.lastHand?.finalMult ?? 0}
              </Text>
            </View>
          </Animated.View>
        </View>

        {/* Board + Floating Score Burst */}
        <View ref={boardRef} onLayout={measureBoard} style={styles.boardBox}>
          <RelicBoardView
            cells={view.cells}
            hoverKey={hoverKey}
            theme={theme}
            isDark={isDark}
            onCellPress={(q, r) => controller.pressBoardCell(q, r)}
          />
          {burstText ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.scoreBurst,
                {
                  backgroundColor: accentColor,
                  opacity: burstOpacity,
                  transform: [{ translateY: burstY }],
                },
              ]}
            >
              <Text style={styles.scoreBurstText}>{burstText}</Text>
            </Animated.View>
          ) : null}
        </View>

        {/* Clean Bottom Thumb Dock */}
        <View
          style={[
            styles.dock,
            { backgroundColor: theme.surface, borderColor: theme.borderDefault },
          ]}
        >
          <View style={styles.dockHeader}>
            <Text style={[styles.dockLabel, { color: theme.textSecondary }]}>
              {view.hideHandColors
                ? 'MANO OCULTA (JEFE)'
                : `TU MANO (${view.hand.filter((t) => !t.isPlaced).length})`}
            </Text>
            <Pressable
              disabled={view.pendingCount === 0}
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
            draggingIndex={isDraggingMoved ? dragState.tile.index : null}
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
                disabled={!view.canDiscard}
                onPress={() => actionsController.discardSelected()}
              />
            </View>
            <View style={styles.playWrap}>
              <AppButton
                label={view.canPlayHand ? 'Jugar Mano' : 'Coloca fichas'}
                size="m"
                variant="primary"
                fullWidth
                theme={theme}
                isDark={isDark}
                disabled={!view.canPlayHand}
                onPress={() => controller.playHand()}
              />
            </View>
          </View>
        </View>
      </View>

      {/* Drag Ghost Hex */}
      {isDraggingMoved && dragState ? (
        <View
          pointerEvents="none"
          style={[
            styles.dragGhost,
            { left: dragState.pageX - 28, top: dragState.pageY - 40 },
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

      {view.phase === 'SHOP' && view.shop ? (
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

      {view.isDefeated ? (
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
  safeArea: { flex: 1 },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: SPACING.s3,
    paddingVertical: SPACING.s2,
    gap: SPACING.s2,
  },
  relicStrip: { flexDirection: 'row', gap: 6 },
  relicWrap: { flex: 1 },
  relicSlot: {
    flex: 1,
    height: 58,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    gap: 2,
  },
  relicEmpty: { borderStyle: 'dashed', opacity: 0.55 },
  relicName: { fontSize: 9, fontWeight: '700' },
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
  boardBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scoreBurst: {
    position: 'absolute',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  scoreBurstText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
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
