import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type {
  RoguelikeRelicDTO,
  RoguelikeStageNodeDTO,
} from '../../application/dtos';
import { AnimatedScale, MOTION_SPRINGS, useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  COMPONENT_SIZE,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { RelicEmblem, RelicVectorIcon } from './RelicSvgIcons';

export interface RelicLevelStepperProps {
  readonly label: string;
  readonly accessibilityLabel: string;
  readonly anteStages: readonly RoguelikeStageNodeDTO[];
  readonly isBoss: boolean;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly onPress: () => void;
}

/**
 * Clean, borderless inline level & stage stepper rendered inside GameScreenLayout.metricsHeader.
 * Tapping opens RelicRoadmapSheet.
 */
export function RelicLevelStepper({
  label,
  accessibilityLabel,
  anteStages,
  isBoss,
  accentColor,
  theme,
  onPress,
}: RelicLevelStepperProps) {
  const [pressed, setPressed] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <AnimatedScale
      scale={pressed ? 0.94 : 1}
      spring={MOTION_SPRINGS.snappy}
      reduceMotion={reduceMotion}
    >
      <Pressable
        onPress={onPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={[styles.stepperRow, pressed && styles.pressed]}
      >
      <Text
        style={[
          styles.stepperLabel,
          { color: isBoss ? theme.danger : theme.textSecondary },
        ]}
      >
        {label}
      </Text>
      <View style={styles.nodesRow}>
        {anteStages.map((node, idx) => {
          const isDone = node.status === 'COMPLETED';
          const isCurrent = node.status === 'CURRENT';
          const dotColor = isDone
            ? theme.success
            : node.isBoss
              ? isCurrent
                ? theme.danger
                : theme.borderStrong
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
                    backgroundColor: isDone || isCurrent ? dotColor : 'transparent',
                    borderColor: dotColor,
                  },
                ]}
              >
                {node.isBoss ? (
                  <RelicVectorIcon
                    iconKey="crown"
                    color={isDone || isCurrent ? theme.primaryFg : theme.textSecondary}
                    size={12}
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
      <Text style={[styles.chevron, { color: theme.textTertiary }]}>›</Text>
      </Pressable>
    </AnimatedScale>
  );
}

export interface RelicMetricsFooterProps {
  readonly roundScore: number;
  readonly targetScore: number;
  readonly isBoss: boolean;
  readonly stageName: string;
  readonly bossRule: string | null;
  readonly relics: readonly RoguelikeRelicDTO[];
  readonly maxRelics: number;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly onInspectRelic: (relic: RoguelikeRelicDTO) => void;
}

function AnimatedRelicSlot({
  relic,
  theme,
  reduceMotion,
  onPress,
}: {
  readonly relic: RoguelikeRelicDTO;
  readonly theme: Theme;
  readonly reduceMotion: boolean;
  readonly onPress: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <AnimatedScale
      scale={pressed ? 0.88 : 1}
      spring={MOTION_SPRINGS.snappy}
      reduceMotion={reduceMotion}
    >
      <Pressable
        onPress={onPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        accessibilityRole="button"
        accessibilityLabel={relic.name}
        style={[
          styles.relicSlot,
          {
            backgroundColor: theme.surface,
            borderColor: theme.borderDefault,
          },
          pressed && styles.pressed,
        ]}
      >
        <RelicEmblem iconKey={relic.iconKey} color={relic.accentColor} size={26} />
      </Pressable>
    </AnimatedScale>
  );
}

/**
 * Minimalist progress hairline, optional boss rule line, and centered 5-slot relic strip
 * rendered inside GameScreenLayout.metricsFooter.
 */
export function RelicMetricsFooter({
  roundScore,
  targetScore,
  isBoss,
  stageName,
  bossRule,
  relics,
  maxRelics,
  accentColor,
  theme,
  onInspectRelic,
}: RelicMetricsFooterProps) {
  const reduceMotion = useReducedMotion();
  const progressPct = Math.min(
    100,
    Math.round((roundScore / Math.max(1, targetScore)) * 100),
  );
  const barColor =
    roundScore >= targetScore ? theme.success : isBoss ? theme.danger : accentColor;

  return (
    <View style={styles.footerWrap}>
      <View style={[styles.progressTrack, { backgroundColor: theme.surfaceSubdued }]}>
        <View
          style={[
            styles.progressFill,
            { width: `${progressPct}%`, backgroundColor: barColor },
          ]}
        />
      </View>

      {isBoss && bossRule ? (
        <Text
          style={[styles.bossRuleLine, { color: theme.danger }]}
          numberOfLines={1}
        >
          {stageName} · {bossRule}
        </Text>
      ) : null}

      <View style={styles.relicStrip}>
        {Array.from({ length: maxRelics }).map((_, idx) => {
          const relic = relics[idx];
          if (!relic) {
            return (
              <View
                key={`empty-${idx}`}
                style={[
                  styles.relicSlot,
                  styles.relicEmpty,
                  {
                    backgroundColor: theme.surfaceSubdued,
                    borderColor: theme.borderStrong,
                  },
                ]}
              />
            );
          }
          return (
            <AnimatedRelicSlot
              key={`${relic.id}-${idx}`}
              relic={relic}
              theme={theme}
              reduceMotion={reduceMotion}
              onPress={() => onInspectRelic(relic)}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s3,
    paddingVertical: SPACING.s1,
  },
  pressed: {
    opacity: 0.65,
  },
  stepperLabel: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '700',
    letterSpacing: LETTER_SPACING.wide,
    textTransform: 'uppercase',
  },
  nodesRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nodePair: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniNode: {
    width: 12,
    height: 12,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thick,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBossNode: {
    width: 20,
    height: 20,
  },
  miniLine: {
    width: 18,
    height: BORDER_WIDTH.thick,
    marginHorizontal: 3,
  },
  chevron: {
    fontSize: TYPOGRAPHY.body.fontSize,
    fontWeight: '700',
    lineHeight: TYPOGRAPHY.body.lineHeight,
  },
  footerWrap: {
    width: '100%',
    alignItems: 'center',
    gap: SPACING.s2,
  },
  progressTrack: {
    width: '92%',
    height: COMPONENT_SIZE.progressTrackHeight,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  bossRuleLine: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '600',
    textAlign: 'center',
  },
  relicStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s2,
  },
  relicSlot: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  relicEmpty: {
    borderStyle: 'dashed',
    opacity: 0.4,
  },
});
