import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type {
  RoguelikeLastHandDTO,
  RoguelikeRelicDTO,
} from '../../application/dtos';
import { STANDARD_SOUND_EFFECTS } from '../../application/ports';
import { UI_SOUND_EFFECTS, useSoundEffects } from '../audio';
import { MOTION_TIMINGS, useReducedMotion } from '../motion';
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
import { MiniPatternDiagram, RelicEmblem, resolveRelicAccentColor } from './RelicSvgIcons';

type TranslateFn = (key: string, params?: Readonly<Record<string, string | number>>) => string;

interface RelicScoreOverlayProps {
  readonly hand: RoguelikeLastHandDTO;
  readonly patternKey: string;
  readonly initialChips: number;
  readonly initialMult: number;
  readonly relics: readonly RoguelikeRelicDTO[];
  readonly accentColor: string;
  readonly theme: Theme;
  readonly t: TranslateFn;
  readonly onFinish: () => void;
}

interface ActiveRelicBanner {
  readonly name: string;
  readonly iconKey: string;
  readonly accentColor: string;
  readonly label: string;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const STEP_MS = 720;

export function RelicScoreOverlay({
  hand,
  patternKey,
  initialChips,
  initialMult,
  relics,
  accentColor,
  theme,
  t,
  onFinish,
}: RelicScoreOverlayProps) {
  const reduceMotion = useReducedMotion();
  const sfx = useSoundEffects();
  const cyanAccent = theme.modeAccents.cyan ?? theme.primary;
  const [chips, setChips] = useState(reduceMotion ? hand.finalChips : initialChips);
  const [mult, setMult] = useState(reduceMotion ? hand.finalMult : initialMult);
  const [stepCaption, setStepCaption] = useState(
    reduceMotion ? t('relic.score_final') : t('relic.score_pattern_formed'),
  );
  const [activeRelic, setActiveRelic] = useState<ActiveRelicBanner | null>(null);
  const [showTotal, setShowTotal] = useState(reduceMotion);

  const [cardScale] = useState(() => new Animated.Value(reduceMotion ? 1 : 0.85));
  const [cardOpacity] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [numScale] = useState(() => new Animated.Value(1));
  const [totalScale] = useState(() => new Animated.Value(reduceMotion ? 1 : 0.7));
  const isDismissingRef = useRef(false);

  const dismissOverlay = useCallback(() => {
    if (isDismissingRef.current) return;
    isDismissingRef.current = true;
    if (reduceMotion) {
      onFinish();
      return;
    }
    Animated.parallel([
      Animated.timing(cardOpacity, {
        toValue: 0,
        duration: MOTION_TIMINGS.modalExit.durationMs,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(cardScale, {
        toValue: 0.94,
        duration: MOTION_TIMINGS.modalExit.durationMs,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(() => {
      onFinish();
    });
  }, [cardOpacity, cardScale, onFinish, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) {
      sfx.playSfx(STANDARD_SOUND_EFFECTS.CLEAR);
      const autoClose = setTimeout(() => dismissOverlay(), 1100);
      return () => clearTimeout(autoClose);
    }

    const enterAnim = Animated.parallel([
      Animated.spring(cardScale, {
        toValue: 1,
        stiffness: 200,
        damping: 16,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    enterAnim.start();

    const popNums = () => {
      numScale.setValue(1.18);
      Animated.spring(numScale, {
        toValue: 1,
        stiffness: 210,
        damping: 13,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    };

    const relicById = new Map(relics.map((r) => [r.id, r]));
    const relicSteps = hand.steps.filter((s) => s.kind === 'RELIC');
    const timers: ReturnType<typeof setTimeout>[] = [];

    timers.push(
      setTimeout(() => {
        setChips(hand.baseChips);
        setMult(hand.baseMult);
        setStepCaption(t('relic.score_tiles_added'));
        sfx.playSfx(STANDARD_SOUND_EFFECTS.CLEAR);
        popNums();
      }, 480),
    );

    relicSteps.forEach((step, idx) => {
      timers.push(
        setTimeout(() => {
          const r = relicById.get(step.sourceId);
          setActiveRelic({
            name: r?.name ?? 'Relic',
            iconKey: r?.iconKey ?? 'prism',
            accentColor: r ? resolveRelicAccentColor(r.accentColor) : accentColor,
            label: step.label,
          });
          setStepCaption(t('relic.score_relic_triggered', { name: r?.name ?? 'Relic' }));
          setChips(step.chipsAfter);
          setMult(step.multAfter);
          const relicCue =
            idx === 0
              ? STANDARD_SOUND_EFFECTS.COMBO
              : idx === 1
                ? UI_SOUND_EFFECTS.COMBO_SUPER
                : UI_SOUND_EFFECTS.COMBO_MEGA;
          sfx.playSfx(relicCue);
          popNums();
        }, 480 + (idx + 1) * STEP_MS),
      );
    });

    const totalDelay = 480 + (relicSteps.length + 1) * STEP_MS;
    timers.push(
      setTimeout(() => {
        setActiveRelic(null);
        setChips(hand.finalChips);
        setMult(hand.finalMult);
        setStepCaption(t('relic.score_final'));
        setShowTotal(true);
        sfx.playSfx(
          relicSteps.length >= 2
            ? UI_SOUND_EFFECTS.COMBO_MEGA
            : STANDARD_SOUND_EFFECTS.UI_CONFIRM,
        );
        totalScale.setValue(0.75);
        Animated.spring(totalScale, {
          toValue: 1,
          stiffness: 190,
          damping: 13,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
      }, totalDelay),
    );

    timers.push(
      setTimeout(() => {
        dismissOverlay();
      }, totalDelay + 1150),
    );

    return () => {
      enterAnim.stop();
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [
    accentColor,
    cardOpacity,
    cardScale,
    dismissOverlay,
    hand,
    numScale,
    reduceMotion,
    relics,
    sfx,
    t,
    totalScale,
  ]);

  return (
    <Pressable
      style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
      onPress={() => {
        sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
        dismissOverlay();
      }}
    >
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: showTotal ? theme.success : theme.borderStrong,
            opacity: cardOpacity,
            transform: [{ scale: cardScale }],
          },
        ]}
      >
        <View style={styles.topHeader}>
          <View style={[styles.diagramBox, { backgroundColor: theme.surfaceSubdued }]}>
            <MiniPatternDiagram patternKey={patternKey} accentColor={accentColor} />
          </View>
          <View style={styles.titleWrap}>
            <Text style={[styles.overline, { color: accentColor }]}>
              {stepCaption.toUpperCase()}
            </Text>
            <Text style={[TYPOGRAPHY.title2, { color: theme.textPrimary }]}>
              {hand.patternName}{' '}
              <Text style={[styles.lvlText, { color: theme.textSecondary }]}>
                {t('relic.lvl_prefix', { n: hand.patternLevel })}
              </Text>
            </Text>
          </View>
        </View>

        <Animated.View
          style={[styles.formulaRow, { transform: [{ scale: numScale }] }]}
        >
          <View
            style={[
              styles.bigPill,
              { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderDefault },
            ]}
          >
            <Text style={[styles.pillLabel, { color: theme.textSecondary }]}>
              {t('relic.score_base')}
            </Text>
            <Text style={[styles.pillValue, { color: cyanAccent }]}>{chips}</Text>
          </View>
          <Text style={[styles.timesSign, { color: theme.textTertiary }]}>×</Text>
          <View
            style={[
              styles.bigPill,
              { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderDefault },
            ]}
          >
            <Text style={[styles.pillLabel, { color: theme.textSecondary }]}>
              {t('relic.score_mult')}
            </Text>
            <Text style={[styles.pillValue, { color: accentColor }]}>{mult}</Text>
          </View>
        </Animated.View>

        <View style={styles.stageArea}>
          {showTotal ? (
            <Animated.View
              style={[
                styles.totalBanner,
                {
                  backgroundColor: blendHex(theme.surface, theme.success, TINT_RATIO.subtle),
                  borderColor: theme.success,
                  transform: [{ scale: totalScale }],
                },
              ]}
            >
              <Text style={[styles.totalText, { color: theme.success }]}>
                +{hand.totalPoints} PTS
              </Text>
            </Animated.View>
          ) : activeRelic ? (
            <View
              style={[
                styles.relicRow,
                {
                  backgroundColor: theme.surfaceSubdued,
                  borderColor: activeRelic.accentColor,
                },
              ]}
            >
              <RelicEmblem
                iconKey={activeRelic.iconKey}
                color={activeRelic.accentColor}
                size={40}
              />
              <View style={styles.relicInfo}>
                <Text style={[styles.relicName, { color: theme.textPrimary }]}>
                  {activeRelic.name}
                </Text>
                <Text style={[styles.relicBonus, { color: theme.warning }]}>
                  {activeRelic.label}
                </Text>
              </View>
            </View>
          ) : (
            <Text style={[TYPOGRAPHY.caption, { color: theme.textSecondary }]}>
              {t('relic.score_calculating')}
            </Text>
          )}
        </View>

        <Text style={[styles.skipHint, { color: theme.textTertiary }]}>
          {t('relic.score_tap_continue')}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.s5,
    zIndex: 68,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s5,
    alignItems: 'center',
    gap: SPACING.s4,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s3,
    width: '100%',
  },
  diagramBox: {
    width: 54,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
  },
  overline: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.overline,
  },
  lvlText: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    fontWeight: '600',
  },
  formulaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s3,
    width: '100%',
  },
  bigPill: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
    paddingVertical: SPACING.s2,
    alignItems: 'center',
  },
  pillLabel: {
    opacity: 0.85,
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.overline,
  },
  pillValue: {
    fontSize: TYPOGRAPHY.title1.fontSize,
    lineHeight: TYPOGRAPHY.title1.lineHeight,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  timesSign: {
    fontSize: TYPOGRAPHY.title1.fontSize,
    fontWeight: '800',
  },
  stageArea: {
    width: '100%',
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  relicRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s3,
    padding: SPACING.s2,
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
  },
  relicInfo: {
    flex: 1,
  },
  relicName: {
    fontSize: TYPOGRAPHY.bodyMedium.fontSize,
    lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
    fontWeight: '700',
  },
  relicBonus: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '800',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  totalBanner: {
    width: '100%',
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thick,
    paddingVertical: SPACING.s2,
    alignItems: 'center',
  },
  totalText: {
    fontSize: TYPOGRAPHY.title1.fontSize,
    lineHeight: TYPOGRAPHY.title1.lineHeight,
    fontWeight: '800',
    letterSpacing: LETTER_SPACING.overline,
    fontVariant: ['tabular-nums'],
  },
  skipHint: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '500',
  },
});
