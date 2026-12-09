import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import type {
  GameId,
  LeaderboardEntryDTO,
  LeaderboardViewDTO,
} from '../../application/dtos';
import type {
  IAssetResolver,
  ILeaderboardController,
  ITextCatalog,
  SupportedLocale,
} from '../../application/ports';
import type { ModeIconComponent } from '../mode-icons';
import {
  AnimatedFade,
  AnimatedScale,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useReducedMotion,
} from '../motion';
import { HorizontalEdgeFade, StaggeredRow } from './PointsMotion';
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
import { AppButton } from '../ui';
import { SessionActionIcon } from '../ui-icons/MenuIcons';

const PODIUM_COLORS: Readonly<Record<number, string>> = {
  1: '#D97706',
  2: '#64748B',
  3: '#B45309',
};

export interface PointsLeaderboardViewProps {
  readonly view: LeaderboardViewDTO;
  readonly controller: ILeaderboardController;
  readonly modeIconResolver?: IAssetResolver<ModeIconComponent>;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onOpenAuth: () => void;
}

function formatAchievedDate(iso: string, locale: SupportedLocale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(locale === 'es' ? 'es-ES' : 'en-US', {
    day: '2-digit',
    month: 'short',
  });
}

function isCurrentUserEntry(entry: LeaderboardEntryDTO, currentUsername: string | null): boolean {
  if (!currentUsername) return false;
  return entry.username.trim().toLowerCase() === currentUsername.trim().toLowerCase();
}

export function PointsLeaderboardView({
  view,
  controller,
  modeIconResolver,
  textCatalog,
  locale,
  theme,
  isDark,
  onOpenAuth,
}: PointsLeaderboardViewProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const reduceMotion = useReducedMotion();
  const t = (key: string) => textCatalog.resolve(key, locale);

  const [modeScrollX, setModeScrollX] = useState(0);
  const [modeContainerW, setModeContainerW] = useState(0);
  const [modeContentW, setModeContentW] = useState(0);

  const canScrollModesLeft = modeScrollX > 4;
  const canScrollModesRight =
    modeContentW > modeContainerW + 4 && modeScrollX < modeContentW - modeContainerW - 4;

  const handleModesScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setModeScrollX(event.nativeEvent.contentOffset.x);
  };

  const handleModesLayout = (event: LayoutChangeEvent) => {
    setModeContainerW(event.nativeEvent.layout.width);
  };

  const handleModesContentSize = (width: number) => {
    setModeContentW(width);
  };

  const selectedMode = view.modes.find((mode) => mode.gameId === view.selectedGameId);
  const activeAccent = selectedMode
    ? resolveAccentColor(selectedMode.accentColor, theme)
    : theme.primary;
  const contentKey = `${view.status}-${view.selectedGameId ?? 'none'}-${view.selectedLevelNumber ?? 'all'}`;

  const handleSelectMode = (gameId: GameId) => {
    void controller.selectGame(gameId);
  };

  const handleSelectLevel = (levelNumber: number) => {
    void controller.selectLevel(levelNumber);
  };

  const handleRefresh = () => {
    void controller.refresh();
  };

  return (
    <View testID="points-leaderboard-view" style={styles.card}>
      {view.modes.length > 0 ? (
        <View style={styles.selectorSection}>
          <View style={styles.modeStripWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={handleModesScroll}
              onLayout={handleModesLayout}
              onContentSizeChange={handleModesContentSize}
              contentContainerStyle={styles.modeChipRow}
            >
              {view.modes.map((mode) => {
                const isSelected = mode.gameId === view.selectedGameId;
                const chipAccent = resolveAccentColor(mode.accentColor, theme);
                const ModeIcon = modeIconResolver?.resolve(mode.iconKey);
                return (
                  <AnimatedScale
                    key={mode.gameId}
                    scale={isSelected ? 1.03 : 1}
                    spring={MOTION_SPRINGS.snappy}
                    reduceMotion={reduceMotion}
                  >
                    <Pressable
                      testID={`leaderboard-mode-chip-${mode.gameId}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => handleSelectMode(mode.gameId)}
                      style={({ pressed }) => [
                        styles.modeChip,
                        isSelected && {
                          borderColor: chipAccent,
                          backgroundColor: blendHex(
                            theme.surface,
                            chipAccent,
                            isDark ? TINT_RATIO.medium : TINT_RATIO.subtle,
                          ),
                        },
                        pressed && styles.pressed,
                      ]}
                    >
                      {ModeIcon ? (
                        <ModeIcon
                          color={isSelected ? chipAccent : theme.textSecondary}
                          size={16}
                          isSelected={isSelected}
                        />
                      ) : null}
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.modeChipText,
                          isSelected && { color: theme.textPrimary, fontWeight: '700' },
                        ]}
                      >
                        {t(mode.shortNameKey)}
                      </Text>
                    </Pressable>
                  </AnimatedScale>
                );
              })}
            </ScrollView>
            <HorizontalEdgeFade
              side="left"
              visible={canScrollModesLeft}
              color={theme.surface}
              width={36}
              reduceMotion={reduceMotion}
              testID="leaderboard-modes-fade-left"
            />
            <HorizontalEdgeFade
              side="right"
              visible={canScrollModesRight}
              color={theme.surface}
              width={44}
              reduceMotion={reduceMotion}
              testID="leaderboard-modes-fade-right"
            />
          </View>

          {selectedMode?.rankingKind === 'LEVEL' && view.levels.length > 0 ? (
            <AnimatedFade
              triggerKey={`levels-${view.selectedGameId ?? 'none'}`}
              animateOnMount
              fromOpacity={0}
              fromTranslateY={-6}
              durationMs={MOTION_TIMINGS.cardFade.durationMs}
              reduceMotion={reduceMotion}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.levelChipRow}
              >
                {view.levels.map((level) => {
                  const isSelected = level.levelNumber === view.selectedLevelNumber;
                  return (
                    <AnimatedScale
                      key={level.levelNumber}
                      scale={isSelected ? 1.04 : 1}
                      spring={MOTION_SPRINGS.snappy}
                      reduceMotion={reduceMotion}
                    >
                      <Pressable
                        testID={`leaderboard-level-chip-${level.levelNumber}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        onPress={() => handleSelectLevel(level.levelNumber)}
                        style={({ pressed }) => [
                          styles.levelChip,
                          isSelected && {
                            backgroundColor: activeAccent,
                            borderColor: activeAccent,
                          },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.levelChipText,
                            isSelected && { color: theme.primaryFg, fontWeight: '700' },
                          ]}
                        >
                          {`${t('points.leaderboard.level_prefix')} ${level.levelNumber}`}
                        </Text>
                      </Pressable>
                    </AnimatedScale>
                  );
                })}
              </ScrollView>
            </AnimatedFade>
          ) : null}
        </View>
      ) : null}

      <View style={styles.bodyDivider}>
        <AnimatedFade
          triggerKey={contentKey}
          animateOnMount
          fromOpacity={0}
          fromTranslateY={8}
          fromScale={0.99}
          spring={MOTION_SPRINGS.snappy}
          durationMs={MOTION_TIMINGS.cardFade.durationMs}
          reduceMotion={reduceMotion}
        >
          {view.status === 'UNAUTHENTICATED' ? (
            <View testID="leaderboard-unauthenticated" style={styles.stateBox}>
              <Text style={styles.stateTitle}>{t('points.leaderboard.auth_title')}</Text>
              <Text style={styles.stateBody}>{t('points.leaderboard.auth_hint')}</Text>
              <AppButton
                testID="leaderboard-sign-in-button"
                label={t('common.sign_in')}
                onPress={onOpenAuth}
                theme={theme}
                isDark={isDark}
                variant="primary"
                size="m"
                shape="pill"
                fullWidth
                leftIcon={({ color, size }) => (
                  <SessionActionIcon hasSession={false} color={color} size={size} />
                )}
              />
            </View>
          ) : null}

          {view.status === 'LOADING' || view.status === 'IDLE' ? (
            <View testID="leaderboard-loading" style={styles.stateBox}>
              <ActivityIndicator size="small" color={activeAccent} />
              <Text style={styles.stateBody}>{t('points.leaderboard.loading')}</Text>
            </View>
          ) : null}

          {view.status === 'UNAVAILABLE' ? (
            <View testID="leaderboard-unavailable" style={styles.stateBox}>
              <Text style={styles.stateTitle}>{t('points.leaderboard.unavailable_title')}</Text>
              <Text style={styles.stateBody}>{t('points.leaderboard.unavailable_hint')}</Text>
            </View>
          ) : null}

          {view.status === 'ERROR' ? (
            <View testID="leaderboard-error" style={styles.stateBox}>
              <Text style={styles.stateTitle}>{t('points.leaderboard.error_title')}</Text>
              <Text style={styles.stateBody}>{t('points.leaderboard.error')}</Text>
              <AppButton
                testID="leaderboard-retry-button"
                label={t('common.retry')}
                onPress={handleRefresh}
                theme={theme}
                isDark={isDark}
                variant="secondary"
                size="m"
                shape="pill"
                fullWidth
              />
            </View>
          ) : null}

          {view.status === 'READY' ? (
            <View testID="leaderboard-list-card" style={styles.listContent}>
              <View style={styles.listHeader}>
                <Text style={styles.listHeaderTitle}>{t('points.leaderboard.top_title')}</Text>
                <Pressable
                  testID="leaderboard-refresh-button"
                  accessibilityRole="button"
                  onPress={handleRefresh}
                  style={({ pressed }) => [styles.refreshButton, pressed && styles.pressed]}
                >
                  <Text style={[styles.refreshText, { color: activeAccent }]}>
                    {t('points.leaderboard.refresh')}
                  </Text>
                </Pressable>
              </View>

              {view.entries.length === 0 ? (
                <View testID="leaderboard-empty" style={styles.emptyBox}>
                  <Text style={styles.emptyText}>{t('points.leaderboard.empty')}</Text>
                </View>
              ) : (
                <View style={styles.rowsContainer}>
                  {view.entries.map((entry, idx) => {
                    const isSelf = isCurrentUserEntry(entry, view.currentUsername);
                    const podiumColor = PODIUM_COLORS[entry.rank];
                    const badgeBg = podiumColor
                      ? blendHex(
                          theme.surface,
                          podiumColor,
                          isDark ? TINT_RATIO.medium : TINT_RATIO.soft,
                        )
                      : theme.surfaceSubdued;
                    const badgeTextColor = podiumColor ?? theme.textSecondary;
                    const dateLabel = formatAchievedDate(entry.achievedAtIso, locale);

                    return (
                      <StaggeredRow
                        key={`${entry.rank}-${entry.username}-${idx}`}
                        index={idx}
                        reduceMotion={reduceMotion}
                        testID={`leaderboard-row-${entry.rank}`}
                        style={[
                          styles.entryRow,
                          isSelf && {
                            borderColor: activeAccent,
                            borderWidth: BORDER_WIDTH.thin,
                            backgroundColor: blendHex(
                              theme.surface,
                              activeAccent,
                              TINT_RATIO.subtle,
                            ),
                          },
                        ]}
                      >
                        <View style={[styles.rankBadge, { backgroundColor: badgeBg }]}>
                          <Text style={[styles.rankText, { color: badgeTextColor }]}>
                            #{entry.rank}
                          </Text>
                        </View>

                        <View style={styles.playerInfo}>
                          <View style={styles.nameRow}>
                            <Text numberOfLines={1} style={styles.playerName}>
                              {entry.username}
                            </Text>
                            {isSelf ? (
                              <View
                                testID="leaderboard-self-badge"
                                style={[
                                  styles.selfBadge,
                                  {
                                    backgroundColor: blendHex(
                                      theme.surface,
                                      activeAccent,
                                      isDark ? TINT_RATIO.medium : TINT_RATIO.soft,
                                    ),
                                  },
                                ]}
                              >
                                <Text style={[styles.selfBadgeText, { color: activeAccent }]}>
                                  {t('points.leaderboard.you_badge')}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                          {dateLabel ? <Text style={styles.entryDate}>{dateLabel}</Text> : null}
                        </View>

                        <View style={styles.scoreCol}>
                          <Text style={[styles.entryScore, { color: podiumColor ?? activeAccent }]}>
                            {entry.score.toLocaleString()}
                          </Text>
                          <Text style={styles.entryUnit}>pts</Text>
                        </View>
                      </StaggeredRow>
                    );
                  })}
                </View>
              )}
            </View>
          ) : null}
        </AnimatedFade>
      </View>
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s4,
      gap: SPACING.s3,
      ...theme.shadowLow,
    },
    selectorSection: {
      gap: SPACING.s2,
    },
    modeStripWrap: {
      position: 'relative',
      marginHorizontal: -SPACING.s1,
    },
    modeChipRow: {
      gap: 6,
      paddingVertical: 3,
      paddingLeft: SPACING.s1,
      paddingRight: SPACING.s8,
    },
    modeChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: 'transparent',
      paddingHorizontal: 10,
      paddingVertical: 6,
      minHeight: 34,
    },
    modeChipText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    levelChipRow: {
      gap: SPACING.s2,
      paddingVertical: 2,
      paddingLeft: 2,
    },
    levelChip: {
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: 'transparent',
      paddingHorizontal: SPACING.s3,
      paddingVertical: 6,
      minHeight: 30,
      justifyContent: 'center',
    },
    levelChipText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    pressed: {
      opacity: 0.8,
    },
    bodyDivider: {
      borderTopWidth: BORDER_WIDTH.thin,
      borderTopColor: theme.borderDefault,
      paddingTop: SPACING.s3,
    },
    stateBox: {
      paddingVertical: SPACING.s4,
      paddingHorizontal: SPACING.s2,
      alignItems: 'center',
      gap: SPACING.s3,
    },
    stateTitle: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      lineHeight: TYPOGRAPHY.subtitle.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
      textAlign: 'center',
    },
    stateBody: {
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    listContent: {
      gap: SPACING.s3,
    },
    listHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    listHeaderTitle: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: '700',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.overline,
    },
    refreshButton: {
      paddingHorizontal: SPACING.s2,
      paddingVertical: SPACING.s1,
    },
    refreshText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
    },
    emptyBox: {
      paddingVertical: SPACING.s5,
      paddingHorizontal: SPACING.s3,
      alignItems: 'center',
    },
    emptyText: {
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      color: theme.textSecondary,
      textAlign: 'center',
      fontStyle: 'italic',
    },
    rowsContainer: {
      gap: SPACING.s2,
    },
    entryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.md,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s3,
    },
    rankBadge: {
      minWidth: 38,
      height: 32,
      borderRadius: RADIUS.sm,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: SPACING.s1,
    },
    rankText: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    playerInfo: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    playerName: {
      flexShrink: 1,
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    selfBadge: {
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.s2,
      paddingVertical: 2,
    },
    selfBadgeText: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: '700',
      textTransform: 'uppercase',
    },
    entryDate: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      color: theme.textSecondary,
    },
    scoreCol: {
      alignItems: 'flex-end',
    },
    entryScore: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      lineHeight: TYPOGRAPHY.subtitle.lineHeight,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    entryUnit: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
      textTransform: 'uppercase',
    },
  });
}
