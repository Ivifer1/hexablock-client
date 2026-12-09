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
import type { LeaderboardViewDTO } from '../application/dtos';
import type {
  IAssetResolver,
  ILeaderboardController,
  ITextCatalog,
  IThemeController,
  SupportedLocale,
} from '../application/ports';
import { HomeBottomMenu } from './home/HomeBottomMenu';
import { computeHomeLayoutMetrics } from './homeLayout';
import type { ModeIconComponent } from './mode-icons';
import { AnimatedFade, MOTION_SPRINGS, MOTION_TIMINGS, useReducedMotion } from './motion';
import { PointsLeaderboardView } from './points/PointsLeaderboardView';
import { RotatingChevron, StaggeredRow } from './points/PointsMotion';
import { PointsProfileCard } from './points/PointsProfileCard';
import { PointsTabBar, type PointsTabId } from './points/PointsTabBar';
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
import { IconBadge, MenuScreenShell } from './ui';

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

interface PointsScreenProps {
  readonly displayName: string | null;
  readonly isAuthenticated: boolean;
  readonly entries: readonly PointsEntryView[];
  readonly leaderboardView?: LeaderboardViewDTO | null;
  readonly leaderboardController?: ILeaderboardController;
  readonly initialTab?: PointsTabId;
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
  isAuthenticated,
  entries,
  leaderboardView = null,
  leaderboardController,
  initialTab = 'GLOBAL',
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

  const [activeTab, setActiveTab] = useState<PointsTabId>(initialTab);
  const [expandedGameId, setExpandedGameId] = useState<string | null>(
    entries[0]?.gameId ?? null,
  );
  const reduceMotion = useReducedMotion();

  const handleSelectTab = (tab: PointsTabId) => {
    setActiveTab(tab);
    if (tab === 'GLOBAL' && leaderboardController) {
      void leaderboardController.load();
    }
  };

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
      <PointsTabBar
        activeTab={activeTab}
        globalLabel={t('points.tab.global')}
        mineLabel={t('points.tab.mine')}
        theme={theme}
        onSelectTab={handleSelectTab}
      />

      <AnimatedFade
        triggerKey={activeTab}
        animateOnMount
        fromOpacity={0}
        fromTranslateY={10}
        fromScale={0.985}
        spring={MOTION_SPRINGS.snappy}
        durationMs={MOTION_TIMINGS.cardFade.durationMs}
        reduceMotion={reduceMotion}
        style={styles.tabContent}
      >
        {activeTab === 'GLOBAL' && leaderboardView && leaderboardController ? (
          <PointsLeaderboardView
            view={leaderboardView}
            controller={leaderboardController}
            modeIconResolver={modeIconResolver}
            textCatalog={textCatalog}
            locale={locale}
            theme={theme}
            isDark={isDark}
            onOpenAuth={onOpenAuth}
          />
        ) : (
          <>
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

            {entries.map((entry, entryIdx) => {
              const isExpanded = expandedGameId === entry.gameId;
              const resolvedAccent = resolveAccentColor(entry.accentColor, theme);
              const ModeIcon = entry.iconKey ? modeIconResolver?.resolve(entry.iconKey) : undefined;
              return (
                <StaggeredRow
                  key={entry.gameId}
                  index={entryIdx}
                  reduceMotion={reduceMotion}
                  style={styles.modeCard}
                >
                  <Pressable
                    style={({ pressed }) => [styles.modeHeader, pressed && styles.modeHeaderPressed]}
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
                        <View style={styles.modeSubRow}>
                          <Text style={styles.modeSub}>
                            {entry.totalLevels !== null
                              ? `${entry.completedLevels} / ${entry.totalLevels}`
                              : `${entry.history.length} ${t('points.matches_label')}`}{' '}
                            ·
                          </Text>
                          <RotatingChevron
                            expanded={isExpanded}
                            reduceMotion={reduceMotion}
                            style={styles.modeSub}
                          />
                        </View>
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
                      fromTranslateY={-6}
                      fromScale={0.985}
                      spring={MOTION_SPRINGS.snappy}
                      durationMs={MOTION_TIMINGS.cardFade.durationMs}
                      reduceMotion={reduceMotion}
                      style={styles.historyContainer}
                    >
                      <Text style={styles.historyTitle}>{t('points.history_title')}</Text>
                      {entry.history.length === 0 ? (
                        <Text style={styles.emptyHistory}>{t('points.no_matches')}</Text>
                      ) : (
                        entry.history.map((match, idx) => (
                          <StaggeredRow
                            key={`${match.finishedAtIso}-${idx}`}
                            index={idx}
                            fromTranslateY={6}
                            reduceMotion={reduceMotion}
                            style={styles.historyRow}
                          >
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
                          </StaggeredRow>
                        ))
                      )}
                    </AnimatedFade>
                  ) : null}
                </StaggeredRow>
              );
            })}
          </>
        )}
      </AnimatedFade>
    </MenuScreenShell>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    tabContent: {
      gap: SPACING.s3,
    },
    modeCard: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      overflow: 'hidden',
      ...theme.shadowLow,
    },
    modeHeader: {
      padding: SPACING.s4,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s3,
    },
    modeHeaderPressed: {
      opacity: 0.85,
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
    modeSubRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s1,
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
      borderRadius: RADIUS.md,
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
