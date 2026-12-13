import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import type {
  RoguelikeHandTileDTO,
  RoguelikeRelicDTO,
  RoguelikeViewDTO,
} from '../../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type IRoguelikeActionsController,
  type IRoguelikeController,
  type IRoguelikePackController,
  type IRoguelikeShopController,
  type ITextCatalog,
  type IThemeController,
  type LocaleCode,
} from '../../application/ports';
import { UI_SOUND_EFFECTS, useSoundEffects } from '../audio';
import { buildRoundedHexPath } from '../board/BoardViewportMath';
import { useBoardTouchPreview } from '../game/dragInteraction';
import { GameActionBar } from '../game/GameActionBar';
import { GameScreenLayout } from '../game/GameScreenLayout';
import {
  CELL_COLOR_PALETTE,
  resolvePieceBorderColor,
} from '../game/HexBoardSvg';
import { useHexDragAndDrop, type BoardGridLayout } from '../game/useHexDragAndDrop';
import {
  AnimatedDragGhost,
  AnimatedPulse,
  AnimatedScale,
  MOTION_SPRINGS,
} from '../motion';
import {
  LETTER_SPACING,
  resolveAccentColor,
  SPACING,
  TYPOGRAPHY,
  useTheme,
} from '../theme';
import { DiscardTileIcon, PlayHandIcon } from '../ui-icons/GameActionIcons';
import {
  RELIC_BOARD_HEX_SIZE,
  RELIC_BOARD_VIEW_HEIGHT,
  RELIC_BOARD_VIEW_WIDTH,
  RelicBoardView,
} from './RelicBoardView';
import { RelicBossIntroBanner } from './RelicBossIntroBanner';
import { RelicDetailModal } from './RelicDetailModal';
import { RelicHandTray } from './RelicHandTray';
import { RelicLevelStepper, RelicMetricsFooter } from './RelicHudHeader';
import { RelicPatternsSheet } from './RelicPatternsSheet';
import { RelicRoadmapSheet } from './RelicRoadmapSheet';
import { RelicScoreOverlay } from './RelicScoreOverlay';
import { RelicShopSheet } from './RelicShopSheet';

export interface RoguelikeGameScreenProps {
  readonly view: RoguelikeViewDTO;
  readonly controller: IRoguelikeController;
  readonly actionsController: IRoguelikeActionsController;
  readonly shopController: IRoguelikeShopController;
  readonly packController: IRoguelikePackController;
  readonly textCatalog: ITextCatalog;
  readonly themeController: IThemeController;
  readonly locale: LocaleCode;
  readonly onBack?: () => void;
  readonly onPause?: () => void;
  readonly onDefeatReady?: () => void;
}

interface PendingScoreSnapshot {
  readonly initialChips: number;
  readonly initialMult: number;
  readonly preHandScore: number;
}

function InfoCircleIcon({ color, size = 16 }: { readonly color: string; readonly size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9.5} stroke={color} strokeWidth={2} />
      <Path d="M12 16v-4.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={12} cy={8} r={1.1} fill={color} />
    </Svg>
  );
}

const RELIC_BOARD_LAYOUT: BoardGridLayout = {
  viewWidth: RELIC_BOARD_VIEW_WIDTH,
  viewHeight: RELIC_BOARD_VIEW_HEIGHT,
  hexSize: RELIC_BOARD_HEX_SIZE,
  offsetX: RELIC_BOARD_VIEW_WIDTH / 2,
  offsetY: RELIC_BOARD_VIEW_HEIGHT / 2,
  edgeMarginPx: 16,
};

const SINGLE_RELIC_CELLS = [{ q: 0, r: 0 }] as const;
const RELIC_GHOST_VIEWBOX_SIZE = 52;
const RELIC_GHOST_HEX_RADIUS = RELIC_BOARD_HEX_SIZE - 1.8;

export function RoguelikeGameScreen({
  view,
  controller,
  actionsController,
  shopController,
  packController,
  textCatalog,
  themeController,
  locale,
  onBack,
  onPause,
  onDefeatReady,
}: RoguelikeGameScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const accentColor = resolveAccentColor(view.accentColor, theme);
  const cyanAccent = theme.modeAccents.cyan ?? theme.primary;
  const sfx = useSoundEffects();

  const t = useCallback(
    (key: string, params?: Readonly<Record<string, string | number>>) =>
      params
        ? textCatalog.resolve({ key, parameters: params }, locale)
        : textCatalog.resolve(key, locale),
    [textCatalog, locale],
  );

  const [showPatterns, setShowPatterns] = useState(false);
  const [showRoadmap, setShowRoadmap] = useState(false);
  const [infoPressed, setInfoPressed] = useState(false);
  const [inspectedRelic, setInspectedRelic] = useState<RoguelikeRelicDTO | null>(null);
  const [dismissedBossTag, setDismissedBossTag] = useState<string | null>(null);
  const [draggedTile, setDraggedTile] = useState<RoguelikeHandTileDTO | null>(null);
  const [isDraggingMoved, setIsDraggingMoved] = useState(false);
  const [settledMoveNumber, setSettledMoveNumber] = useState<number>(0);
  const [scoreSnap, setScoreSnap] = useState<PendingScoreSnapshot | null>(null);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragLastRef = useRef<{ x: number; y: number } | null>(null);
  const isDraggingMovedRef = useRef(false);
  const cellsRef = useRef(view.cells);
  const defeatNotifiedRef = useRef(false);
  const prevPhaseRef = useRef(view.phase);

  const cellAvailabilityMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const cell of view.cells) {
      map.set(cell.key, cell.color === null && !cell.frozen);
    }
    return map;
  }, [view.cells]);

  useEffect(() => {
    cellsRef.current = view.cells;
  }, [view.cells]);

  const {
    setBoardNode,
    boardWidth,
    dragGhost,
    previewController,
    reduceMotion,
    measureBoard,
    resolveCoord,
    previewAtCoord,
    clearPreview,
    startDrag,
    moveDrag,
    endDrag,
  } = useHexDragAndDrop<null>({
    layout: RELIC_BOARD_LAYOUT,
    getPieceCells: () => SINGLE_RELIC_CELLS,
    isCellOnBoard: (q, r) => cellAvailabilityMap.has(`${q},${r}`),
    isCellAvailable: (q, r) => cellAvailabilityMap.get(`${q},${r}`) === true,
    showOverhang: false,
  });

  // Play victory chime when transitioning into SHOP after clearing a round
  useEffect(() => {
    if (view.phase === 'SHOP' && prevPhaseRef.current !== 'SHOP') {
      sfx.playSfx(STANDARD_SOUND_EFFECTS.VICTORY);
    }
    prevPhaseRef.current = view.phase;
  }, [sfx, view.phase]);

  // Reset local run state whenever a fresh run begins
  if (view.lastHand === null && settledMoveNumber > 0) {
    setSettledMoveNumber(0);
    setScoreSnap(null);
    setDismissedBossTag(null);
  }

  const isScoreOverlayOpen =
    view.lastHand !== null && view.lastHand.moveNumber > settledMoveNumber;

  useEffect(() => {
    if (!view.isDefeated) {
      defeatNotifiedRef.current = false;
      return;
    }
    if (!isScoreOverlayOpen && !defeatNotifiedRef.current) {
      defeatNotifiedRef.current = true;
      sfx.playSfx(STANDARD_SOUND_EFFECTS.DEFEAT);
      onDefeatReady?.();
    }
  }, [view.isDefeated, isScoreOverlayOpen, onDefeatReady, sfx]);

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
    onPause?.();
  }, [onPause, sfx]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handlePausePress();
      return true;
    });
    return () => subscription.remove();
  }, [handlePausePress]);

  useEffect(() => {
    if (!onPause) return undefined;
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        onPause();
      }
    });
    return () => subscription.remove();
  }, [onPause]);

  const handleFinishScoreOverlay = useCallback(() => {
    if (view.lastHand) {
      setSettledMoveNumber(view.lastHand.moveNumber);
    }
    setScoreSnap(null);
  }, [view.lastHand]);

  const handlePlayHand = useCallback(() => {
    if (!view.canPlayHand || isScoreOverlayOpen) return;
    sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
    setScoreSnap({
      initialChips: view.previewChips,
      initialMult: view.previewMult,
      preHandScore: view.roundScore,
    });
    controller.playHand();
  }, [controller, isScoreOverlayOpen, sfx, view]);

  const handleDiscard = useCallback(() => {
    if (!view.canDiscard || isScoreOverlayOpen) return;
    sfx.playSfx(STANDARD_SOUND_EFFECTS.TRAY_REFILL);
    actionsController.discardSelected();
  }, [actionsController, isScoreOverlayOpen, sfx, view.canDiscard]);

  const handleSelectTile = useCallback(
    (index: number) => {
      sfx.playSfx(STANDARD_SOUND_EFFECTS.PIECE_SELECT);
      controller.selectHandTile(index);
    },
    [controller, sfx],
  );

  const handleDragStart = useCallback(
    (tile: RoguelikeHandTileDTO, x: number, y: number) => {
      dragStartRef.current = { x, y };
      dragLastRef.current = { x, y };
      isDraggingMovedRef.current = false;
      setDraggedTile(tile);
      setIsDraggingMoved(false);
      startDrag(null, x, y);
    },
    [startDrag],
  );

  const handleDragMove = useCallback(
    (x: number, y: number) => {
      const nextX = x || dragLastRef.current?.x || 0;
      const nextY = y || dragLastRef.current?.y || 0;
      dragLastRef.current = { x: nextX, y: nextY };
      const start = dragStartRef.current;
      const moved =
        isDraggingMovedRef.current ||
        (start ? Math.hypot(nextX - start.x, nextY - start.y) >= 8 : false);
      if (moved) {
        if (!isDraggingMovedRef.current) {
          isDraggingMovedRef.current = true;
          setIsDraggingMoved(true);
        }
        moveDrag(null, nextX, nextY);
      }
    },
    [moveDrag],
  );

  const handleDragEnd = useCallback(
    (index: number, x: number, y: number) => {
      const finalX = x || dragLastRef.current?.x || 0;
      const finalY = y || dragLastRef.current?.y || 0;
      const start = dragStartRef.current;
      const moved =
        isDraggingMovedRef.current ||
        (start ? Math.hypot(finalX - start.x, finalY - start.y) >= 8 : false);
      const axial = moved ? endDrag(null, finalX, finalY) : null;
      if (!moved) {
        clearPreview();
      }
      dragStartRef.current = null;
      dragLastRef.current = null;
      isDraggingMovedRef.current = false;
      setDraggedTile(null);
      setIsDraggingMoved(false);
      if (axial) {
        controller.selectHandTile(index);
        controller.pressBoardCell(axial.q, axial.r);
        sfx.playSfx(STANDARD_SOUND_EFFECTS.PIECE_PLACE);
      }
    },
    [clearPreview, controller, endDrag, sfx],
  );

  const handleBoardCellPress = useCallback(
    (q: number, r: number) => {
      if (isScoreOverlayOpen) return;
      const targetCell = cellsRef.current.find((c) => c.q === q && c.r === r);
      if (!targetCell) return;
      if (targetCell.frozen) {
        sfx.playSfx(STANDARD_SOUND_EFFECTS.MOVE_REJECTED);
      } else if (targetCell.color) {
        sfx.playSfx(STANDARD_SOUND_EFFECTS.UNDO);
      } else {
        sfx.playSfx(STANDARD_SOUND_EFFECTS.PIECE_PLACE);
      }
      controller.pressBoardCell(q, r);
    },
    [controller, isScoreOverlayOpen, sfx],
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
    enabled: !isScoreOverlayOpen && view.phase === 'PLAYING' && !view.isDefeated,
    onMeasureBoard: measureBoard,
    resolveCoord: resolveDirectCoord,
    onPreview: handleDirectPreview,
    onClearPreview: clearPreview,
    onCommit: useCallback(
      (q: number, r: number) => {
        clearPreview();
        handleBoardCellPress(q, r);
      },
      [clearPreview, handleBoardCellPress],
    ),
  });

  const showBossIntro =
    view.isBoss &&
    view.phase === 'PLAYING' &&
    !view.isDefeated &&
    view.roundScore === 0 &&
    dismissedBossTag !== view.stageTag;

  const shownRoundScore =
    isScoreOverlayOpen && scoreSnap ? scoreSnap.preHandScore : view.roundScore;

  const goalAccent = view.isBoss ? theme.danger : accentColor;
  const isPatternHidden = view.hideHandColors && view.pendingCount > 0;
  const hasPattern = Boolean(view.previewPatternName) && !isPatternHidden;

  const playButtonLabel = view.canPlayHand
    ? t('relic.play_hand')
    : view.minTilesToPlay > 1 && view.pendingCount < view.minTilesToPlay
      ? t('relic.min_tiles', { n: view.minTilesToPlay })
      : t('relic.place_tiles');

  const ghostFill = draggedTile
    ? view.hideHandColors
      ? theme.textTertiary
      : (CELL_COLOR_PALETTE[draggedTile.color] ?? accentColor)
    : accentColor;

  return (
    <GameScreenLayout
      title={t(view.titleKey)}
      gameId={view.gameId}
      textCatalog={textCatalog}
      locale={locale}
      backLabel={t('common.back')}
      backTestID="relic-back-button"
      pauseLabel={t('game.pause')}
      pauseTestID="relic-pause-button"
      transitionKey="relic-gameplay-screen"
      theme={theme}
      isDark={isDark}
      accentColor={accentColor}
      onBackPress={handleBackPress}
      onPausePress={handlePausePress}
      metricsHeader={
        <RelicLevelStepper
          label={
            view.isBoss
              ? t('relic.level_boss_label', { n: view.ante })
              : t('relic.level_label', { n: view.ante })
          }
          accessibilityLabel={t('relic.roadmap_a11y')}
          anteStages={view.anteStages}
          isBoss={view.isBoss}
          accentColor={accentColor}
          theme={theme}
          onPress={() => {
            sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
            setShowRoadmap(true);
          }}
        />
      }
      primaryMetrics={[
        {
          key: 'score',
          label: t('common.score'),
          value: String(shownRoundScore),
          testID: 'relic-score-value',
        },
        {
          key: 'target',
          label: view.isBoss ? t('relic.boss_goal_short') : t('relic.goal_short'),
          value: String(view.targetScore),
          accented: true,
          labelAccentColor: view.isBoss ? theme.danger : undefined,
          valueAccentColor: goalAccent,
          testID: 'relic-target-value',
        },
      ]}
      metricsFooter={
        <RelicMetricsFooter
          roundScore={shownRoundScore}
          targetScore={view.targetScore}
          isBoss={view.isBoss}
          stageName={view.stageName}
          bossRule={view.bossRule}
          relics={view.relics}
          maxRelics={view.maxRelics}
          accentColor={accentColor}
          theme={theme}
          onInspectRelic={(relic) => {
            sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
            setInspectedRelic(relic);
          }}
        />
      }
      feedbackNode={
        <View style={styles.patternFeedbackRow}>
          <AnimatedPulse
            triggerKey={`${view.previewPatternName ?? 'none'}-${view.previewChips}-${view.previewMult}-${view.pendingCount}`}
            fromScale={hasPattern ? 1.12 : 1.03}
            spring={MOTION_SPRINGS.snappy}
            reduceMotion={reduceMotion}
            style={styles.patternReadoutGroup}
          >
            {isPatternHidden ? (
              <>
                <Text style={[styles.patternTitle, { color: theme.textPrimary }]}>
                  {t('relic.pattern_hidden')}
                </Text>
                <View style={[styles.dotSep, { backgroundColor: theme.borderStrong }]} />
                <Text style={styles.formulaText}>
                  <Text style={{ color: cyanAccent }}>?</Text>
                  <Text style={{ color: theme.textTertiary }}> × </Text>
                  <Text style={{ color: accentColor }}>?</Text>
                </Text>
              </>
            ) : hasPattern ? (
              <>
                <Text style={[styles.patternTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                  {view.previewPatternName}{' '}
                  <Text style={[styles.patternLevel, { color: theme.textSecondary }]}>
                    {t('relic.lvl_prefix', { n: view.previewPatternLevel })}
                  </Text>
                </Text>
                <View style={[styles.dotSep, { backgroundColor: theme.borderStrong }]} />
                <Text style={styles.formulaText}>
                  <Text style={{ color: cyanAccent }}>{view.previewChips}</Text>
                  <Text style={{ color: theme.textTertiary }}> × </Text>
                  <Text style={{ color: accentColor }}>{view.previewMult}</Text>
                </Text>
              </>
            ) : (
              <Text style={[styles.patternHint, { color: theme.textSecondary }]} numberOfLines={1}>
                {t('relic.pattern_empty')}
              </Text>
            )}
          </AnimatedPulse>
          <AnimatedScale
            scale={infoPressed ? 0.85 : 1}
            spring={MOTION_SPRINGS.snappy}
            reduceMotion={reduceMotion}
          >
            <Pressable
              testID="relic-patterns-info-button"
              accessibilityRole="button"
              accessibilityLabel={t('relic.patterns_a11y')}
              hitSlop={10}
              onPressIn={() => setInfoPressed(true)}
              onPressOut={() => setInfoPressed(false)}
              onPress={() => {
                sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                setShowPatterns(true);
              }}
              style={[styles.infoBtn, infoPressed && styles.pressed]}
            >
              <InfoCircleIcon color={theme.textSecondary} size={17} />
            </Pressable>
          </AnimatedScale>
        </View>
      }
      board={
        <View
          ref={setBoardNode}
          onLayout={measureBoard}
          collapsable={false}
          style={styles.boardBox}
          {...boardTouchResponder.panHandlers}
        >
          <RelicBoardView
            cells={view.cells}
            previewController={isScoreOverlayOpen ? undefined : previewController}
            hideBoardTiles={view.hideHandColors}
            disabledColor={view.disabledColor}
            theme={theme}
            isDark={isDark}
            onCellPress={handleBoardCellPress}
          />
        </View>
      }
      stats={[
        {
          key: 'hands',
          label: t('relic.hands_short'),
          value: String(view.handsRemaining),
          testID: 'relic-hands-value',
        },
        {
          key: 'discards',
          label: t('relic.discards_short'),
          value: String(view.discardsRemaining),
          testID: 'relic-discards-value',
        },
        {
          key: 'coins',
          label: t('relic.coins_short'),
          value: String(view.coins),
          testID: 'relic-coins-value',
        },
      ]}
      tray={
        <View style={styles.trayWrap}>
          <GameActionBar
            theme={theme}
            isDark={isDark}
            accentColor={accentColor}
            actions={[
              {
                key: 'discard',
                testID: 'relic-discard-button',
                label: t('relic.discard_tile'),
                tone: 'secondary',
                flex: 1,
                disabled: !view.canDiscard || isScoreOverlayOpen,
                soundEffect: 'none',
                leftIcon: ({ color, size }) => <DiscardTileIcon color={color} size={size} />,
                onPress: handleDiscard,
              },
              {
                key: 'play-hand',
                testID: 'relic-play-hand-button',
                label: playButtonLabel,
                tone: 'primary',
                flex: 1.35,
                disabled: !view.canPlayHand || isScoreOverlayOpen,
                soundEffect: 'none',
                leftIcon: ({ color, size }) => <PlayHandIcon color={color} size={size} />,
                onPress: handlePlayHand,
              },
            ]}
          />

          <RelicHandTray
            hand={view.hand}
            hideHandColors={view.hideHandColors}
            disabledColor={view.disabledColor}
            draggingIndex={isDraggingMoved && draggedTile ? draggedTile.index : null}
            accentColor={accentColor}
            theme={theme}
            isDark={isDark}
            onSelectTile={handleSelectTile}
            onDragStart={handleDragStart}
            onDragMove={handleDragMove}
            onDragEnd={handleDragEnd}
          />
        </View>
      }
      overlay={
        <>
          {isDraggingMoved && draggedTile ? (() => {
            const ghostSize = RELIC_GHOST_VIEWBOX_SIZE * (boardWidth / RELIC_BOARD_VIEW_WIDTH);
            const ghostHalfSize = ghostSize / 2;
            return (
              <AnimatedDragGhost
                controller={dragGhost}
                offsetX={ghostHalfSize}
                offsetY={ghostHalfSize}
                style={[styles.floatingGhost, { width: ghostSize, height: ghostSize }]}
              >
                <Svg
                  width={ghostSize}
                  height={ghostSize}
                  viewBox={`${-RELIC_GHOST_VIEWBOX_SIZE / 2} ${-RELIC_GHOST_VIEWBOX_SIZE / 2} ${RELIC_GHOST_VIEWBOX_SIZE} ${RELIC_GHOST_VIEWBOX_SIZE}`}
                >
                  <Path
                    d={buildRoundedHexPath(0, 0, RELIC_GHOST_HEX_RADIUS)}
                    fill={ghostFill}
                    stroke={resolvePieceBorderColor(ghostFill, isDark)}
                    strokeWidth={1.8}
                    strokeLinejoin="round"
                  />
                  <SvgText
                    x={0}
                    y={4.5}
                    fontSize={12}
                    fontWeight="800"
                    fill={theme.primaryFg}
                    textAnchor="middle"
                  >
                    {view.hideHandColors ? '?' : String(draggedTile.value)}
                  </SvgText>
                </Svg>
              </AnimatedDragGhost>
            );
          })() : null}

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
              t={t}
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
              t={t}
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
              t={t}
              onDismiss={() => {
                sfx.playSfx(UI_SOUND_EFFECTS.GAME_START);
                setDismissedBossTag(view.stageTag);
              }}
            />
          ) : null}

          {showPatterns ? (
            <RelicPatternsSheet
              patterns={view.patterns}
              accentColor={accentColor}
              theme={theme}
              t={t}
              onClose={() => {
                sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                setShowPatterns(false);
              }}
            />
          ) : null}

          {showRoadmap ? (
            <RelicRoadmapSheet
              ante={view.ante}
              stages={view.anteStages}
              accentColor={accentColor}
              theme={theme}
              isDark={isDark}
              t={t}
              onClose={() => {
                sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                setShowRoadmap(false);
              }}
            />
          ) : null}

          {inspectedRelic ? (
            <RelicDetailModal
              relic={inspectedRelic}
              theme={theme}
              isDark={isDark}
              t={t}
              onClose={() => {
                sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                setInspectedRelic(null);
              }}
            />
          ) : null}
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  patternFeedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s2,
    paddingHorizontal: SPACING.s2,
  },
  patternReadoutGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s2,
    flexShrink: 1,
  },
  patternTitle: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '800',
    letterSpacing: LETTER_SPACING.overline,
    textTransform: 'uppercase',
    flexShrink: 1,
  },
  patternLevel: {
    fontWeight: '600',
    textTransform: 'none',
  },
  patternHint: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '500',
  },
  dotSep: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  formulaText: {
    fontSize: TYPOGRAPHY.body.fontSize,
    lineHeight: TYPOGRAPHY.body.lineHeight,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  infoBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  boardBox: {
    width: '100%',
    maxWidth: 320,
    aspectRatio: RELIC_BOARD_VIEW_WIDTH / RELIC_BOARD_VIEW_HEIGHT,
    maxHeight: 268,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trayWrap: {
    width: '100%',
    alignItems: 'center',
    gap: SPACING.s3,
  },
  floatingGhost: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 80,
  },
});
