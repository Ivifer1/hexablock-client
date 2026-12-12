import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {
  GameId,
  LeaderboardAudience,
  LeaderboardEntryDTO,
  LeaderboardQueryInput,
  LeaderboardViewDTO,
} from '../../application/dtos';
import type { GameModeDescriptor } from '../../application/modes/game-mode-descriptor';
import type {
  ILevelCatalogProvider,
  ITextCatalog,
  SupportedLocale,
} from '../../application/ports';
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
import { AppButton, Skeleton, UserAvatar } from '../ui';

interface LeaderboardPanelProps {
  readonly modes: readonly GameModeDescriptor[];
  readonly displayName: string | null;
  readonly isAuthenticated: boolean;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly levelCatalogProvider?: ILevelCatalogProvider;
  readonly onLoadLeaderboard: (
    input: LeaderboardQueryInput,
  ) => Promise<LeaderboardViewDTO>;
  readonly onOpenAuth: () => void;
  readonly onGoToFriends: () => void;
}

interface LevelChoice {
  readonly id: string;
  readonly label: string;
}

const RANK_MEDAL_COLORS: Readonly<Record<number, string>> = {
  1: '#D97706',
  2: '#64748B',
  3: '#B45309',
};

export function LeaderboardPanel({
  modes,
  displayName,
  isAuthenticated,
  theme,
  isDark,
  textCatalog,
  locale,
  levelCatalogProvider,
  onLoadLeaderboard,
  onOpenAuth,
  onGoToFriends,
}: LeaderboardPanelProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [audience, setAudience] = useState<LeaderboardAudience>('friends');
  const [selectedGameId, setSelectedGameId] = useState<GameId>(
    modes[0]?.id ?? 'lines',
  );
  const [levelChoices, setLevelChoices] = useState<readonly LevelChoice[]>([]);
  const [selectedLevelId, setSelectedLevelId] = useState<string | undefined>(
    undefined,
  );
  const [entries, setEntries] = useState<readonly LeaderboardEntryDTO[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const selectedMode = useMemo(
    () => modes.find((m) => m.id === selectedGameId) ?? modes[0],
    [modes, selectedGameId],
  );
  const resolvedAccent = resolveAccentColor(
    selectedMode?.accentColor ?? 'cyan',
    theme,
  );
  const isLevelRanked = selectedMode?.progressDescriptor === 'levels';
  const visibleLevelChoices = isLevelRanked ? levelChoices : [];

  useEffect(() => {
    if (!selectedMode || !isLevelRanked) {
      return;
    }
    let cancelled = false;
    const loadLevels = async () => {
      try {
        const result = levelCatalogProvider
          ? await levelCatalogProvider.loadLevels(selectedMode)
          : null;
        if (cancelled) return;
        const items = result?.ok ? result.levels : [];
        if (items.length > 0) {
          const choices = items.slice(0, 12).map((item) => ({
            id: `${selectedMode.remoteGameId}-level-${String(item.levelNumber).padStart(2, '0')}`,
            label: locale === 'es' ? `Nv. ${item.levelNumber}` : `Lv. ${item.levelNumber}`,
          }));
          setLevelChoices(choices);
          setSelectedLevelId(choices[0]?.id);
          return;
        }
      } catch {
        // Fall through to default level list.
      }
      if (cancelled) return;
      const total = Math.min(selectedMode.totalLevels ?? 5, 10);
      const fallback = Array.from({ length: Math.max(1, total) }, (_, idx) => ({
        id: `${selectedMode.remoteGameId}-level-${String(idx + 1).padStart(2, '0')}`,
        label: locale === 'es' ? `Nv. ${idx + 1}` : `Lv. ${idx + 1}`,
      }));
      setLevelChoices(fallback);
      setSelectedLevelId(fallback[0]?.id);
    };
    void loadLevels();
    return () => {
      cancelled = true;
    };
  }, [selectedMode, isLevelRanked, levelCatalogProvider, locale]);

  const fetchScores = useCallback(async () => {
    if (!isAuthenticated || !selectedMode) {
      setEntries([]);
      return;
    }
    if (isLevelRanked && !selectedLevelId) {
      return;
    }
    setIsLoading(true);
    try {
      const view = await onLoadLeaderboard({
        gameId: selectedMode.id,
        levelId: isLevelRanked ? selectedLevelId : undefined,
        audience,
        limit: 25,
      });
      setEntries(view.entries);
    } catch {
      setEntries([]);
    } finally {
      setIsLoading(false);
    }
  }, [
    isAuthenticated,
    selectedMode,
    isLevelRanked,
    selectedLevelId,
    audience,
    onLoadLeaderboard,
  ]);

  useEffect(() => {
    if (!isAuthenticated || !selectedMode || (isLevelRanked && !selectedLevelId)) {
      return;
    }
    let cancelled = false;
    void onLoadLeaderboard({
      gameId: selectedMode.id,
      levelId: isLevelRanked ? selectedLevelId : undefined,
      audience,
      limit: 25,
    })
      .then((view) => {
        if (!cancelled) {
          setEntries(view.entries);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEntries([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    isAuthenticated,
    selectedMode,
    isLevelRanked,
    selectedLevelId,
    audience,
    onLoadLeaderboard,
  ]);

  if (!isAuthenticated) {
    return (
      <View style={styles.card} testID="leaderboard-guest-card">
        <Text style={styles.cardTitle}>
          {locale === 'es' ? 'Ranking con tus amigos' : 'Friends Leaderboard'}
        </Text>
        <Text style={styles.mutedBody}>
          {locale === 'es'
            ? 'Inicia sesión para ver tu puntuación junto a la de tus amigos en todos los modos de juego.'
            : 'Sign in to compare your scores with friends across every game mode.'}
        </Text>
        <AppButton
          label={textCatalog.resolve('common.sign_in', locale)}
          variant="primary"
          size="m"
          theme={theme}
          isDark={isDark}
          onPress={onOpenAuth}
        />
      </View>
    );
  }

  return (
    <View style={styles.container} testID="leaderboard-panel">
      <View style={styles.audienceRow}>
        {(['friends', 'global'] as const).map((option) => {
          const active = audience === option;
          return (
            <Pressable
              key={option}
              testID={`leaderboard-audience-${option}`}
              onPress={() => setAudience(option)}
              style={[
                styles.audiencePill,
                active
                  ? {
                      backgroundColor: resolvedAccent,
                      borderColor: resolvedAccent,
                    }
                  : {
                      backgroundColor: theme.surface,
                      borderColor: theme.borderDefault,
                    },
              ]}
            >
              <Text
                style={[
                  styles.audienceLabel,
                  { color: active ? '#FFFFFF' : theme.textSecondary },
                ]}
              >
                {option === 'friends'
                  ? locale === 'es'
                    ? 'Amigos'
                    : 'Friends'
                  : 'Global'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillsRow}
      >
        {modes.map((mode) => {
          const active = mode.id === selectedMode?.id;
          const accent = resolveAccentColor(mode.accentColor, theme);
          return (
            <Pressable
              key={mode.id}
              testID={`leaderboard-mode-${mode.id}`}
              onPress={() => setSelectedGameId(mode.id)}
              style={[
                styles.modePill,
                {
                  backgroundColor: active
                    ? blendHex(theme.surface, accent, isDark ? TINT_RATIO.medium : TINT_RATIO.subtle)
                    : theme.surface,
                  borderColor: active ? accent : theme.borderDefault,
                  borderWidth: active ? BORDER_WIDTH.thick : BORDER_WIDTH.thin,
                },
              ]}
            >
              <Text
                style={[
                  styles.modePillText,
                  { color: active ? accent : theme.textSecondary },
                ]}
              >
                {textCatalog.resolve(mode.shortNameKey ?? mode.nameKey, locale)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {visibleLevelChoices.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
        >
          {visibleLevelChoices.map((choice) => {
            const active = choice.id === selectedLevelId;
            return (
              <Pressable
                key={choice.id}
                onPress={() => setSelectedLevelId(choice.id)}
                style={[
                  styles.levelPill,
                  {
                    backgroundColor: active ? theme.surface : theme.surfaceSubdued,
                    borderColor: active ? resolvedAccent : theme.borderDefault,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.levelPillText,
                    { color: active ? resolvedAccent : theme.textSecondary },
                  ]}
                >
                  {choice.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.sectionOverline}>
            {audience === 'friends'
              ? locale === 'es'
                ? 'TOP AMIGOS'
                : 'FRIENDS TOP'
              : locale === 'es'
                ? 'TOP GLOBAL'
                : 'GLOBAL TOP'}
          </Text>
          <Pressable onPress={() => void fetchScores()}>
            <Text style={[styles.refreshText, { color: resolvedAccent }]}>
              {locale === 'es' ? 'Actualizar' : 'Refresh'}
            </Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View testID="leaderboard-loading-skeleton" style={styles.rowsList}>
            {(['56%', '44%', '62%', '48%', '52%'] as const).map((nameWidth, idx) => (
              <View
                key={idx}
                style={[
                  styles.rankRow,
                  { backgroundColor: theme.surfaceSubdued, borderColor: 'transparent' },
                ]}
              >
                <Skeleton width={22} height={16} radius={RADIUS.sm} theme={theme} isDark={isDark} />
                <Skeleton width={34} height={34} radius={RADIUS.full} theme={theme} isDark={isDark} />
                <View style={styles.skeletonNameWrap}>
                  <Skeleton width={nameWidth} height={14} radius={RADIUS.sm} theme={theme} isDark={isDark} />
                </View>
                <Skeleton width={52} height={16} radius={RADIUS.sm} theme={theme} isDark={isDark} />
              </View>
            ))}
          </View>
        ) : entries.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.mutedBody}>
              {audience === 'friends'
                ? locale === 'es'
                  ? 'Todavía no hay puntuaciones registradas en este modo. Juega una partida o agrega amigos para competir.'
                  : 'No scores recorded for this mode yet. Play a match or add friends to compete.'
                : locale === 'es'
                  ? 'Aún no hay puntuaciones en este ranking.'
                  : 'No scores in this ranking yet.'}
            </Text>
            {audience === 'friends' ? (
              <AppButton
                label={locale === 'es' ? 'Agregar amigos' : 'Add friends'}
                variant="outline"
                size="s"
                theme={theme}
                isDark={isDark}
                onPress={onGoToFriends}
              />
            ) : null}
          </View>
        ) : (
          <View style={styles.rowsList}>
            {entries.map((entry) => {
              const isSelf =
                displayName !== null &&
                entry.username.toLowerCase() === displayName.toLowerCase();
              const medalColor = RANK_MEDAL_COLORS[entry.rank];
              return (
                <View
                  key={`${entry.rank}-${entry.username}`}
                  testID={`leaderboard-row-${entry.username}`}
                  style={[
                    styles.rankRow,
                    isSelf
                      ? {
                          backgroundColor: blendHex(
                            theme.surface,
                            resolvedAccent,
                            isDark ? TINT_RATIO.medium : TINT_RATIO.subtle,
                          ),
                          borderColor: resolvedAccent,
                        }
                      : {
                          backgroundColor: theme.surfaceSubdued,
                          borderColor: 'transparent',
                        },
                  ]}
                >
                  <Text
                    style={[
                      styles.rankNumber,
                      { color: medalColor ?? theme.textSecondary },
                    ]}
                  >
                    #{entry.rank}
                  </Text>
                  <UserAvatar
                    displayName={entry.username}
                    isAuthenticated
                    size={32}
                    theme={theme}
                    isDark={isDark}
                  />
                  <View style={styles.playerNameWrap}>
                    <Text style={styles.playerName} numberOfLines={1}>
                      {entry.username}
                    </Text>
                    {isSelf ? (
                      <Text style={[styles.selfTag, { color: resolvedAccent }]}>
                        {locale === 'es' ? 'Tú' : 'You'}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[styles.scoreValue, { color: resolvedAccent }]}>
                    {entry.score.toLocaleString()}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    container: { gap: SPACING.s3 },
    audienceRow: {
      flexDirection: 'row',
      gap: SPACING.s2,
    },
    audiencePill: {
      flex: 1,
      paddingVertical: SPACING.s2,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
      alignItems: 'center',
      justifyContent: 'center',
    },
    audienceLabel: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      fontWeight: '700',
    },
    pillsRow: {
      flexDirection: 'row',
      gap: SPACING.s2,
      paddingVertical: 2,
    },
    modePill: {
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s2,
      borderRadius: RADIUS.full,
    },
    modePillText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '700',
    },
    levelPill: {
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s1,
      borderRadius: RADIUS.md,
      borderWidth: BORDER_WIDTH.thin,
    },
    levelPillText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '600',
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
    cardHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    cardTitle: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    sectionOverline: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      fontWeight: '700',
      color: theme.textSecondary,
      letterSpacing: LETTER_SPACING.overline,
    },
    refreshText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '700',
    },
    loadingBox: {
      paddingVertical: SPACING.s6,
      alignItems: 'center',
    },
    skeletonNameWrap: {
      flex: 1,
    },
    emptyBox: {
      gap: SPACING.s3,
      alignItems: 'flex-start',
    },
    mutedBody: {
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      color: theme.textSecondary,
    },
    rowsList: {
      gap: SPACING.s2,
    },
    rankRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s2,
      borderRadius: RADIUS.md,
      borderWidth: BORDER_WIDTH.thin,
      minHeight: 52,
    },
    rankNumber: {
      width: 30,
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    playerNameWrap: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    playerName: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      fontWeight: '700',
      color: theme.textPrimary,
      flexShrink: 1,
    },
    selfTag: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '700',
    },
    scoreValue: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
  });
}
