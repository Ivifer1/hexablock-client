import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { RoguelikeStageNodeDTO } from '../../application/dtos';
import {
  AnimatedFade,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useReducedMotion,
} from '../motion';
import {
  blendHex,
  BORDER_WIDTH,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton } from '../ui';
import { RelicVectorIcon } from './RelicSvgIcons';

type TranslateFn = (key: string, params?: Readonly<Record<string, string | number>>) => string;

interface RelicRoadmapSheetProps {
  readonly ante: number;
  readonly stages: readonly RoguelikeStageNodeDTO[];
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly t: TranslateFn;
  readonly onClose: () => void;
}

const STATUS_KEYS: Readonly<Record<RoguelikeStageNodeDTO['status'], string>> = {
  COMPLETED: 'relic.stage_completed',
  CURRENT: 'relic.stage_current',
  UPCOMING: 'relic.stage_upcoming',
};

export function RelicRoadmapSheet({
  ante,
  stages,
  accentColor,
  theme,
  isDark,
  t,
  onClose,
}: RelicRoadmapSheetProps) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatedFade
      triggerKey={`relic-roadmap-backdrop-${ante}`}
      animateOnMount
      fromOpacity={0}
      durationMs={MOTION_TIMINGS.modalBackdrop.durationMs}
      reduceMotion={reduceMotion}
      style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
    >
      <Pressable style={styles.backdropHit} onPress={onClose}>
        <AnimatedFade
          triggerKey={`relic-roadmap-sheet-${ante}`}
          animateOnMount
          fromOpacity={0}
          fromTranslateY={36}
          spring={MOTION_SPRINGS.modal}
          durationMs={MOTION_TIMINGS.modalFade.durationMs}
          reduceMotion={reduceMotion}
          style={styles.sheetAnimWrap}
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
          <View style={styles.headerText}>
            <Text style={[TYPOGRAPHY.title2, { color: theme.textPrimary }]}>
              {t('relic.roadmap_title', { n: ante })}
            </Text>
            <Text style={[TYPOGRAPHY.caption, { color: theme.textSecondary }]}>
              {t('relic.roadmap_subtitle', { n: ante + 1 })}
            </Text>
          </View>
          <View
            style={[
              styles.anteBadge,
              {
                backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.subtle),
                borderColor: accentColor,
              },
            ]}
          >
            <Text style={[styles.anteText, { color: accentColor }]}>
              {t('relic.level_label', { n: ante })}
            </Text>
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
                        color={isDone || isCurrent ? theme.primaryFg : theme.danger}
                        size={14}
                      />
                    ) : (
                      <Text
                        style={[
                          styles.nodeNum,
                          { color: isDone || isCurrent ? theme.primaryFg : theme.textSecondary },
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
                          ? blendHex(theme.borderDefault, theme.danger, TINT_RATIO.strong)
                          : theme.borderDefault,
                    },
                  ]}
                >
                  <View style={styles.stageCardTop}>
                    <Text style={[styles.stageName, { color: theme.textPrimary }]}>
                      {node.name}
                    </Text>
                    <Text style={[styles.statusTag, { color: nodeColor }]}>
                      {t(STATUS_KEYS[node.status])}
                    </Text>
                  </View>
                  <Text style={[styles.targetText, { color: theme.textSecondary }]}>
                    {t('relic.stage_target', { score: node.targetScore })}
                  </Text>
                  {node.bossRule ? (
                    <Text style={[styles.bossRule, { color: theme.danger }]}>
                      {t('relic.stage_boss_rule', { rule: node.bossRule })}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        <AppButton
          label={t('relic.continue')}
          size="m"
          variant="primary"
          fullWidth
          theme={theme}
          isDark={isDark}
          onPress={onClose}
        />
          </Pressable>
        </AnimatedFade>
      </Pressable>
    </AnimatedFade>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    inset: 0,
    zIndex: 55,
  },
  backdropHit: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetAnimWrap: {
    width: '100%',
  },
  sheet: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: BORDER_WIDTH.thin,
    padding: SPACING.s4,
    gap: SPACING.s4,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.s3,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  anteBadge: {
    paddingHorizontal: SPACING.s3,
    paddingVertical: SPACING.s1,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
  },
  anteText: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.overline,
  },
  timeline: {
    gap: 2,
  },
  stepRow: {
    flexDirection: 'row',
    gap: SPACING.s3,
  },
  rail: {
    alignItems: 'center',
    width: 32,
  },
  nodeDot: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thick,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeNum: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  connector: {
    width: BORDER_WIDTH.thick,
    flex: 1,
    minHeight: 22,
    marginVertical: 2,
  },
  stageCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s3,
    marginBottom: SPACING.s2,
    gap: SPACING.s1,
  },
  stageCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.s2,
  },
  stageName: {
    fontSize: TYPOGRAPHY.bodyMedium.fontSize,
    lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
    fontWeight: '700',
  },
  statusTag: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.overline,
  },
  targetText: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  bossRule: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '700',
  },
});
