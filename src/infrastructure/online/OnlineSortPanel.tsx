import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import {
  AppState,
  Modal,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  STANDARD_SOUND_EFFECTS,
  type ITextCatalog,
  type LocaleCode,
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
import { GameScreenLayout } from '../game/GameScreenLayout';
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
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  resolveAccentColor,
  type Theme,
} from '../theme';
import {
  AppButton,
  HEADER_ACTION_ICON_SIZE,
  HeaderIconButton,
  MenuScreenShell,
  Skeleton,
  UserAvatar,
} from '../ui';
import { CrownIcon } from '../ui-icons/OutcomeIcons';
import { BackArrowIcon } from '../ui-icons/SettingsIcons';
import { OnlineLevelMiniMap } from './OnlineLevelMiniMap';
import { OnlineAbandonModal, OnlinePauseModal } from './OnlineMatchDialogs';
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
  readonly triggerVariant?: 'button' | 'card';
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

function toLocaleCode(locale: SupportedLocale | string): LocaleCode {
  return locale === 'en' ? 'en' : 'es';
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
    triggerVariant = 'button',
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
      {triggerVariant === 'card' ? (
        <View
          testID="online-sort-invite-card"
          style={[
            playingStyles.inviteCard,
            { backgroundColor: theme.surface },
          ]}
        >
          <View style={playingStyles.inviteCardCopy}>
            <Text style={[playingStyles.inviteCardTitle, { color: theme.textPrimary }]}>
              {t('online.card_title')}
            </Text>
            <Text style={[playingStyles.inviteCardDesc, { color: theme.textSecondary }]}>
              {t('online.card_desc')}
            </Text>
          </View>
          <AppButton
            testID={triggerTestID}
            theme={theme}
            isDark={isDark}
            variant="primary"
            size="m"
            fullWidth
            onPress={openModal}
            label={triggerLabel ?? t('online.card_cta')}
          />
        </View>
      ) : (
        <AppButton
          testID={triggerTestID}
          theme={theme}
          isDark={isDark}
          variant="primary"
          size={triggerSize}
          onPress={openModal}
          label={triggerLabel ?? t('online.title')}
        />
      )}
      {modalOpen && (
        <Modal
          visible
          animationType="slide"
          statusBarTranslucent
          onRequestClose={closeModal}
        >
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

/**
 * Standard MenuScreenShell header matching LevelSelectionHeader geometry
 * (HeaderIconButton + BackArrowIcon + title + subtitle at the exact header slot).
 */
function OnlineMenuHeader({
  title,
  subtitle,
  backLabel,
  onBack,
  theme,
}: {
  readonly title: string;
  readonly subtitle?: string;
  readonly backLabel: string;
  readonly onBack: () => void;
  readonly theme: Theme;
}) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={styles.menuHeader}>
      <HeaderIconButton
        testID="online-close-button"
        accessibilityLabel={backLabel}
        onPress={onBack}
      >
        <BackArrowIcon color={theme.textPrimary} size={HEADER_ACTION_ICON_SIZE} />
      </HeaderIconButton>
      <View style={styles.menuHeaderTitles}>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.menuHeaderTitle}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={styles.menuHeaderSubtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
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
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const layout = computeHomeLayoutMetrics(
    viewportWidth,
    viewportHeight,
    Platform.OS,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0,
  );

  return (
    <MenuScreenShell
      theme={theme}
      isDark={isDark}
      horizontalPadding={layout.horizontalPadding}
      topSafeInset={layout.topSafeInset}
      scrollable={false}
      centerBody
      bodyPaddingBottom={layout.bottomSafeInset + SPACING.s4}
      transitionKey="online-guest-prompt"
      header={
        <OnlineMenuHeader
          title={t('online.title')}
          backLabel={t('online.close')}
          onBack={onClose}
          theme={theme}
        />
      }
    >
      <View style={styles.card}>
        <Text style={styles.waitingTitle}>{t('online.title')}</Text>
        <Text style={styles.mutedBody}>{t('online.sign_in_prompt')}</Text>
        <AppButton
          testID="online-guest-signin-button"
          theme={theme}
          isDark={isDark}
          variant="primary"
          fullWidth
          label={t('common.sign_in')}
          onPress={onSignIn}
        />
        <AppButton
          theme={theme}
          isDark={isDark}
          variant="ghost"
          fullWidth
          label={t('online.close')}
          onPress={onClose}
        />
      </View>
    </MenuScreenShell>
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

  const handleClose = useCallback(() => {
    sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
    close();
  }, [close, sfx]);

  // 4. Active Gameplay — directly reuses GameScreenLayout for 100% Design System parity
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
        isUrgentTimer={isUrgentTimer}
        confirmAbandon={confirmAbandon}
        setConfirmAbandon={setConfirmAbandon}
        onAbandon={() => run(controller.abandon())}
        onPlay={move => run(controller.play(move))}
        t={t}
        textCatalog={textCatalog}
        locale={toLocaleCode(locale)}
        accentColor={accentColor}
        theme={theme}
        isDark={isDark}
      />
    );
  }

  // 5. Outcome Screen (Victory / Defeat / Draw) — identical to VictoryScreen / DefeatScreen
  if (view.matchId && view.result) {
    return (
      <MenuScreenShell
        theme={theme}
        isDark={isDark}
        horizontalPadding={safeLayout.horizontalPadding}
        topSafeInset={safeLayout.topSafeInset}
        scrollable={false}
        centerBody
        bodyPaddingTop={SPACING.s1}
        bodyPaddingBottom={safeLayout.bottomSafeInset + SPACING.s3}
        transitionKey={`online-outcome-${view.result}`}
        header={null}
      >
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
          onBack={handleClose}
        />
      </MenuScreenShell>
    );
  }

  // 3. Waiting / Ready & Countdown — centered non-scrolling MenuScreenShell
  if (view.matchId && !view.result && (view.waiting || view.countingDown)) {
    const readyHaloBg = blendHex(theme.surface, accentColor, TINT_RATIO.soft);
    return (
      <MenuScreenShell
        theme={theme}
        isDark={isDark}
        horizontalPadding={safeLayout.horizontalPadding}
        topSafeInset={safeLayout.topSafeInset}
        scrollable={false}
        bodyPaddingTop={SPACING.s2}
        bodyPaddingBottom={safeLayout.bottomSafeInset + SPACING.s4}
        transitionKey={view.countingDown ? 'online-countdown' : 'online-waiting'}
        header={
          <OnlineMenuHeader
            title={t('online.title')}
            subtitle={t('online.subtitle')}
            backLabel={t('online.close')}
            onBack={handleClose}
            theme={theme}
          />
        }
        overlay={
          confirmAbandon ? (
            <OnlineAbandonModal
              title={t('online.abandon_title')}
              body={t('online.abandon_body')}
              keepPlayingLabel={t('online.keep_playing')}
              abandonLabel={t('online.abandon')}
              busy={view.busy}
              theme={theme}
              isDark={isDark}
              onCancel={() => setConfirmAbandon(false)}
              onConfirm={() => {
                setConfirmAbandon(false);
                run(controller.abandon());
              }}
            />
          ) : undefined
        }
      >
        <View style={styles.waitingBody}>
          <BorderlessOnlineMetrics
            youLabel={t('online.you')}
            timeLabel={t('online.time_label')}
            opponentLabel={t('online.opponent')}
            score={view.score ?? 0}
            opponentScore={view.opponentScore ?? 0}
            timerText={formatTimer(view.seconds ?? 0)}
            isUrgentTimer={isUrgentTimer}
            accentColor={accentColor}
            theme={theme}
          />

          <View style={styles.centeredStage}>
            {view.waiting ? (
              <View style={[styles.card, styles.centeredCard]}>
                <View style={styles.readyHeader}>
                  <Text style={styles.waitingTitle}>
                    {view.ready ? t('online.waiting') : t('online.ready_room_title')}
                  </Text>
                  <Text style={styles.mutedBody}>
                    {t('online.ready_room_subtitle')}
                  </Text>
                </View>

                <View style={styles.playersGrid}>
                  <View style={styles.playerSlot}>
                    <UserAvatar
                      displayName={t('online.you')}
                      isAuthenticated
                      size={44}
                      theme={theme}
                      isDark={isDark}
                    />
                    <Text style={styles.playerSlotName}>{t('online.you')}</Text>
                    <Text
                      style={[
                        styles.playerSlotStatus,
                        { color: view.ready ? accentColor : theme.textSecondary },
                      ]}
                    >
                      {view.ready ? `✓ ${t('online.status_ready')}` : t('online.status_pending')}
                    </Text>
                  </View>

                  <View style={styles.playerSlot}>
                    <UserAvatar
                      displayName={t('online.opponent')}
                      isAuthenticated
                      size={44}
                      theme={theme}
                      isDark={isDark}
                    />
                    <Text style={styles.playerSlotName}>{t('online.opponent')}</Text>
                    <Text
                      testID="online-opponent-ready-status"
                      style={[
                        styles.playerSlotStatus,
                        { color: view.opponentReady ? accentColor : theme.textSecondary },
                      ]}
                    >
                      {view.opponentReady
                        ? `✓ ${t('online.status_ready')}`
                        : t('online.status_waiting')}
                    </Text>
                  </View>
                </View>

                {!view.ready && (
                  <AppButton
                    {...controls}
                    testID="online-ready-button"
                    disabled={view.busy}
                    fullWidth
                    size="l"
                    label={t('online.ready')}
                    onPress={() => run(controller.ready())}
                  />
                )}
              </View>
            ) : (
              <View style={[styles.countdownCard, styles.centeredCard]}>
                <Text style={styles.sectionOverline}>{t('online.countdown_ready')}</Text>
                <View
                  style={[
                    styles.countdownHalo,
                    { backgroundColor: readyHaloBg, borderColor: accentColor },
                  ]}
                >
                  <Text style={[styles.countdownNumber, { color: accentColor }]}>
                    {view.seconds ?? 3}
                  </Text>
                </View>
                <Text style={styles.mutedBody}>{t('online.subtitle')}</Text>
              </View>
            )}
          </View>

          <View style={styles.footerControls}>
            <Text style={styles.warningText}>{t('online.warning')}</Text>
            <AppButton
              {...controls}
              testID="online-abandon-button"
              variant="dangerOutline"
              size="s"
              disabled={view.busy}
              label={t('online.abandon')}
              onPress={() => setConfirmAbandon(true)}
            />
          </View>
        </View>
      </MenuScreenShell>
    );
  }

  // 2. Lobby & Invitations (or loading/finished fallback) — standard MenuScreenShell
  return (
    <MenuScreenShell
      theme={theme}
      isDark={isDark}
      horizontalPadding={safeLayout.horizontalPadding}
      topSafeInset={safeLayout.topSafeInset}
      scrollable
      bodyPaddingBottom={safeLayout.bottomSafeInset + SPACING.s6}
      transitionKey="online-lobby"
      header={
        <OnlineMenuHeader
          title={t('online.title')}
          subtitle={t('online.subtitle')}
          backLabel={t('online.close')}
          onBack={handleClose}
          theme={theme}
        />
      }
      overlay={
        confirmAbandon ? (
          <OnlineAbandonModal
            title={t('online.abandon_title')}
            body={t('online.abandon_body')}
            keepPlayingLabel={t('online.keep_playing')}
            abandonLabel={t('online.abandon')}
            busy={view.busy}
            theme={theme}
            isDark={isDark}
            onCancel={() => setConfirmAbandon(false)}
            onConfirm={() => {
              setConfirmAbandon(false);
              run(controller.abandon());
            }}
          />
        ) : undefined
      }
    >
      <View style={styles.lobbyStack}>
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

        {view.matchId && !view.result && (
          <>
            <BorderlessOnlineMetrics
              youLabel={t('online.you')}
              timeLabel={t('online.time_label')}
              opponentLabel={t('online.opponent')}
              score={view.score ?? 0}
              opponentScore={view.opponentScore ?? 0}
              timerText={formatTimer(view.seconds ?? 0)}
              isUrgentTimer={isUrgentTimer}
              accentColor={accentColor}
              theme={theme}
            />

            {!view.finished && !view.board && (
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
              <AppButton
                {...controls}
                testID="online-abandon-button"
                variant="dangerOutline"
                size="s"
                disabled={view.busy}
                label={t('online.abandon')}
                onPress={() => setConfirmAbandon(true)}
              />
            </View>
          </>
        )}
      </View>
    </MenuScreenShell>
  );
}

/**
 * Borderless 3-column metrics strip matching GameScreenLayout's primaryMetrics row.
 */
function BorderlessOnlineMetrics({
  youLabel,
  timeLabel,
  opponentLabel,
  score,
  opponentScore,
  timerText,
  isUrgentTimer,
  accentColor,
  theme,
}: {
  readonly youLabel: string;
  readonly timeLabel: string;
  readonly opponentLabel: string;
  readonly score: number;
  readonly opponentScore: number;
  readonly timerText: string;
  readonly isUrgentTimer: boolean;
  readonly accentColor: string;
  readonly theme: Theme;
}) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={styles.metricsStrip}>
      <View style={styles.metricCol}>
        <Text style={styles.hudLabel}>{youLabel}</Text>
        <Text style={[styles.hudScore, { color: accentColor }]}>{score}</Text>
      </View>
      <View style={styles.metricDivider} />
      <View style={styles.metricCol}>
        <Text style={styles.hudLabel}>{timeLabel}</Text>
        <Text
          testID="online-match-timer"
          style={[
            styles.hudScore,
            { color: isUrgentTimer ? theme.danger : theme.textPrimary },
          ]}
        >
          {timerText}
        </Text>
      </View>
      <View style={styles.metricDivider} />
      <View style={styles.metricCol}>
        <Text style={styles.hudLabel}>{opponentLabel}</Text>
        <Text style={styles.hudScore}>{opponentScore}</Text>
      </View>
    </View>
  );
}

function ActivePlayViewport({
  view,
  board,
  boardSize,
  isUrgentTimer,
  confirmAbandon,
  setConfirmAbandon,
  onAbandon,
  onPlay,
  t,
  textCatalog,
  locale,
  accentColor,
  theme,
  isDark,
}: {
  readonly view: OnlineView;
  readonly board: OnlineBoard;
  readonly boardSize: number;
  readonly isUrgentTimer: boolean;
  readonly confirmAbandon: boolean;
  readonly setConfirmAbandon: (value: boolean) => void;
  readonly onAbandon: () => void;
  readonly onPlay: (move: OnlineMove) => void;
  readonly t: (key: string) => string;
  readonly textCatalog: ITextCatalog;
  readonly locale: LocaleCode;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
}) {
  const sfx = useSoundEffects();
  const [isDragging, setIsDragging] = useState(false);
  const [isPauseOpen, setIsPauseOpen] = useState(false);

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

  useEffect(() => {
    measureBoard();
    const timer = setTimeout(measureBoard, 350);
    return () => clearTimeout(timer);
  }, [boardSize, measureBoard]);

  const hasTurnPoints =
    board.lastPointsEarned !== null &&
    board.lastPointsEarned !== undefined &&
    board.lastPointsEarned > 0;
  const comboMultiplier = hasTurnPoints
    ? Math.max(1, board.lastCascadeDepth ?? 0, board.lastStacksCleared ?? 0)
    : 0;
  const myScore = view.score ?? 0;
  const rivalScore = view.opponentScore ?? 0;
  const youLead = myScore > rivalScore;
  const rivalLeads = rivalScore > myScore;
  const leaderGold = theme.modeAccents.amber ?? theme.warning;

  return (
    <View testID="online-active-play-viewport" style={playingStyles.viewportRoot}>
      <GameScreenLayout
        title={t('online.title')}
        gameId="sort"
        textCatalog={textCatalog}
        locale={locale}
        backLabel={t('online.abandon')}
        backTestID="online-abandon-button"
        pauseLabel={t('game.pause')}
        pauseTestID="online-pause-button"
        transitionKey="online-sort-gameplay"
        theme={theme}
        isDark={isDark}
        accentColor={accentColor}
        onBackPress={() => {
          sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
          setConfirmAbandon(true);
        }}
        onPausePress={() => {
          sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
          setIsPauseOpen(true);
        }}
        primaryMetrics={[
          {
            key: 'you',
            label: t('online.you'),
            value: myScore,
            labelAccentColor: youLead ? leaderGold : undefined,
            valueAccentColor: youLead ? leaderGold : undefined,
            topAccessory: youLead ? (
              <CrownIcon color={leaderGold} size={14} />
            ) : undefined,
            reserveTopAccessorySpace: true,
          },
          {
            key: 'time',
            label: t('online.time_label'),
            value: formatTimer(view.seconds ?? 0),
            valueAccentColor: isUrgentTimer ? theme.danger : undefined,
            reserveTopAccessorySpace: true,
            testID: 'online-match-timer',
          },
          {
            key: 'opponent',
            label: t('online.opponent'),
            value: rivalScore,
            labelAccentColor: rivalLeads ? leaderGold : undefined,
            valueAccentColor: rivalLeads ? leaderGold : undefined,
            topAccessory: rivalLeads ? (
              <CrownIcon color={leaderGold} size={14} />
            ) : undefined,
            reserveTopAccessorySpace: true,
          },
        ]}
        metricsFooter={
          view.opponentBoard ? (
            <View style={playingStyles.opponentCardWrap}>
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
            </View>
          ) : undefined
        }
        feedbackNode={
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
        }
        stats={[]}
        board={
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
        }
        tray={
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
        }
        overlay={
          isDragging || isPauseOpen || confirmAbandon ? (
            <>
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

              {isPauseOpen && !confirmAbandon ? (
                <OnlinePauseModal
                  title={t('game.pause')}
                  note={t('online.pause_note')}
                  resumeLabel={t('online.keep_playing')}
                  abandonLabel={t('online.abandon')}
                  accentColor={accentColor}
                  theme={theme}
                  isDark={isDark}
                  onResume={() => {
                    sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                    setIsPauseOpen(false);
                  }}
                  onRequestAbandon={() => {
                    sfx?.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
                    setIsPauseOpen(false);
                    setConfirmAbandon(true);
                  }}
                />
              ) : null}

              {confirmAbandon ? (
                <OnlineAbandonModal
                  title={t('online.abandon_title')}
                  body={t('online.abandon_body')}
                  keepPlayingLabel={t('online.keep_playing')}
                  abandonLabel={t('online.abandon')}
                  busy={view.busy}
                  theme={theme}
                  isDark={isDark}
                  onCancel={() => setConfirmAbandon(false)}
                  onConfirm={() => {
                    setConfirmAbandon(false);
                    onAbandon();
                  }}
                />
              ) : null}
            </>
          ) : undefined
        }
      />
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
  const selectedChipBg = blendHex(theme.surface, accentColor, TINT_RATIO.subtle);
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
              <Skeleton width={136} height={136} radius={RADIUS.lg} theme={theme} isDark={isDark} />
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
                  size={136}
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
                        backgroundColor: isSelected ? selectedChipBg : theme.surfaceSubdued,
                      },
                    ]}
                  >
                    <OnlineLevelMiniMap
                      boardCells={item.boardCells}
                      colors={item.colors}
                      size={46}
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
  viewportRoot: {
    flex: 1,
  },
  opponentCardWrap: {
    width: '100%',
    marginTop: SPACING.s2,
  },
  boardBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragGhost: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: STANDARD_DRAG_GHOST_SIZE,
    height: STANDARD_DRAG_GHOST_SIZE,
    zIndex: 50,
  },
  inviteCard: {
    width: '100%',
    borderRadius: RADIUS.xl,
    padding: SPACING.s4,
    gap: SPACING.s3,
  },
  inviteCardCopy: {
    gap: 2,
  },
  inviteCardTitle: {
    fontSize: TYPOGRAPHY.subtitle.fontSize,
    fontWeight: '800',
  },
  inviteCardDesc: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: 18,
  },
});

function createStyles(theme: Theme) {
  return StyleSheet.create({
    menuHeader: {
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      minHeight: SPACING.touchTargetMin,
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
    },
    menuHeaderTitles: {
      flex: 1,
      minWidth: 0,
      gap: 1,
    },
    menuHeaderTitle: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: TYPOGRAPHY.title2.lineHeight,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.3,
    },
    menuHeaderSubtitle: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    lobbyStack: {
      gap: SPACING.s4,
    },
    waitingBody: {
      flex: 1,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s3,
    },
    centeredStage: {
      flex: 1,
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },
    centeredCard: {
      width: '100%',
      maxWidth: 380,
    },
    metricsStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      paddingVertical: SPACING.s1,
    },
    metricCol: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
    },
    metricDivider: {
      width: 1,
      height: 30,
      backgroundColor: theme.borderDefault,
    },
    hudLabel: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      fontWeight: '700',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.overline,
    },
    hudScore: {
      fontSize: 22,
      fontWeight: '800',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    card: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s4,
      gap: SPACING.s3,
    },
    alertBanner: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      padding: SPACING.s3,
    },
    sectionOverline: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      fontWeight: '800',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.wide,
    },
    readyHeader: {
      alignItems: 'center',
      gap: SPACING.s1,
    },
    waitingTitle: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      fontWeight: '800',
      color: theme.textPrimary,
      textAlign: 'center',
    },
    mutedBody: {
      fontSize: TYPOGRAPHY.body.fontSize,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    playersGrid: {
      flexDirection: 'row',
      gap: SPACING.s3,
      width: '100%',
    },
    playerSlot: {
      flex: 1,
      alignItems: 'center',
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.lg,
      paddingVertical: SPACING.s3,
      paddingHorizontal: SPACING.s2,
      gap: SPACING.s1,
    },
    playerSlotName: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    playerSlotStatus: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '700',
    },
    countdownCard: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      paddingVertical: SPACING.s6,
      paddingHorizontal: SPACING.s5,
      alignItems: 'center',
      gap: SPACING.s4,
    },
    countdownHalo: {
      width: 112,
      height: 112,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thick,
      alignItems: 'center',
      justifyContent: 'center',
    },
    countdownNumber: {
      fontSize: 52,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    previewCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s4,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.lg,
      padding: SPACING.s3,
    },
    previewMeta: {
      flex: 1,
      minWidth: 0,
      gap: SPACING.s1,
    },
    previewTitle: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      fontWeight: '800',
      color: theme.textPrimary,
    },
    previewSub: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      color: theme.textSecondary,
    },
    colorDotsRow: {
      flexDirection: 'row',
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
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.s2,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      gap: SPACING.s1,
      minWidth: 68,
    },
    levelChipLabel: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '800',
    },
    skeletonBlock: {
      gap: SPACING.s3,
    },
    skeletonNameWrap: {
      flex: 1,
      minWidth: 0,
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
    footerControls: {
      gap: SPACING.s2,
      alignItems: 'center',
    },
    warningText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      color: theme.textSecondary,
      textAlign: 'center',
    },
  });
}
