import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ITextCatalog, IThemeController, LocaleCode } from '../application/ports';
import { AnimatedFade, MOTION_TIMINGS, useReducedMotion } from './motion';
import { useTheme } from './theme/useTheme';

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
  readonly textCatalog: ITextCatalog;
  readonly themeController: IThemeController;
  readonly locale: LocaleCode;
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
  textCatalog,
  themeController,
  locale,
  onBackHome,
  onOpenSettings,
  onOpenAuth,
}: PointsScreenProps) {
  const { mode } = useTheme(themeController);
  const isDark = mode === 'dark';
  const bg = isDark ? '#0F172A' : '#F8FAFC';
  const cardBg = isDark ? '#1E293B' : '#FFFFFF';
  const innerBg = isDark ? '#0F172A' : '#F1F5F9';
  const borderColor = isDark ? '#334155' : '#E2E8F0';
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const mutedColor = isDark ? '#94A3B8' : '#64748B';
  const t = (key: string) => textCatalog.resolve(key, locale);

  const [expandedGameId, setExpandedGameId] = useState<string | null>(
    entries[0]?.gameId ?? null,
  );
  const reduceMotion = useReducedMotion();

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: bg }]}>
      <AnimatedFade
        triggerKey="points-screen"
        animateOnMount
        fromOpacity={0}
        fromScale={0.99}
        durationMs={MOTION_TIMINGS.screenTransition.durationMs}
        reduceMotion={reduceMotion}
        style={styles.page}
      >
        <View style={styles.header}>
        <Pressable
          onPress={onBackHome}
          style={[styles.navBtn, { backgroundColor: cardBg, borderColor }]}
        >
          <Text style={[styles.navBtnText, { color: textColor }]}>← {t('common.home')}</Text>
        </Pressable>
        <Text style={[styles.title, { color: textColor }]}>{t('points.title')}</Text>
        <Pressable
          onPress={onOpenSettings}
          style={[styles.navBtn, { backgroundColor: cardBg, borderColor }]}
        >
          <Text style={[styles.navBtnText, { color: textColor }]}>{t('settings.title')}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.profileCard, { backgroundColor: cardBg, borderColor }]}>
          <Text style={[styles.profileName, { color: textColor }]}>
            {isAuthenticated && displayName ? displayName : t('points.guest_label')}
          </Text>
          <Text style={[styles.profileSub, { color: mutedColor }]}>
            {isAuthenticated ? t('points.synced_hint') : t('points.guest_hint')}
          </Text>
          {!isAuthenticated ? (
            <Pressable style={styles.signInBtn} onPress={onOpenAuth}>
              <Text style={styles.signInText}>{t('common.sign_in')}</Text>
            </Pressable>
          ) : null}
        </View>

        {entries.map((entry) => {
          const isExpanded = expandedGameId === entry.gameId;
          return (
            <View
              key={entry.gameId}
              style={[
                styles.modeCard,
                { backgroundColor: cardBg, borderColor, borderLeftColor: entry.accentColor },
              ]}
            >
              <Pressable
                style={styles.modeHeader}
                onPress={() => setExpandedGameId(isExpanded ? null : entry.gameId)}
              >
                <View style={styles.modeInfo}>
                  <Text style={[styles.modeName, { color: textColor }]}>{t(entry.nameKey)}</Text>
                  <Text style={[styles.modeSub, { color: mutedColor }]}>
                    {entry.totalLevels !== null
                      ? `${entry.completedLevels} / ${entry.totalLevels}`
                      : `${entry.history.length} ${t('points.matches_label')}`}{' '}
                    · {isExpanded ? '▲' : '▼'}
                  </Text>
                </View>
                <View style={styles.scoreBox}>
                  <Text style={[styles.scoreValue, { color: entry.accentColor }]}>
                    {entry.bestScore}
                  </Text>
                  <Text style={[styles.scoreUnit, { color: mutedColor }]}>{t('common.best')}</Text>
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
                  style={[styles.historyContainer, { borderTopColor: borderColor }]}
                >
                  <Text style={[styles.historyTitle, { color: mutedColor }]}>
                    {t('points.history_title')}
                  </Text>
                  {entry.history.length === 0 ? (
                    <Text style={[styles.emptyHistory, { color: mutedColor }]}>
                      {t('points.no_matches')}
                    </Text>
                  ) : (
                    entry.history.map((match, idx) => (
                      <View
                        key={`${match.finishedAtIso}-${idx}`}
                        style={[styles.historyRow, { backgroundColor: innerBg }]}
                      >
                        <View style={styles.historyLeft}>
                          <Text style={[styles.historyScore, { color: textColor }]}>
                            {match.score} pts
                            {match.score === entry.bestScore && entry.bestScore > 0
                              ? '  ★'
                              : ''}
                          </Text>
                          <Text style={[styles.historyMeta, { color: mutedColor }]}>
                            {match.moves} mov · {match.linesCleared} lín
                            {match.maxStreak > 1 ? ` · racha x${match.maxStreak}` : ''}
                          </Text>
                        </View>
                        <Text style={[styles.historyTime, { color: mutedColor }]}>
                          {formatTime(match.finishedAtIso)}
                        </Text>
                      </View>
                    ))
                  )}
                </AnimatedFade>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
      </AnimatedFade>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  title: { fontSize: 20, fontWeight: '800' },
  navBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  navBtnText: { fontSize: 13, fontWeight: '600' },
  content: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 12,
  },
  profileCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 6,
  },
  profileName: { fontSize: 18, fontWeight: '700' },
  profileSub: { fontSize: 13 },
  signInBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: '#0891B2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  signInText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  modeCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderLeftWidth: 5,
    overflow: 'hidden',
  },
  modeHeader: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modeInfo: { gap: 4 },
  modeName: { fontSize: 16, fontWeight: '700' },
  modeSub: { fontSize: 12.5 },
  scoreBox: { alignItems: 'flex-end' },
  scoreValue: { fontSize: 24, fontWeight: '800' },
  scoreUnit: { fontSize: 11, fontWeight: '600' },
  historyContainer: {
    borderTopWidth: 1,
    padding: 14,
    gap: 8,
  },
  historyTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyHistory: { fontSize: 13, fontStyle: 'italic' },
  historyRow: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyLeft: { gap: 2 },
  historyScore: { fontSize: 14.5, fontWeight: '700' },
  historyMeta: { fontSize: 12 },
  historyTime: { fontSize: 12, fontWeight: '600' },
});
