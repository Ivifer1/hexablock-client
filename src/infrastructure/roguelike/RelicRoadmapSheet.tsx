import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { RoguelikeStageNodeDTO } from '../../application/dtos';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { AppButton } from '../ui';
import { RelicVectorIcon } from './RelicSvgIcons';

interface RelicRoadmapSheetProps {
  readonly ante: number;
  readonly stages: readonly RoguelikeStageNodeDTO[];
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onClose: () => void;
}

const STATUS_LABELS: Readonly<Record<RoguelikeStageNodeDTO['status'], string>> = {
  COMPLETED: 'COMPLETADA',
  CURRENT: 'EN CURSO',
  UPCOMING: 'SIGUIENTE',
};

export function RelicRoadmapSheet({
  ante,
  stages,
  accentColor,
  theme,
  isDark,
  onClose,
}: RelicRoadmapSheetProps) {
  return (
    <Pressable
      style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
      onPress={onClose}
    >
      <Pressable
        style={[
          styles.sheet,
          { backgroundColor: theme.bg, borderColor: theme.borderStrong },
        ]}
        onPress={(e) => e.stopPropagation()}
      >
        <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

        <View style={styles.header}>
          <View>
            <Text style={[TYPOGRAPHY.title2, { color: theme.textPrimary }]}>
              Mapa del Nivel {ante}
            </Text>
            <Text style={[TYPOGRAPHY.caption, { color: theme.textSecondary }]}>
              Supera las 3 rondas para avanzar al Nivel {ante + 1}
            </Text>
          </View>
          <View
            style={[
              styles.anteBadge,
              { backgroundColor: `${accentColor}1E`, borderColor: accentColor },
            ]}
          >
            <Text style={[styles.anteText, { color: accentColor }]}>NIVEL {ante}</Text>
          </View>
        </View>

        <View style={styles.timeline}>
          {stages.map((node, index) => {
            const isCurrent = node.status === 'CURRENT';
            const isDone = node.status === 'COMPLETED';
            const nodeColor = isDone
              ? theme.success
              : node.isBoss
                ? theme.danger
                : isCurrent
                  ? accentColor
                  : theme.borderStrong;

            return (
              <View key={node.tag} style={styles.stepRow}>
                <View style={styles.rail}>
                  <View
                    style={[
                      styles.nodeDot,
                      {
                        backgroundColor: isDone || isCurrent ? nodeColor : theme.surface,
                        borderColor: nodeColor,
                      },
                    ]}
                  >
                    {node.isBoss ? (
                      <RelicVectorIcon
                        iconKey="crown"
                        color={isDone || isCurrent ? '#FFFFFF' : theme.danger}
                        size={14}
                      />
                    ) : (
                      <Text
                        style={[
                          styles.nodeNum,
                          { color: isDone || isCurrent ? '#FFFFFF' : theme.textSecondary },
                        ]}
                      >
                        {isDone ? '✓' : String(node.roundInAnte)}
                      </Text>
                    )}
                  </View>
                  {index < stages.length - 1 ? (
                    <View
                      style={[
                        styles.connector,
                        { backgroundColor: isDone ? theme.success : theme.borderDefault },
                      ]}
                    />
                  ) : null}
                </View>

                <View
                  style={[
                    styles.stageCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isCurrent
                        ? nodeColor
                        : node.isBoss
                          ? `${theme.danger}55`
                          : theme.borderDefault,
                    },
                  ]}
                >
                  <View style={styles.stageCardTop}>
                    <Text style={[styles.stageName, { color: theme.textPrimary }]}>
                      {node.name}
                    </Text>
                    <Text style={[styles.statusTag, { color: nodeColor }]}>
                      {STATUS_LABELS[node.status]}
                    </Text>
                  </View>
                  <Text style={[styles.targetText, { color: theme.textSecondary }]}>
                    Objetivo: {node.targetScore} pts
                  </Text>
                  {node.bossRule ? (
                    <Text style={[styles.bossRule, { color: theme.danger }]}>
                      Regla de Jefe: {node.bossRule}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        <AppButton
          label="Continuar"
          size="m"
          variant="primary"
          fullWidth
          theme={theme}
          isDark={isDark}
          onPress={onClose}
        />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    inset: 0,
    justifyContent: 'flex-end',
    zIndex: 55,
  },
  sheet: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: BORDER_WIDTH.thin,
    padding: SPACING.s4,
    gap: SPACING.s4,
  },
  handle: { width: 40, height: 4, borderRadius: RADIUS.full, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  anteBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
  },
  anteText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  timeline: { gap: 2 },
  stepRow: { flexDirection: 'row', gap: SPACING.s3 },
  rail: { alignItems: 'center', width: 32 },
  nodeDot: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeNum: { fontSize: 12, fontWeight: '800' },
  connector: { width: 2, flex: 1, minHeight: 22, marginVertical: 2 },
  stageCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: 12,
    marginBottom: 10,
    gap: 3,
  },
  stageCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stageName: { fontSize: 14, fontWeight: '800' },
  statusTag: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  targetText: { fontSize: 12, fontWeight: '600' },
  bossRule: { fontSize: 11, fontWeight: '700', marginTop: 2 },
});
