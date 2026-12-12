import type { IOnlineMatchController } from '../application/ports/online/match';
import { useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type {
  FriendActionResult,
  FriendSummaryDTO,
  FriendsOverviewDTO,
  LeaderboardQueryInput,
  LeaderboardViewDTO,
} from '../application/dtos';
import type { GameModeDescriptor } from '../application/modes/game-mode-descriptor';
import type {
  IAssetResolver,
  ILevelCatalogProvider,
  ITextCatalog,
  IThemeController,
  SupportedLocale,
} from '../application/ports';
import { HomeBottomMenu } from './home/HomeBottomMenu';
import { computeHomeLayoutMetrics } from './homeLayout';
import type { ModeIconComponent } from './mode-icons';
import { AnimatedFade, MOTION_TIMINGS, useReducedMotion } from './motion';
import { FriendsPanel } from './points/FriendsPanel';
import { LeaderboardPanel } from './points/LeaderboardPanel';
import { PointsProfileCard } from './points/PointsProfileCard';
import { SettingsHeader } from './settings/SettingsHeader';
import {
  BORDER_WIDTH,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  resolveAccentColor,
  useTheme,
  type Theme,
} from './theme';
import { IconBadge, MenuScreenShell, Skeleton } from './ui';

export interface MatchHistoryItemView {
  readonly gameId: string;
  readonly score: number;
  readonly moves: number;
  readonly linesCleared: number;
  readonly maxStreak: number;
  readonly finishedAtIso: string;
}

export interface PointsEntryView {
  readonly gameId: string;
  readonly nameKey: string;
  readonly iconKey?: string;
  readonly accentColor: string;
  readonly bestScore: number;
  readonly completedLevels: number;
  readonly totalLevels: number | null;
  readonly history: readonly MatchHistoryItemView[];
}

type PointsTab = 'POINTS' | 'RANKING' | 'FRIENDS';

interface PointsScreenProps {
  readonly displayName: string | null;
  readonly createOnline?: () => IOnlineMatchController;
  readonly isAuthenticated: boolean;
  readonly entries: readonly PointsEntryView[];
  readonly isLoading?: boolean;
  readonly modes?: readonly GameModeDescriptor[];
  readonly levelCatalogProvider?: ILevelCatalogProvider;
  readonly onLoadLeaderboard?: (
    input: LeaderboardQueryInput,
  ) => Promise<LeaderboardViewDTO>;
  readonly onListFriends?: () => Promise<FriendActionResult<FriendsOverviewDTO>>;
  readonly onSendFriendInvitation?: (
    username: string,
  ) => Promise<FriendActionResult<FriendSummaryDTO>>;
  readonly onAcceptFriendInvitation?: (
    friendshipId: string,
  ) => Promise<FriendActionResult<void>>;
  readonly onDeclineFriendInvitation?: (
    friendshipId: string,
  ) => Promise<FriendActionResult<void>>;
  readonly onRemoveFriend?: (
    friendshipId: string,
  ) => Promise<FriendActionResult<void>>;
  readonly modeIconResolver?: IAssetResolver<ModeIconComponent>;
  readonly showModeIconBackground?: boolean;
  readonly textCatalog: ITextCatalog;
  readonly themeController: IThemeController;
  readonly locale: SupportedLocale;
  readonly onBackHome: () => void;
  readonly onOpenSettings: () => void;
  readonly onOpenAuth: () => void;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function PointsScreen({
  displayName,
  createOnline,
  isAuthenticated,
  entries,
  isLoading = false,
  modes = [],
  levelCatalogProvider,
  onLoadLeaderboard,
  onListFriends,
  onSendFriendInvitation,
  onAcceptFriendInvitation,
  onDeclineFriendInvitation,
  onRemoveFriend,
  modeIconResolver,
  showModeIconBackground = false,
  textCatalog,
  themeController,
  locale,
  onBackHome,
  onOpenSettings,
  onOpenAuth,
}: PointsScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();

  const layout = computeHomeLayoutMetrics(
    viewportWidth,
    viewportHeight,
    Platform.OS,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0,
  );

  const t = (key: string) => textCatalog.resolve(key, locale);

  const [activeTab, setActiveTab] = useState<PointsTab>('POINTS');
  const [pendingInvitesCount, setPendingInvitesCount] = useState(0);
  const [expandedGameId, setExpandedGameId] = useState<string | null>(
    entries[0]?.gameId ?? null,
  );
  const reduceMotion = useReducedMotion();
  const hasSocialFeatures = Boolean(onLoadLeaderboard && onListFriends);
  const visiblePendingCount = isAuthenticated ? pendingInvitesCount : 0;

  useEffect(() => {
    if (!isAuthenticated || !onListFriends) {
      return;
    }
    let cancelled = false;
    void onListFriends().then((result) => {
      if (!cancelled && result.ok) {
        setPendingInvitesCount(result.data.incomingRequests.length);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, onListFriends]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBackHome();
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [onBackHome]);

  return (
    <MenuScreenShell
      theme={theme}
      isDark={isDark}
      horizontalPadding={layout.horizontalPadding}
      topSafeInset={layout.topSafeInset}
      scrollable
      bodyPaddingBottom={SPACING.s6}
      transitionKey="points-screen"
      header={
        <SettingsHeader
          title={t('points.title')}
          backLabel={t('common.back')}
          theme={theme}
          onBack={onBackHome}
        />
      }
      bottomMenu={
        <HomeBottomMenu
          selectedMenu="POINTS"
          isPointsAvailable
          menuHeight={layout.menuHeight}
          bottomSafeInset={layout.bottomSafeInset}
          menuIconSize={layout.menuIconSize}
          theme={theme}
          isDark={isDark}
          textCatalog={textCatalog}
          locale={locale}
          onPressPoints={() => undefined}
          onPressPlay={onBackHome}
          onPressSettings={onOpenSettings}
        />
      }
    >
      <PointsProfileCard
        displayName={displayName}
        isAuthenticated={isAuthenticated}
        guestLabel={t('points.guest_label')}
        syncedHint={t('points.synced_hint')}
        guestHint={t('points.guest_hint')}
        signInLabel={t('common.sign_in')}
        theme={theme}
        isDark={isDark}
        onOpenAuth={onOpenAuth}
      />

      {hasSocialFeatures ? (
        <View style={styles.tabBar} testID="points-segment-tabs">
          {(
            [
              {
                key: 'POINTS',
                label: locale === 'es' ? 'Mis puntos' : 'My Points',
              },
              {
                key: 'RANKING',
                label: locale === 'es' ? 'Ranking' : 'Leaderboard',
              },
              {
                key: 'FRIENDS',
                label:
                  visiblePendingCount > 0
                    ? `${locale === 'es' ? 'Amigos' : 'Friends'} (${visiblePendingCount})`
                    : locale === 'es'
                      ? 'Amigos'
                      : 'Friends',
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                testID={`points-tab-${tab.key.toLowerCase()}`}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.tabPill, active ? styles.tabPillActive : null]}
              >
                <Text
                  style={[
                    styles.tabPillLabel,
                    active ? styles.tabPillLabelActive : null,
                  ]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {activeTab === 'RANKING' && onLoadLeaderboard ? (
        <LeaderboardPanel
          modes={modes}
          displayName={displayName}
          isAuthenticated={isAuthenticated}
          theme={theme}
          isDark={isDark}
          textCatalog={textCatalog}
          locale={locale}
          levelCatalogProvider={levelCatalogProvider}
          onLoadLeaderboard={onLoadLeaderboard}
          onOpenAuth={onOpenAuth}
          onGoToFriends={() => setActiveTab('FRIENDS')}
        />
      ) : null}

      {activeTab === 'FRIENDS' &&
      onListFriends &&
      onSendFriendInvitation &&
      onAcceptFriendInvitation &&
      onDeclineFriendInvitation &&
      onRemoveFriend ? (
        <FriendsPanel
          createOnline={createOnline}
          isAuthenticated={isAuthenticated}
          theme={theme}
          isDark={isDark}
          textCatalog={textCatalog}
          locale={locale}
          onListFriends={onListFriends}
          onSendInvitation={onSendFriendInvitation}
          onAcceptInvitation={onAcceptFriendInvitation}
          onDeclineInvitation={onDeclineFriendInvitation}
          onRemoveFriend={onRemoveFriend}
          onPendingCountChange={setPendingInvitesCount}
          onOpenAuth={onOpenAuth}
        />
      ) : null}

      {activeTab === 'POINTS' && isLoading ? (
        <View testID="points-loading-skeleton" style={styles.skeletonList}>
          {[0, 1, 2, 3].map((idx) => (
            <View key={idx} style={styles.modeCard}>
              <View style={styles.modeHeader}>
                <View style={styles.modeLeft}>
                  <Skeleton
                    width={showModeIconBackground ? 48 : 36}
                    height={showModeIconBackground ? 48 : 36}
                    radius={RADIUS.md}
                    theme={theme}
                    isDark={isDark}
                  />
                  <View style={styles.skeletonInfo}>
                    <Skeleton width={116} height={14} radius={RADIUS.sm} theme={theme} isDark={isDark} />
                    <Skeleton width={76} height={11} radius={RADIUS.sm} theme={theme} isDark={isDark} />
                  </View>
                </View>
                <View style={styles.skeletonScore}>
                  <Skeleton width={48} height={20} radius={RADIUS.sm} theme={theme} isDark={isDark} />
                  <Skeleton width={36} height={10} radius={RADIUS.sm} theme={theme} isDark={isDark} />
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {activeTab === 'POINTS' && !isLoading
        ? entries.map((entry) => {
        const isExpanded = expandedGameId === entry.gameId;
        const resolvedAccent = resolveAccentColor(entry.accentColor, theme);
        const ModeIcon = entry.iconKey ? modeIconResolver?.resolve(entry.iconKey) : undefined;
        return (
          <View key={entry.gameId} style={styles.modeCard}>
            <Pressable
              style={styles.modeHeader}
              onPress={() => setExpandedGameId(isExpanded ? null : entry.gameId)}
            >
              <View style={styles.modeLeft}>
                <IconBadge
                  testID={`points-mode-icon-${entry.gameId}`}
                  withBackground={showModeIconBackground}
                  accentColor={resolvedAccent}
                  isDark={isDark}
                  size={showModeIconBackground ? 48 : 36}
                  shape="rounded"
                >
                  {ModeIcon ? (
                    <ModeIcon color={resolvedAccent} size={32} isSelected={false} />
                  ) : (
                    <Text style={[styles.modeIconFallback, { color: resolvedAccent }]}>
                      {entry.gameId.slice(0, 1).toUpperCase()}
                    </Text>
                  )}
                </IconBadge>
                <View style={styles.modeInfo}>
                  <Text style={styles.modeName}>{t(entry.nameKey)}</Text>
                  <Text style={styles.modeSub}>
                    {entry.totalLevels !== null
                      ? `${entry.completedLevels} / ${entry.totalLevels}`
                      : `${entry.history.length} ${t('points.matches_label')}`}{' '}
                    · {isExpanded ? '▲' : '▼'}
                  </Text>
                </View>
              </View>
              <View style={styles.scoreBox}>
                <Text style={[styles.scoreValue, { color: resolvedAccent }]}>
                  {entry.bestScore}
                </Text>
                <Text style={styles.scoreUnit}>{t('common.best')}</Text>
              </View>
            </Pressable>

            {isExpanded ? (
              <AnimatedFade
                triggerKey={`history-${entry.gameId}`}
                animateOnMount
                fromOpacity={0}
                fromScale={0.98}
                durationMs={MOTION_TIMINGS.cardFade.durationMs}
                reduceMotion={reduceMotion}
                style={styles.historyContainer}
              >
                <Text style={styles.historyTitle}>{t('points.history_title')}</Text>
                {entry.history.length === 0 ? (
                  <Text style={styles.emptyHistory}>{t('points.no_matches')}</Text>
                ) : (
                  entry.history.map((match, idx) => (
                    <View key={`${match.finishedAtIso}-${idx}`} style={styles.historyRow}>
                      <View style={styles.historyLeft}>
                        <Text style={styles.historyScore}>
                          {match.score} pts
                          {match.score === entry.bestScore && entry.bestScore > 0 ? '  ★' : ''}
                        </Text>
                        <Text style={styles.historyMeta}>
                          {match.moves} mov · {match.linesCleared} lín
                          {match.maxStreak > 1 ? ` · racha x${match.maxStreak}` : ''}
                        </Text>
                      </View>
                      <Text style={styles.historyTime}>{formatTime(match.finishedAtIso)}</Text>
                    </View>
                  ))
                )}
              </AnimatedFade>
            ) : null}
          </View>
        );
      })
        : null}
    </MenuScreenShell>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    tabBar: {
      flexDirection: 'row',
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.full,
      padding: 4,
      gap: 4,
    },
    tabPill: {
      flex: 1,
      paddingVertical: SPACING.s2,
      paddingHorizontal: SPACING.s2,
      borderRadius: RADIUS.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tabPillActive: {
      backgroundColor: theme.surface,
      ...theme.shadowLow,
    },
    tabPillLabel: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    tabPillLabelActive: {
      color: theme.textPrimary,
    },
    modeCard: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      overflow: 'hidden',
    },
    skeletonList: {
      gap: SPACING.s3,
    },
    skeletonInfo: {
      flex: 1,
      gap: SPACING.s2,
    },
    skeletonScore: {
      alignItems: 'flex-end',
      gap: SPACING.s1,
    },
    modeHeader: {
      padding: SPACING.s4,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s3,
    },
    modeLeft: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
    },
    modeIconFallback: {
      fontSize: 14,
      fontWeight: '800',
    },
    modeInfo: { flex: 1, minWidth: 0, gap: SPACING.s1 },
    modeName: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      lineHeight: TYPOGRAPHY.subtitle.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    modeSub: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      color: theme.textSecondary,
    },
    scoreBox: { alignItems: 'flex-end' },
    scoreValue: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      lineHeight: 28,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    scoreUnit: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.overline,
    },
    historyContainer: {
      borderTopWidth: BORDER_WIDTH.thin,
      borderTopColor: theme.borderDefault,
      padding: SPACING.s4,
      gap: SPACING.s2,
    },
    historyTitle: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: '700',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.overline,
    },
    emptyHistory: {
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      color: theme.textSecondary,
      fontStyle: 'italic',
    },
    historyRow: {
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s3,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    historyLeft: { gap: 2 },
    historyScore: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    historyMeta: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      color: theme.textSecondary,
    },
    historyTime: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
      fontVariant: ['tabular-nums'],
    },
  });
}
