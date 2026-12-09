import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { RoguelikePatternInfoDTO } from '../../application/dtos';
import {
  AnimatedFade,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useReducedMotion,
} from '../motion';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { MiniPatternDiagram } from './RelicSvgIcons';

type TranslateFn = (key: string, params?: Readonly<Record<string, string | number>>) => string;

interface RelicPatternsSheetProps {
  readonly patterns: readonly RoguelikePatternInfoDTO[];
  readonly accentColor: string;
  readonly theme: Theme;
  readonly t: TranslateFn;
  readonly onClose: () => void;
}

export function RelicPatternsSheet({
  patterns,
  accentColor,
  theme,
  t,
  onClose,
}: RelicPatternsSheetProps) {
  const cyanAccent = theme.modeAccents.cyan ?? theme.primary;
  const reduceMotion = useReducedMotion();

  return (
    <AnimatedFade
      triggerKey="relic-patterns-backdrop"
      animateOnMount
      fromOpacity={0}
      durationMs={MOTION_TIMINGS.modalBackdrop.durationMs}
      reduceMotion={reduceMotion}
      style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
    >
      <Pressable style={styles.backdropHit} onPress={onClose}>
        <AnimatedFade
          triggerKey="relic-patterns-sheet"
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
          <Text style={[TYPOGRAPHY.title2, { color: theme.textPrimary }]}>
            {t('relic.patterns_title')}
          </Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('relic.close')}
            hitSlop={8}
            style={[
              styles.closeBtn,
              { backgroundColor: theme.surface, borderColor: theme.borderDefault },
            ]}
          >
            <Text style={[styles.closeGlyph, { color: theme.textPrimary }]}>✕</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {patterns.map((pat) => (
            <View
              key={pat.key}
              style={[
                styles.row,
                { backgroundColor: theme.surface, borderColor: theme.borderDefault },
              ]}
            >
              <View style={[styles.diagram, { backgroundColor: theme.surfaceSubdued }]}>
                <MiniPatternDiagram patternKey={pat.key} accentColor={accentColor} />
              </View>
              <View style={styles.nameWrap}>
                <Text style={[styles.name, { color: theme.textPrimary }]}>{pat.name}</Text>
                <Text style={[styles.lvl, { color: accentColor }]}>
                  {t('relic.lvl_prefix', { n: pat.level })}
                </Text>
              </View>
              <Text style={styles.score}>
                <Text style={{ color: cyanAccent }}>{pat.baseChips}</Text>
                <Text style={{ color: theme.textTertiary }}> × </Text>
                <Text style={{ color: accentColor }}>{pat.baseMult}</Text>
              </Text>
            </View>
          ))}
        </ScrollView>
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
    zIndex: 50,
  },
  backdropHit: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetAnimWrap: {
    width: '100%',
    maxHeight: '76%',
  },
  sheet: {
    maxHeight: '100%',
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: BORDER_WIDTH.thin,
    padding: SPACING.s4,
    gap: SPACING.s3,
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
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeGlyph: {
    fontSize: TYPOGRAPHY.body.fontSize,
    fontWeight: '700',
  },
  list: {
    gap: SPACING.s2,
    paddingBottom: SPACING.s2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s3,
    paddingVertical: SPACING.s2,
    paddingHorizontal: SPACING.s3,
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
  },
  diagram: {
    width: 46,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s2,
  },
  name: {
    fontSize: TYPOGRAPHY.bodyMedium.fontSize,
    lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
    fontWeight: '700',
  },
  lvl: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  score: {
    fontSize: TYPOGRAPHY.bodyMedium.fontSize,
    lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
