import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import {
  AppState,
  Modal,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  STANDARD_SOUND_EFFECTS,
  type ITextCatalog,
  type SupportedLocale,
} from '../../application/ports';
import type { FriendSummaryDTO } from '../../application/dtos';
import type {
  OnlineBoard,
  OnlineLevelOption,
  OnlineMove,
  OnlineView,
} from '../../application/dtos/online/match';
import type { IOnlineMatchController } from '../../application/ports/online/match';
import { useSoundEffects } from '../audio';
import {
  STANDARD_DRAG_GHOST_HALF_SIZE,
  STANDARD_DRAG_GHOST_SIZE,
  useBoardTouchPreview,
} from '../game/dragInteraction';
import { EndlessFeedbackBanner } from '../game/EndlessFeedbackBanner';
import { resolvePieceColor } from '../game/HexTileSvg';
import {
  HexStackBoardSvg,
  SORT_BOARD_HEX_SIZE,
  SORT_BOARD_VIEW_SIZE,
} from '../game/HexStackBoardSvg';
import { MiniStackSvg, SortStackTray } from '../game/SortStackTray';
import { useHexDragAndDrop, type BoardGridLayout } from '../game/useHexDragAndDrop';
import { computeHomeLayoutMetrics } from '../homeLayout';
import { AnimatedDragGhost } from '../motion';
import {
  BORDER_WIDTH,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  resolveAccentColor,
  type Theme,
} from '../theme';
import { AppButton, MenuBackground, Skeleton, UserAvatar } from '../ui';
import { OnlineLevelMiniMap } from './OnlineLevelMiniMap';
import { OnlineMatchOutcomeView } from './OnlineMatchOutcomeView';
import { OnlineOpponentBoardCard } from './OnlineOpponentBoardCard';

export interface OnlineSortPanelProps {
  readonly create?: () => IOnlineMatchController;
  readonly friends?: readonly FriendSummaryDTO[];
  readonly loadFriends?: () => Promise<readonly FriendSummaryDTO[]>;
  readonly isAuthenticated?: boolean;
  readonly onOpenAuth?: () => void;
  readonly locale: SupportedLocale | string;
  readonly textCatalog: ITextCatalog;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly accentColor?: string;
  readonly triggerLabel?: string;
  readonly triggerTestID?: string;
  readonly triggerSize?: 's' | 'm' | 'l';
}

const ONLINE_BOARD_LAYOUT: BoardGridLayout = {
  viewWidth: SORT_BOARD_VIEW_SIZE,
  viewHeight: SORT_BOARD_VIEW_SIZE,
  hexSize: SORT_BOARD_HEX_SIZE,
  offsetX: SORT_BOARD_VIEW_SIZE / 2,
  offsetY: SORT_BOARD_VIEW_SIZE / 2 + 16,
  edgeMarginPx: 24,
};

const SINGLE_STACK_CELLS = [{ q: 0, r: 0 }] as const;

function formatTimer(seconds: number): string {
  return [Math.floor(seconds / 60), seconds % 60]
    .map(n => String(n).padStart(2, '0'))
    .join(':');
}

function resolveOutcomeReason(
  view: OnlineView,
  t: (key: string) => string,
): string {
  if (view.abandoned) return t('online.reason_you_abandoned');
  if (view.opponentAbandoned) return t('online.reason_rival_abandoned');
  if (view.finished) return t('online.reason_you_no_moves');
  if (view.opponentFinished) return t('online.reason_rival_no_moves');
  return t('online.reason_time');
}

export function OnlineSortPanel(props: OnlineSortPanelProps) {
  const {
    create,
    isAuthenticated = true,
    onOpenAuth,
    locale,
    textCatalog,
    theme,
    isDark,
    accentColor,
    triggerLabel,
    triggerTestID = 'online-sort-open-button',
    triggerSize = 'm',
  } = props;
  const sfx = useSoundEffects();
  const [modalOpen, setModalOpen] = useState(false);
  const [controller, setController] = useState<IOnlineMatchController>();

  const t = useCallback(
    (key: string) => textCatalog.resolve(key, locale),
    [textCatalog, locale],
  );

  const openModal = useCallback(() => {
    sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
    if (isAuthenticated && create) {
      setController(create());
    }
    setModalOpen(true);
  }, [create, isAuthenticated, sfx]);

  const closeModal = useCallback(() => {
    controller?.close();
    setController(undefined);
    setModalOpen(false);
  }, [controller]);

  const resolvedAccent = resolveAccentColor(accentColor ?? 'cyan', theme);

  return (
    <>
      <AppButton
        testID={triggerTestID}
        theme={theme}
        isDark={isDark}
        variant="primary"
        size={triggerSize}
        onPress={openModal}
        label={triggerLabel ?? t('online.title')}
      />
      {modalOpen && (
        <Modal visible animationType="slide" onRequestClose={closeModal}>
          {controller ? (
            <MatchRoom
              {...props}
              accentColor={resolvedAccent}
              controller={controller}
              close={closeModal}
            />
          ) : (
            <GuestOnlinePrompt
              theme={theme}
              isDark={isDark}
              t={t}
              onClose={closeModal}
              onSignIn={() => {
                closeModal();
                onOpenAuth?.();
              }}
            />
          )}
        </Modal>
      )}
    </>
  );
}

function GuestOnlinePrompt({
  theme,
  isDark,
  t,
  onClose,
  onSignIn,
}: {
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly t: (key: string) => string;
  readonly onClose: () => void;
  readonly onSignIn: () => void;
}) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <MenuBackground theme={theme} isDark={isDark} />
      <View style={styles.guestWrap}>
        <View style={styles.card}>
          <Text style={styles.heading}>{t('online.title')}</Text>
          <Text style={styles.mutedBody}>{t('online.sign_in_prompt')}</Text>
          <AppButton
            testID="online-guest-signin-button"
            theme={theme}
            isDark={isDark}
            variant="primary"
            label={t('common.sign_in')}
            onPress={onSignIn}
          />
          <AppButton
            theme={theme}
            isDark={isDark}
            variant="ghost"
            label={t('online.close')}
            onPress={onClose}
          />
        </View>
      </View>
    </View>
  );
}

function MatchRoom({
  controller,
  close,
  friends: staticFriends,
  loadFriends,
  theme,
  isDark,
  locale,
  textCatalog,
  accentColor,
}: OnlineSortPanelProps & {
  readonly controller: IOnlineMatchController;
  readonly close: () => void;
  readonly accentColor: string;
}) {
  const [, redraw] = useReducer(n => n + 1, 0);
  const [selectedLevelId, setSelectedLevelId] = useState<string>();
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [loadedFriends, setLoadedFriends] = useState<readonly FriendSummaryDTO[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(Boolean(loadFriends));
  const [hasLoadedLobby, setHasLoadedLobby] = useState(false);
  const sfx = useSoundEffects();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const safeLayout = computeHomeLayoutMetrics(
    viewportWidth,
    viewportHeight,
    Platform.OS,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0,
  );

  const run = useCallback((action: Promise<void>) => {
    redraw();
    void action.then(() => {
      setHasLoadedLobby(true);
      redraw();
    });
  }, []);

  useEffect(() => {
    if (!loadFriends) return;
    let cancelled = false;
    void loadFriends()
      .then(list => {
        if (!cancelled) {
          setLoadedFriends(list);
          setLoadingFriends(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingFriends(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadFriends]);

  const view = controller.view();
  const isActiveMatch = Boolean(view.matchId && !view.result);
  const isInteractivePlay = Boolean(
    view.matchId && !view.result && !view.waiting && !view.countingDown && view.board && !view.finished,
  );

  useEffect(() => {
    const unsubscribe = controller.subscribe?.(redraw);
    const refresh = () => run(controller.refresh());
    refresh();
    const pollMs = isActiveMatch ? 1000 : 2000;
    const poll = setInterval(refresh, pollMs);
    const tick = setInterval(redraw, 500);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      unsubscribe?.();
      subscription.remove();
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [controller, isActiveMatch, run]);

  useEffect(() => {
    return () => {
      controller.close();
    };
  }, [controller]);

  const t = useCallback(
    (key: string, parameters?: Readonly<Record<string, string | number>>) =>
      parameters
        ? textCatalog.resolve({ key, parameters }, locale)
        : textCatalog.resolve(key, locale),
    [textCatalog, locale],
  );

  const selectedLevel: OnlineLevelOption | undefined =
    view.levels.find(item => item.id === selectedLevelId) ?? view.levels[0];
  const effectiveFriends = staticFriends ?? loadedFriends;
  const acceptedFriends = useMemo(
    () => effectiveFriends.filter(f => f.status === 'accepted'),
    [effectiveFriends],
  );
  const controls = { theme, isDark };
  const isUrgentTimer = !view.result && !view.countingDown && (view.seconds ?? 180) <= 20;

  if (isInteractivePlay && view.board) {
    const reservedHeight =
      safeLayout.topSafeInset +
      safeLayout.bottomSafeInset +
      (view.opponentBoard ? 360 : 284);
    const boardSize = Math.max(
      200,
      Math.min(viewportWidth - 32, viewportHeight - reservedHeight, 340),
    );
    return (
      <ActivePlayViewport
        view={view}
        board={view.board}
        boardSize={boardSize}
        topSafeInset={safeLayout.topSafeInset}
        bottomSafeInset={safeLayout.bottomSafeInset}
        isUrgentTimer={isUrgentTimer}
        confirmAbandon={confirmAbandon}
        setConfirmAbandon={setConfirmAbandon}
        onAbandon={() => run(controller.abandon())}
        onClose={() => {
          sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
          close();
        }}
        onPlay={move => run(controller.play(move))}
        t={t}
        accentColor={accentColor}
        theme={theme}
        isDark={isDark}
      />
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <MenuBackground theme={theme} isDark={isDark} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: Math.max(40, safeLayout.topSafeInset + SPACING.s3),
            paddingBottom: safeLayout.bottomSafeInset + SPACING.s6,
          },
        ]}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={styles.headerRow}>
          <View style={styles.headerTitles}>
            <Text style={styles.heading}>Hexa Sort · 3 min</Text>
            <Text style={styles.subtitleText}>{t('online.subtitle')}</Text>
          </View>
          <AppButton
            {...controls}
            testID="online-close-button"
            variant="ghost"
            size="s"
            label={t('online.close')}
            onPress={() => {
              sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
              close();
            }}
          />
        </View>

        {view.problem && (
          <View style={[styles.alertBanner, { borderColor: theme.danger }]}>
            <Text accessibilityRole="alert" style={{ color: theme.danger, fontWeight: '600' }}>
              {t('online.' + view.problem)}
            </Text>
          </View>
        )}

        {!view.matchId && !view.problem && (
          <LobbyContent
            view={view}
            isLoadingLobby={!hasLoadedLobby && view.levels.length === 0}
            selectedLevel={selectedLevel}
            onSelectLevel={id => {
              sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
              setSelectedLevelId(id);
            }}
            friends={acceptedFriends}
            loadingFriends={loadingFriends}
            onOpenMatch={id => run(controller.open(id))}
            onInvite={(friendshipId, levelId) => {
              sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
              run(controller.invite(friendshipId, levelId));
            }}
            t={t}
            locale={locale}
            accentColor={accentColor}
            theme={theme}
            isDark={isDark}
          />
        )}

        {view.matchId && view.result && (
          <OnlineMatchOutcomeView
            result={view.result}
            title={t('online.' + view.result)}
            subtitle={t(`online.${view.result}_subtitle`)}
            reason={resolveOutcomeReason(view, t)}
            youLabel={t('online.you')}
            opponentLabel={t('online.opponent')}
            score={view.score ?? 0}
            opponentScore={view.opponentScore ?? 0}
            backLabel={t('online.close')}
            accentColor={accentColor}
            theme={theme}
            isDark={isDark}
            onBack={close}
          />
        )}

        {view.matchId && !view.result && (
          <>
            <HudScoreBar
              youLabel={t('online.you')}
              opponentLabel={t('online.opponent')}
              score={view.score ?? 0}
              opponentScore={view.opponentScore ?? 0}
              timerText={formatTimer(view.seconds ?? 0)}
              isUrgentTimer={isUrgentTimer}
              accentColor={accentColor}
              theme={theme}
            />

            {view.waiting && (
              <View style={styles.card}>
                <Text style={styles.waitingTitle}>
                  {view.ready ? t('online.waiting') : t('online.subtitle')}
                </Text>
                {!view.ready && (
                  <AppButton
                    {...controls}
                    testID="online-ready-button"
                    disabled={view.busy}
                    label={t('online.ready')}
                    onPress={() => run(controller.ready())}
                  />
                )}
              </View>
            )}

            {view.countingDown && (
              <View style={styles.countdownCard}>
                <Text style={styles.mutedBody}>{t('online.countdown')}</Text>
                <Text style={[styles.countdownNumber, { color: accentColor }]}>
                  {view.seconds ?? 3}
                </Text>
              </View>
            )}

            {!view.waiting && !view.countingDown && !view.finished && !view.board && (
              <View testID="online-match-loading-skeleton" style={styles.card}>
                <Skeleton width="100%" height={240} radius={RADIUS.lg} theme={theme} isDark={isDark} />
                <Skeleton width="65%" height={18} radius={RADIUS.sm} theme={theme} isDark={isDark} />
              </View>
            )}

            {view.finished && (
              <View style={styles.card}>
                <Text style={styles.mutedBody}>{t('online.finished')}</Text>
              </View>
            )}

            <View style={styles.footerControls}>
              <Text style={styles.warningText}>{t('online.warning')}</Text>
              <View style={styles.abandonRow}>
                <AppButton
                  {...controls}
                  testID="online-abandon-button"
                  variant="dangerOutline"
                  size="s"
                  disabled={view.busy}
                  label={confirmAbandon ? t('online.confirm') : t('online.abandon')}
                  onPress={() =>
                    confirmAbandon ? run(controller.abandon()) : setConfirmAbandon(true)
                  }
                />
                {confirmAbandon && (
                  <AppButton
                    {...controls}
                    variant="ghost"
                    size="s"
                    label={t('online.cancel')}
                    onPress={() => setConfirmAbandon(false)}
                  />
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function HudScoreBar({
  youLabel,
  opponentLabel,
  score,
  opponentScore,
  timerText,
  isUrgentTimer,
  accentColor,
  theme,
  compact = false,
}: {
  readonly youLabel: string;
  readonly opponentLabel: string;
  readonly score: number;
  readonly opponentScore: number;
  readonly timerText: string;
  readonly isUrgentTimer: boolean;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly compact?: boolean;
}) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={[styles.hudBar, compact && styles.hudBarCompact]}>
      <View style={styles.scoreColumn}>
        <Text style={styles.hudLabel}>{youLabel}</Text>
        <Text style={[styles.hudScore, compact && styles.hudScoreCompact, { color: accentColor }]}>
          {score}
        </Text>
      </View>

      <View
        style={[
          styles.timerBadge,
          {
            backgroundColor: isUrgentTimer
              ? 'rgba(239, 68, 68, 0.16)'
              : theme.surfaceSubdued,
            borderColor: isUrgentTimer ? theme.danger : theme.borderDefault,
          },
        ]}
      >
        <Text
          testID="online-match-timer"
          style={[
            styles.timerText,
            { color: isUrgentTimer ? theme.danger : theme.textPrimary },
          ]}
        >
          {timerText}
        </Text>
      </View>

      <View style={[styles.scoreColumn, styles.scoreColumnRight]}>
        <Text style={styles.hudLabel}>{opponentLabel}</Text>
        <Text style={[styles.hudScore, compact && styles.hudScoreCompact]}>
          {opponentScore}
        </Text>
      </View>
    </View>
  );
}

function ActivePlayViewport({
  view,
  board,
  boardSize,
  topSafeInset,
  bottomSafeInset,
  isUrgentTimer,
  confirmAbandon,
  setConfirmAbandon,
  onAbandon,
  onClose,
  onPlay,
  t,
  accentColor,
  theme,
  isDark,
}: {
  readonly view: OnlineView;
  readonly board: OnlineBoard;
  readonly boardSize: number;
  readonly topSafeInset: number;
  readonly bottomSafeInset: number;
  readonly isUrgentTimer: boolean;
  readonly confirmAbandon: boolean;
  readonly setConfirmAbandon: (value: boolean) => void;
  readonly onAbandon: () => void;
  readonly onClose: () => void;
  readonly onPlay: (move: OnlineMove) => void;
  readonly t: (key: string) => string;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
}) {
  const sfx = useSoundEffects();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [isDragging, setIsDragging] = useState(false);
  const controls = { theme, isDark };

  const cellEmptyMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const cell of board.cells) {
      map.set(cell.key, cell.tiles.length === 0);
    }
    return map;
  }, [board.cells]);

  const {
    setBoardNode,
    dragGhost,
    measureBoard,
    previewController,
    resolveCoord,
    previewAtCoord,
    startDrag,
    moveDrag,
    endDrag,
    clearPreview,
  } = useHexDragAndDrop<null>({
    layout: ONLINE_BOARD_LAYOUT,
    getPieceCells: () => SINGLE_STACK_CELLS,
    showOverhang: false,
    isCellOnBoard: (q, r) => cellEmptyMap.has(`${q},${r}`),
    isCellAvailable: (q, r) => cellEmptyMap.get(`${q},${r}`) === true,
  });

  const handleCellPress = useCallback(
    (q: number, r: number) => {
      clearPreview();
      if (view.canPlay) onPlay({ q, r });
    },
    [clearPreview, onPlay, view.canPlay],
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
    enabled: view.canPlay && !board.isAnimating,
    onMeasureBoard: measureBoard,
    resolveCoord: resolveDirectCoord,
    onPreview: handleDirectPreview,
    onClearPreview: clearPreview,
    onCommit: handleCellPress,
  });

  const hasTurnPoints =
    board.lastPointsEarned !== null &&
    board.lastPointsEarned !== undefined &&
    board.lastPointsEarned > 0;
  const comboMultiplier = hasTurnPoints
    ? Math.max(1, board.lastCascadeDepth ?? 0, board.lastStacksCleared ?? 0)
    : 0;

  return (
    <View
      testID="online-active-play-viewport"
      style={[
        styles.root,
        { backgroundColor: theme.bg },
      ]}
    >
      <MenuBackground theme={theme} isDark={isDark} />
      <View
        style={[
          styles.activePlayContainer,
          {
            paddingTop: Math.max(14, topSafeInset + SPACING.s2),
            paddingBottom: Math.max(SPACING.s3, bottomSafeInset + SPACING.s2),
          },
        ]}
      >
        <View style={styles.compactTopBar}>
          <Text style={styles.compactTitle} numberOfLines={1}>
            Hexa Sort · 3 min
          </Text>
          <View style={styles.compactActions}>
            <AppButton
              {...controls}
              testID="online-abandon-button"
              variant="dangerOutline"
              size="s"
              disabled={view.busy}
              label={confirmAbandon ? t('online.confirm') : t('online.abandon')}
              onPress={() => (confirmAbandon ? onAbandon() : setConfirmAbandon(true))}
            />
            {confirmAbandon ? (
              <AppButton
                {...controls}
                variant="ghost"
                size="s"
                label={t('online.cancel')}
                onPress={() => setConfirmAbandon(false)}
              />
            ) : (
              <AppButton
                {...controls}
                testID="online-close-button"
                variant="ghost"
                size="s"
                label={t('online.close')}
                onPress={onClose}
              />
            )}
          </View>
        </View>

        <HudScoreBar
          youLabel={t('online.you')}
          opponentLabel={t('online.opponent')}
          score={view.score ?? 0}
          opponentScore={view.opponentScore ?? 0}
          timerText={formatTimer(view.seconds ?? 0)}
          isUrgentTimer={isUrgentTimer}
          accentColor={accentColor}
          theme={theme}
          compact
        />

        {view.opponentBoard && (
          <OnlineOpponentBoardCard
            cells={view.opponentBoard}
            opponentLabel={t('online.opponent_board')}
            opponentScore={view.opponentScore ?? 0}
            liveBadgeLabel={t('online.live_badge')}
            expandLabel={t('online.expand')}
            collapseLabel={t('online.collapse')}
            finishedLabel={view.opponentFinished ? t('online.rivalFinished') : undefined}
            accentColor={accentColor}
            theme={theme}
            isDark={isDark}
          />
        )}

        <View style={playingStyles.boardStage}>
          <View pointerEvents="none" style={playingStyles.feedbackOverlay}>
            <EndlessFeedbackBanner
              triggerKey={board.moveCount}
              comboMultiplier={comboMultiplier}
              pointsEarned={board.lastPointsEarned ?? 0}
              accentColor={accentColor}
              theme={theme}
              comboTestID="online-sort-combo-banner"
              labels={{
                singleLabel:
                  (board.lastStacksCleared ?? 0) > 0
                    ? t('sort.stack_cleared')
                    : t('sort.cascade_single'),
                comboLabel: t('game.combo_label'),
                superComboLabel: t('game.super_combo_label'),
                megaComboLabel: t('game.mega_combo_label'),
                newBestLabel: t('common.new_best'),
              }}
            />
          </View>

          <View
            ref={setBoardNode}
            onLayout={measureBoard}
            collapsable={false}
            style={[playingStyles.boardBox, { width: boardSize, height: boardSize }]}
            {...boardTouchResponder.panHandlers}
          >
            <HexStackBoardSvg
              cells={board.cells}
              activePlacement={board.activePlacement}
              activeTransfer={board.activeTransfer}
              activeClear={board.activeClear}
              levelNumber={view.levelNumber}
              isDark={isDark}
              theme={theme}
              moveCount={board.moveCount}
              previewController={previewController}
              onCellPress={handleCellPress}
            />
          </View>
        </View>

        <View style={playingStyles.trayAnchor}>
          <SortStackTray
            nextStack={board.nextStack}
            isDark={isDark}
            theme={theme}
            accentColor={accentColor}
            nextStackLabel={t('sort.next_stack')}
            undoLabel={t('sort.undo')}
            subtitleHint={t('sort.subtitle_hint')}
            canUndo={view.canPlay && board.canUndo}
            isAnimating={!view.canPlay || Boolean(board.isAnimating)}
            isDragging={isDragging}
            onUndo={() => onPlay('undo')}
            onDragStart={(x, y) => {
              setIsDragging(true);
              sfx?.playSfx(STANDARD_SOUND_EFFECTS.PIECE_SELECT);
              startDrag(null, x, y, { previewImmediately: true });
            }}
            onDragMove={(x, y) => moveDrag(null, x, y)}
            onDragEnd={(x, y) => {
              setIsDragging(false);
              const coord = endDrag(null, x, y);
              if (view.canPlay && coord) onPlay({ q: coord.q, r: coord.r });
            }}
            onDragCancel={() => {
              clearPreview();
              setIsDragging(false);
            }}
          />
        </View>
      </View>

      {isDragging ? (
        <AnimatedDragGhost
          controller={dragGhost}
          offsetX={STANDARD_DRAG_GHOST_HALF_SIZE}
          offsetY={STANDARD_DRAG_GHOST_HALF_SIZE}
          style={playingStyles.dragGhost}
        >
          <MiniStackSvg
            stack={board.nextStack}
            isDark={isDark}
            theme={theme}
            size={STANDARD_DRAG_GHOST_SIZE}
          />
        </AnimatedDragGhost>
      ) : null}
    </View>
  );
}

function LobbyContent({
  view,
  isLoadingLobby,
  selectedLevel,
  onSelectLevel,
  friends,
  loadingFriends,
  onOpenMatch,
  onInvite,
  t,
  locale,
  accentColor,
  theme,
  isDark,
}: {
  readonly view: OnlineView;
  readonly isLoadingLobby: boolean;
  readonly selectedLevel?: OnlineLevelOption;
  readonly onSelectLevel: (id: string) => void;
  readonly friends: readonly FriendSummaryDTO[];
  readonly loadingFriends: boolean;
  readonly onOpenMatch: (id: string) => void;
  readonly onInvite: (friendshipId: string, levelId: string) => void;
  readonly t: (key: string, parameters?: Readonly<Record<string, string | number>>) => string;
  readonly locale: SupportedLocale | string;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
}) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const controls = { theme, isDark };
  const selectedName =
    selectedLevel?.name?.[locale === 'en' ? 'en' : 'es'] ??
    (selectedLevel ? t('common.level_n', { n: selectedLevel.order }) : '');

  return (
    <>
      {(view.matches.length > 0 || (view.lastId && !view.matches.some(m => m.id === view.lastId))) && (
        <View style={styles.card}>
          <Text style={styles.sectionOverline}>{t('online.active_matches')}</Text>
          {view.matches.map(match => (
            <AppButton
              {...controls}
              key={match.id}
              variant={match.invitation ? 'primary' : 'secondary'}
              disabled={view.busy}
              label={[
                match.invitation ? t('online.invite') : t('online.open'),
                t('common.level_n', { n: match.order }),
                match.id.slice(0, 6),
              ].join(' · ')}
              onPress={() => onOpenMatch(match.id)}
            />
          ))}
          {view.lastId && !view.matches.some(m => m.id === view.lastId) && (
            <AppButton
              {...controls}
              variant="outline"
              label={t('online.last')}
              onPress={() => onOpenMatch(view.lastId!)}
            />
          )}
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionOverline}>{t('online.board')}</Text>

        {isLoadingLobby ? (
          <View testID="online-lobby-levels-skeleton" style={styles.skeletonBlock}>
            <View style={styles.previewCard}>
              <Skeleton width={112} height={112} radius={RADIUS.lg} theme={theme} isDark={isDark} />
              <View style={styles.previewMeta}>
                <Skeleton width="72%" height={18} radius={RADIUS.sm} theme={theme} isDark={isDark} />
                <Skeleton width="54%" height={12} radius={RADIUS.sm} theme={theme} isDark={isDark} />
                <View style={styles.colorDotsRow}>
                  {[0, 1, 2, 3].map(idx => (
                    <Skeleton
                      key={idx}
                      width={14}
                      height={14}
                      radius={RADIUS.full}
                      theme={theme}
                      isDark={isDark}
                    />
                  ))}
                </View>
              </View>
            </View>
            <View style={styles.levelGrid}>
              {[0, 1, 2, 3].map(idx => (
                <Skeleton
                  key={idx}
                  width={68}
                  height={74}
                  radius={RADIUS.lg}
                  theme={theme}
                  isDark={isDark}
                />
              ))}
            </View>
          </View>
        ) : (
          <>
            {selectedLevel && (
              <View testID="online-level-preview-card" style={styles.previewCard}>
                <OnlineLevelMiniMap
                  boardCells={selectedLevel.boardCells}
                  colors={selectedLevel.colors}
                  size={112}
                  accentColor={accentColor}
                  theme={theme}
                  isDark={isDark}
                  selected
                />
                <View style={styles.previewMeta}>
                  <Text style={styles.previewTitle} numberOfLines={1}>
                    {selectedName}
                  </Text>
                  <Text style={styles.previewSub}>
                    {t('online.level_cells', {
                      n: selectedLevel.boardCells?.length ?? 19,
                    })}
                    {selectedLevel.colors?.length
                      ? ` · ${t('online.level_colors', { n: selectedLevel.colors.length })}`
                      : ''}
                  </Text>
                  {selectedLevel.colors && selectedLevel.colors.length > 0 && (
                    <View style={styles.colorDotsRow}>
                      {selectedLevel.colors.map(color => (
                        <View
                          key={color}
                          style={[
                            styles.colorDot,
                            { backgroundColor: resolvePieceColor(color, theme) },
                          ]}
                        />
                      ))}
                    </View>
                  )}
                </View>
              </View>
            )}

            <View style={styles.levelGrid}>
              {view.levels.map(item => {
                const isSelected = selectedLevel?.id === item.id;
                return (
                  <Pressable
                    key={item.id}
                    testID={`online-level-option-${item.order}`}
                    onPress={() => onSelectLevel(item.id)}
                    style={[
                      styles.levelChip,
                      {
                        borderColor: isSelected ? accentColor : theme.borderDefault,
                        backgroundColor: isSelected
                          ? isDark
                            ? 'rgba(56, 189, 248, 0.14)'
                            : 'rgba(14, 165, 233, 0.09)'
                          : theme.surfaceSubdued,
                      },
                    ]}
                  >
                    <OnlineLevelMiniMap
                      boardCells={item.boardCells}
                      colors={item.colors}
                      size={44}
                      accentColor={accentColor}
                      theme={theme}
                      isDark={isDark}
                      selected={isSelected}
                    />
                    <Text
                      style={[
                        styles.levelChipLabel,
                        { color: isSelected ? accentColor : theme.textPrimary },
                      ]}
                    >
                      {item.order}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionOverline}>{t('online.choose_friend')}</Text>
        {loadingFriends ? (
          <View testID="online-lobby-friends-skeleton" style={styles.skeletonBlock}>
            {(['52%', '64%', '46%'] as const).map((nameWidth, idx) => (
              <View key={idx} style={styles.friendRow}>
                <Skeleton width={36} height={36} radius={RADIUS.full} theme={theme} isDark={isDark} />
                <View style={styles.skeletonNameWrap}>
                  <Skeleton width={nameWidth} height={14} radius={RADIUS.sm} theme={theme} isDark={isDark} />
                </View>
                <Skeleton width={88} height={32} radius={RADIUS.full} theme={theme} isDark={isDark} />
              </View>
            ))}
          </View>
        ) : friends.length === 0 ? (
          <Text style={styles.mutedBody}>{t('online.friends')}</Text>
        ) : (
          friends.map(friend => (
            <View key={friend.friendshipId} style={styles.friendRow}>
              <UserAvatar
                displayName={friend.username}
                isAuthenticated
                size={36}
                theme={theme}
                isDark={isDark}
              />
              <Text style={styles.friendName} numberOfLines={1}>
                {friend.username}
              </Text>
              <AppButton
                {...controls}
                size="s"
                disabled={!selectedLevel || view.busy}
                label={t('online.challenge', { name: friend.username })}
                onPress={() => selectedLevel && onInvite(friend.friendshipId, selectedLevel.id)}
              />
            </View>
          ))
        )}
      </View>
    </>
  );
}

const playingStyles = StyleSheet.create({
  boardStage: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  feedbackOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    alignItems: 'center',
  },
  boardBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  trayAnchor: {
    width: '100%',
    flexShrink: 0,
  },
  dragGhost: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: STANDARD_DRAG_GHOST_SIZE,
    height: STANDARD_DRAG_GHOST_SIZE,
    zIndex: 50,
  },
});

function createStyles(theme: Theme) {
  return StyleSheet.create({
    root: {
      flex: 1,
    },
    scroll: {
      flex: 1,
    },
    container: {
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      paddingHorizontal: SPACING.s4,
      gap: SPACING.s4,
    },
    activePlayContainer: {
      flex: 1,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      paddingHorizontal: SPACING.s4,
      gap: SPACING.s2,
    },
    compactTopBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s2,
    },
    compactTitle: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      fontWeight: '800',
      color: theme.textPrimary,
      flexShrink: 1,
    },
    compactActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    guestWrap: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: SPACING.s5,
      maxWidth: 440,
      width: '100%',
      alignSelf: 'center',
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: SPACING.s3,
    },
    headerTitles: {
      flex: 1,
      minWidth: 0,
    },
    heading: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      fontWeight: '800',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    subtitleText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    alertBanner: {
      padding: SPACING.s3,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      backgroundColor: theme.surface,
    },
    card: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s4,
      gap: SPACING.s3,
      ...theme.shadowLow,
    },
    skeletonBlock: {
      gap: SPACING.s3,
    },
    skeletonNameWrap: {
      flex: 1,
    },
    sectionOverline: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      fontWeight: '700',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.overline,
    },
    mutedBody: {
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      color: theme.textSecondary,
    },
    previewCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s4,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s3,
    },
    previewMeta: {
      flex: 1,
      minWidth: 0,
      gap: SPACING.s1 + 2,
    },
    previewTitle: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      fontWeight: '800',
      color: theme.textPrimary,
    },
    previewSub: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    colorDotsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: SPACING.s1 + 2,
      marginTop: SPACING.s1,
    },
    colorDot: {
      width: 14,
      height: 14,
      borderRadius: RADIUS.full,
    },
    levelGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: SPACING.s2,
    },
    levelChip: {
      width: 68,
      paddingVertical: SPACING.s2,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    },
    levelChipLabel: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    friendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
      paddingVertical: SPACING.s1,
    },
    friendName: {
      flex: 1,
      minWidth: 0,
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    hudBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s3,
      ...theme.shadowLow,
    },
    hudBarCompact: {
      paddingVertical: SPACING.s2,
      borderRadius: RADIUS.lg,
    },
    scoreColumn: {
      flex: 1,
      gap: 2,
    },
    scoreColumnRight: {
      alignItems: 'flex-end',
    },
    hudLabel: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      fontWeight: '700',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.overline,
    },
    hudScore: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      fontWeight: '800',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    hudScoreCompact: {
      fontSize: TYPOGRAPHY.title2.fontSize,
    },
    timerBadge: {
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s1 + 2,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
    },
    timerText: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    waitingTitle: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      fontWeight: '700',
      color: theme.textPrimary,
      textAlign: 'center',
    },
    countdownCard: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s5,
      alignItems: 'center',
      gap: SPACING.s2,
      ...theme.shadowMedium,
    },
    countdownNumber: {
      fontSize: 56,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    footerControls: {
      gap: SPACING.s2,
      alignItems: 'center',
    },
    warningText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    abandonRow: {
      flexDirection: 'row',
      gap: SPACING.s2,
      justifyContent: 'center',
    },
  });
}
