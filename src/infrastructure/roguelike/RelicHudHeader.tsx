import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { RoguelikeStageNodeDTO } from '../../application/dtos';
import { BORDER_WIDTH, RADIUS, SPACING, type Theme } from '../theme';
import { RelicVectorIcon } from './RelicSvgIcons';

interface RelicHudHeaderProps {
  readonly ante: number;
  readonly anteStages: readonly RoguelikeStageNodeDTO[];
  readonly stageName: string;
  readonly isBoss: boolean;
  readonly bossRule: string | null;
  readonly roundScore: number;
  readonly targetScore: number;
  readonly handsRemaining: number;
  readonly discardsRemaining: number;
  readonly coins: number;
  readonly accentColor: string;
  readonly scoreScale: Animated.Value;
  readonly theme: Theme;
  readonly onExitHome: () => void;
  readonly onOpenPatterns: () => void;
  readonly onOpenRoadmap: () => void;
}

export function RelicHudHeader({
  ante,
  anteStages,
  stageName,
  isBoss,
  bossRule,
  roundScore,
  targetScore,
  handsRemaining,
  discardsRemaining,
  coins,
  accentColor,
  scoreScale,
  theme,
  onExitHome,
  onOpenPatterns,
  onOpenRoadmap,
}: RelicHudHeaderProps) {
  const progressPct = Math.min(
    100,
    Math.round((roundScore / Math.max(1, targetScore)) * 100),
  );
  const barColor =
    roundScore >= targetScore ? theme.success : isBoss ? theme.danger : accentColor;

  return (
    <View style={styles.wrapper}>
      {/* Top Navigation & Inline Mini Roadmap */}
      <View style={styles.topRow}>
        <Pressable
          onPress={onExitHome}
          style={[
            styles.circleBtn,
            { backgroundColor: theme.surface, borderColor: theme.borderDefault },
          ]}
          accessibilityLabel="Volver al inicio"
        >
          <Text style={[styles.backArrow, { color: theme.textPrimary }]}>←</Text>
        </Pressable>

        {/* Tappable Ante Roadmap Pill */}
        <Pressable
          onPress={onOpenRoadmap}
          style={[
            styles.roadmapPill,
            {
              backgroundColor: theme.surface,
              borderColor: isBoss ? theme.danger : theme.borderDefault,
            },
          ]}
          accessibilityLabel="Abrir mapa del Nivel"
        >
          <Text
            style={[
              styles.anteLabel,
              { color: isBoss ? theme.danger : accentColor },
            ]}
          >
            NIVEL {ante}
          </Text>
          <View style={styles.nodesRow}>
            {anteStages.map((node, idx) => {
              const isDone = node.status === 'COMPLETED';
              const isCurrent = node.status === 'CURRENT';
              const dotColor = isDone
                ? theme.success
                : node.isBoss
                  ? theme.danger
                  : isCurrent
                    ? accentColor
                    : theme.borderStrong;

              return (
                <View key={node.tag} style={styles.nodePair}>
                  <View
                    style={[
                      styles.miniNode,
                      node.isBoss && styles.miniBossNode,
                      {
                        backgroundColor:
                          isDone || isCurrent ? dotColor : 'transparent',
                        borderColor: dotColor,
                      },
                    ]}
                  >
                    {node.isBoss ? (
                      <RelicVectorIcon
                        iconKey="crown"
                        color={isDone || isCurrent ? '#FFFFFF' : theme.danger}
                        size={10}
                      />
                    ) : null}
                  </View>
                  {idx < anteStages.length - 1 ? (
                    <View
                      style={[
                        styles.miniLine,
                        { backgroundColor: isDone ? theme.success : theme.borderDefault },
                      ]}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        </Pressable>

        <Pressable
          onPress={onOpenPatterns}
          style={[
            styles.circleBtn,
            { backgroundColor: theme.surface, borderColor: theme.borderDefault },
          ]}
          accessibilityLabel="Guía de patrones"
        >
          <RelicVectorIcon iconKey="scroll" color={theme.textPrimary} size={17} />
        </Pressable>
      </View>

      {/* Open Score & Stats Section (Not a cramped box!) */}
      <View style={styles.scoreSection}>
        <View style={styles.scoreHeadlineRow}>
          <View style={styles.stageTitleWrap}>
            <Text
              style={[
                styles.stageSubtitle,
                { color: isBoss ? theme.danger : theme.textSecondary },
              ]}
              numberOfLines={1}
            >
              {isBoss ? `JEFE · ${stageName}` : stageName}
            </Text>
            {bossRule ? (
              <Text
                style={[styles.bossRuleLine, { color: theme.danger }]}
                numberOfLines={1}
              >
                {bossRule}
              </Text>
            ) : null}
          </View>

          <Animated.View style={{ transform: [{ scale: scoreScale }] }}>
            <Text style={[styles.heroScore, { color: theme.textPrimary }]}>
              {roundScore}
              <Text style={[styles.heroTarget, { color: theme.textSecondary }]}>
                {' '}
                / {targetScore}
              </Text>
            </Text>
          </Animated.View>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: theme.surfaceSubdued }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${progressPct}%`, backgroundColor: barColor },
            ]}
          />
        </View>

        {/* Clean Tactile Metric Chips */}
        <View style={styles.metricsRow}>
          <View
            style={[
              styles.metricChip,
              { backgroundColor: theme.surface, borderColor: theme.borderDefault },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>Manos</Text>
            <Text style={[styles.metricVal, { color: '#0891B2' }]}>{handsRemaining}</Text>
          </View>

          <View
            style={[
              styles.metricChip,
              { backgroundColor: theme.surface, borderColor: theme.borderDefault },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
              Descartes
            </Text>
            <Text style={[styles.metricVal, { color: accentColor }]}>
              {discardsRemaining}
            </Text>
          </View>

          <View
            style={[
              styles.metricChip,
              { backgroundColor: theme.surface, borderColor: theme.borderDefault },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
              Hexcoin
            </Text>
            <Text style={[styles.metricVal, { color: theme.warning }]}>{coins}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: SPACING.s2 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.s2,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: { fontSize: 17, fontWeight: '800' },
  roadmapPill: {
    flex: 1,
    height: 38,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  anteLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  nodesRow: { flexDirection: 'row', alignItems: 'center' },
  nodePair: { flexDirection: 'row', alignItems: 'center' },
  miniNode: {
    width: 12,
    height: 12,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBossNode: { width: 18, height: 18 },
  miniLine: { width: 18, height: 2, marginHorizontal: 2 },
  scoreSection: { gap: 6, paddingHorizontal: 2 },
  scoreHeadlineRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  stageTitleWrap: { flex: 1 },
  stageSubtitle: { fontSize: 12, fontWeight: '800', letterSpacing: 0.3 },
  bossRuleLine: { fontSize: 10, fontWeight: '700', marginTop: 1 },
  heroScore: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  heroTarget: { fontSize: 13, fontWeight: '600' },
  progressTrack: { height: 10, borderRadius: RADIUS.full, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: RADIUS.full },
  metricsRow: { flexDirection: 'row', gap: SPACING.s2 },
  metricChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
  },
  metricLabel: { fontSize: 11, fontWeight: '600' },
  metricVal: { fontSize: 15, fontWeight: '800' },
});
