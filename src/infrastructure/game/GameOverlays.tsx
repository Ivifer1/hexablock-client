import { Pressable, StyleSheet, Text, View } from 'react-native';

interface PauseOverlayProps {
  readonly title: string;
  readonly resumeLabel: string;
  readonly restartLabel: string;
  readonly exitLabel: string;
  readonly accentColor: string;
  readonly isDark: boolean;
  readonly onResume: () => void;
  readonly onRestart: () => void;
  readonly onExit: () => void;
}

export function PauseOverlay({
  title,
  resumeLabel,
  restartLabel,
  exitLabel,
  accentColor,
  isDark,
  onResume,
  onRestart,
  onExit,
}: PauseOverlayProps) {
  const cardBg = isDark ? '#1E293B' : '#FFFFFF';
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const secondaryBg = isDark ? '#334155' : '#E2E8F0';

  return (
    <View style={styles.backdrop}>
      <View style={[styles.card, { backgroundColor: cardBg }]}>
        <Text style={[styles.title, { color: textColor }]}>{title}</Text>
        <Pressable style={[styles.primaryBtn, { backgroundColor: accentColor }]} onPress={onResume}>
          <Text style={styles.primaryText}>{resumeLabel}</Text>
        </Pressable>
        <Pressable style={[styles.secondaryBtn, { backgroundColor: secondaryBg }]} onPress={onRestart}>
          <Text style={[styles.secondaryText, { color: textColor }]}>{restartLabel}</Text>
        </Pressable>
        <Pressable style={styles.linkBtn} onPress={onExit}>
          <Text style={[styles.linkText, { color: accentColor }]}>{exitLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

interface DefeatOverlayProps {
  readonly title: string;
  readonly reason: string;
  readonly scoreLabel: string;
  readonly bestLabel: string;
  readonly newBestLabel: string;
  readonly retryLabel: string;
  readonly homeLabel: string;
  readonly score: number;
  readonly bestScore: number;
  readonly isNewBest: boolean;
  readonly accentColor: string;
  readonly isDark: boolean;
  readonly onRetry: () => void;
  readonly onHome: () => void;
}

export function DefeatOverlay({
  title,
  reason,
  scoreLabel,
  bestLabel,
  newBestLabel,
  retryLabel,
  homeLabel,
  score,
  bestScore,
  isNewBest,
  accentColor,
  isDark,
  onRetry,
  onHome,
}: DefeatOverlayProps) {
  const cardBg = isDark ? '#1E293B' : '#FFFFFF';
  const textColor = isDark ? '#F8FAFC' : '#0F172A';
  const mutedColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <View style={styles.backdrop}>
      <View style={[styles.card, { backgroundColor: cardBg }]}>
        <Text style={[styles.title, { color: textColor }]}>{title}</Text>
        <Text style={[styles.reason, { color: mutedColor }]}>{reason}</Text>
        {isNewBest ? (
          <View style={[styles.badge, { backgroundColor: accentColor }]}>
            <Text style={styles.badgeText}>{newBestLabel}</Text>
          </View>
        ) : null}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={[styles.statLabel, { color: mutedColor }]}>{scoreLabel}</Text>
            <Text style={[styles.statValue, { color: textColor }]}>{score}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statLabel, { color: mutedColor }]}>{bestLabel}</Text>
            <Text style={[styles.statValue, { color: textColor }]}>{bestScore}</Text>
          </View>
        </View>
        <Pressable style={[styles.primaryBtn, { backgroundColor: accentColor }]} onPress={onRetry}>
          <Text style={styles.primaryText}>{retryLabel}</Text>
        </Pressable>
        <Pressable style={styles.linkBtn} onPress={onHome}>
          <Text style={[styles.linkText, { color: accentColor }]}>{homeLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  title: { fontSize: 22, fontWeight: '700' },
  reason: { fontSize: 14, textAlign: 'center' },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  badgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 24, marginVertical: 8 },
  statBox: { alignItems: 'center' },
  statLabel: { fontSize: 12, fontWeight: '600' },
  statValue: { fontSize: 24, fontWeight: '800' },
  primaryBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  secondaryBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  secondaryText: { fontSize: 15, fontWeight: '600' },
  linkBtn: { paddingVertical: 8 },
  linkText: { fontSize: 15, fontWeight: '600' },
});
