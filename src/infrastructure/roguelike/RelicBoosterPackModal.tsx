import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Polygon, Rect } from 'react-native-svg';
import type {
  RoguelikeOpenedPackDTO,
  RoguelikeRelicDTO,
} from '../../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type IRoguelikePackController,
} from '../../application/ports';
import { useSoundEffects } from '../audio';
import { useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton } from '../ui';
import { MiniPatternDiagram, RelicEmblem } from './RelicSvgIcons';

type TranslateFn = (key: string, params?: Readonly<Record<string, string | number>>) => string;

interface RelicBoosterPackModalProps {
  readonly openedPack: RoguelikeOpenedPackDTO;
  readonly equippedRelics: readonly RoguelikeRelicDTO[];
  readonly isRelicSlotsFull: boolean;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly t: TranslateFn;
  readonly packController: IRoguelikePackController;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const RARITY_RANK: Readonly<Record<string, number>> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

interface SparkleSpec {
  readonly id: string;
  readonly top: number;
  readonly side: 'left' | 'right';
  readonly offset: number;
  readonly size: number;
  readonly phase: 0 | 1;
}

const ALL_SPARKLES: readonly SparkleSpec[] = [
  { id: 'l1', top: -6, side: 'left', offset: -20, size: 14, phase: 0 },
  { id: 'r1', top: -4, side: 'right', offset: -20, size: 13, phase: 1 },
  { id: 'l2', top: 14, side: 'left', offset: -12, size: 9, phase: 1 },
  { id: 'r2', top: 15, side: 'right', offset: -12, size: 10, phase: 0 },
  { id: 'l3', top: -10, side: 'left', offset: -4, size: 8, phase: 1 },
  { id: 'r3', top: -10, side: 'right', offset: -4, size: 8, phase: 0 },
];

function SparkleStar({ color, size }: { readonly color: string; readonly size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 1.5L14.4 9.6L22.5 12L14.4 14.4L12 22.5L9.6 14.4L1.5 12L9.6 9.6L12 1.5Z"
        fill={color}
      />
    </Svg>
  );
}

interface PackRaritySparkleProfile {
  readonly color: string;
  readonly shadowColor: string;
  readonly shadowRadius: number;
  readonly sparkleCount: number;
  readonly minOpacity: number;
  readonly maxOpacity: number;
  readonly scalePeak: number;
}

function resolvePackSparkleProfile(
  openedPack: RoguelikeOpenedPackDTO,
  theme: Theme,
): PackRaritySparkleProfile {
  let highestRank = openedPack.packKind === 'RELIC_PACK' ? 2 : 1;
  for (const opt of openedPack.options) {
    if (opt.rarity) {
      highestRank = Math.max(highestRank, RARITY_RANK[opt.rarity] ?? 1);
    }
  }

  if (highestRank >= 4) {
    const gold = theme.modeAccents.amber ?? theme.warning;
    return {
      color: gold,
      shadowColor: gold,
      shadowRadius: 18,
      sparkleCount: 6,
      minOpacity: 0.45,
      maxOpacity: 1,
      scalePeak: 1.25,
    };
  }
  if (highestRank === 3) {
    const violet = theme.modeAccents.violet ?? theme.primary;
    return {
      color: violet,
      shadowColor: violet,
      shadowRadius: 13,
      sparkleCount: 5,
      minOpacity: 0.35,
      maxOpacity: 0.95,
      scalePeak: 1.18,
    };
  }
  if (highestRank === 2) {
    const cyan = theme.modeAccents.cyan ?? theme.primary;
    return {
      color: cyan,
      shadowColor: cyan,
      shadowRadius: 10,
      sparkleCount: 4,
      minOpacity: 0.3,
      maxOpacity: 0.85,
      scalePeak: 1.12,
    };
  }
  const softViolet = theme.modeAccents.violet ?? theme.primary;
  return {
    color: theme.textPrimary,
    shadowColor: softViolet,
    shadowRadius: 7,
    sparkleCount: 2,
    minOpacity: 0.25,
    maxOpacity: 0.72,
    scalePeak: 1.08,
  };
}

export function RelicBoosterPackModal({
  openedPack,
  equippedRelics,
  isRelicSlotsFull,
  accentColor,
  theme,
  isDark,
  t,
  packController,
}: RelicBoosterPackModalProps) {
  const reduceMotion = useReducedMotion();
  const sfx = useSoundEffects();
  const [pickingSwapOption, setPickingSwapOption] = useState<number | null>(null);
  const [phase, setPhase] = useState<'TEARING' | 'REVEALED'>(
    reduceMotion ? 'REVEALED' : 'TEARING',
  );

  const [packShake] = useState(() => new Animated.Value(0));
  const [packScale] = useState(() => new Animated.Value(0.85));
  const [flapY] = useState(() => new Animated.Value(0));
  const [flapOpacity] = useState(() => new Animated.Value(1));
  const [bodyY] = useState(() => new Animated.Value(0));
  const [bodyOpacity] = useState(() => new Animated.Value(1));
  const [sparkleA] = useState(() => new Animated.Value(1));
  const [sparkleB] = useState(() => new Animated.Value(0.4));
  const [cardAnims] = useState(() =>
    [0, 1, 2].map(() => ({
      y: new Animated.Value(reduceMotion ? 0 : 80),
      scale: new Animated.Value(reduceMotion ? 1 : 0.6),
      opacity: new Animated.Value(reduceMotion ? 1 : 0),
    })),
  );

  const packColor =
    openedPack.packKind === 'PATTERN_PACK'
      ? (theme.modeAccents.violet ?? theme.primary)
      : (theme.modeAccents.amber ?? theme.warning);
  const sparkleProfile = resolvePackSparkleProfile(openedPack, theme);
  const visibleSparkles = ALL_SPARKLES.slice(0, sparkleProfile.sparkleCount);

  useEffect(() => {
    if (reduceMotion) {
      sfx.playSfx(STANDARD_SOUND_EFFECTS.COMBO);
      cardAnims.forEach((anim) => {
        anim.y.setValue(0);
        anim.scale.setValue(1);
        anim.opacity.setValue(1);
      });
      return undefined;
    }

    sfx.playSfx(STANDARD_SOUND_EFFECTS.TRAY_REFILL);

    const tearSeq = Animated.sequence([
      Animated.spring(packScale, {
        toValue: 1.05,
        stiffness: 220,
        damping: 12,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.sequence([
        Animated.timing(packShake, { toValue: -7, duration: 65, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(packShake, { toValue: 7, duration: 65, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(packShake, { toValue: -5, duration: 60, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(packShake, { toValue: 5, duration: 60, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(packShake, { toValue: 0, duration: 50, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
      Animated.parallel([
        Animated.timing(flapY, { toValue: -95, duration: 320, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(flapOpacity, { toValue: 0, duration: 280, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(bodyY, { toValue: 55, duration: 340, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(bodyOpacity, { toValue: 0, duration: 320, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    ]);

    tearSeq.start(() => {
      setPhase('REVEALED');
      sfx.playSfx(STANDARD_SOUND_EFFECTS.COMBO);
      const fanAnims = openedPack.options.map((_, idx) => {
        const anim = cardAnims[idx] ?? cardAnims[0];
        return Animated.parallel([
          Animated.spring(anim.y, {
            toValue: 0,
            stiffness: 170,
            damping: 14,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(anim.scale, {
            toValue: 1,
            stiffness: 180,
            damping: 13,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(anim.opacity, {
            toValue: 1,
            duration: 220,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]);
      });
      Animated.stagger(120, fanAnims).start();
    });

    const twinkleA = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleA, {
          toValue: sparkleProfile.minOpacity,
          duration: 750,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(sparkleA, {
          toValue: sparkleProfile.maxOpacity,
          duration: 750,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    const twinkleB = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleB, {
          toValue: sparkleProfile.maxOpacity,
          duration: 750,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(sparkleB, {
          toValue: sparkleProfile.minOpacity,
          duration: 750,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    twinkleA.start();
    twinkleB.start();
    return () => {
      twinkleA.stop();
      twinkleB.stop();
    };
  }, [
    bodyOpacity,
    bodyY,
    cardAnims,
    flapOpacity,
    flapY,
    openedPack.options,
    packScale,
    packShake,
    reduceMotion,
    sfx,
    sparkleA,
    sparkleB,
    sparkleProfile.maxOpacity,
    sparkleProfile.minOpacity,
  ]);

  const handleOptionPress = (optionIndex: number, isRelic: boolean) => {
    if (isRelic && isRelicSlotsFull) {
      sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
      setPickingSwapOption((prev) => (prev === optionIndex ? null : optionIndex));
      return;
    }
    sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
    packController.pickPackOption(optionIndex);
  };

  const effectivePhase = reduceMotion ? 'REVEALED' : phase;

  return (
    <View style={[styles.backdrop, { backgroundColor: theme.backdrop }]}>
      {effectivePhase === 'TEARING' ? (
        <Animated.View
          style={[
            styles.packStage,
            { transform: [{ scale: packScale }, { translateX: packShake }] },
          ]}
        >
          <Animated.View
            style={{
              opacity: flapOpacity,
              transform: [{ translateY: flapY }],
            }}
          >
            <Svg width={150} height={34} viewBox="0 0 150 34">
              <Path
                d="M6 34 L14 6 Q18 2 24 2 L126 2 Q132 2 136 6 L144 34 L132 28 L120 34 L108 28 L96 34 L84 28 L72 34 L60 28 L48 34 L36 28 L24 34 L12 28 Z"
                fill={packColor}
                stroke={theme.primaryFg}
                strokeWidth={2}
              />
            </Svg>
          </Animated.View>

          <Animated.View
            style={[
              styles.packBody,
              {
                opacity: bodyOpacity,
                transform: [{ translateY: bodyY }],
              },
            ]}
          >
            <Svg width={150} height={170} viewBox="0 0 150 170">
              <Rect
                x={6}
                y={0}
                width={138}
                height={164}
                rx={14}
                fill={packColor}
                stroke={theme.primaryFg}
                strokeWidth={2.4}
              />
              <Polygon
                points="75,38 112,60 112,104 75,126 38,104 38,60"
                fill={theme.primaryFg}
                fillOpacity={0.18}
                stroke={theme.primaryFg}
                strokeWidth={2}
              />
              <Polygon
                points="75,56 96,68 96,94 75,106 54,94 54,68"
                fill={theme.primaryFg}
                fillOpacity={0.35}
              />
            </Svg>
            <Text style={[styles.packLabel, { color: theme.primaryFg }]}>
              {openedPack.packName}
            </Text>
          </Animated.View>
        </Animated.View>
      ) : (
        <View
          style={[
            styles.modal,
            { backgroundColor: theme.bg, borderColor: theme.borderDefault },
          ]}
        >
          <Text style={[styles.tag, { color: theme.textSecondary }]}>
            {t('relic.pack_opened_tag')}
          </Text>

          {/* Pack Name with Rarity-Scaled Orbiting Sparkles */}
          <View style={styles.sparkleTitleWrap}>
            {visibleSparkles.map((sp) => {
              const animVal = sp.phase === 0 ? sparkleA : sparkleB;
              const starScale = animVal.interpolate({
                inputRange: [sparkleProfile.minOpacity, sparkleProfile.maxOpacity],
                outputRange: [0.78, sparkleProfile.scalePeak],
              });
              return (
                <Animated.View
                  key={sp.id}
                  pointerEvents="none"
                  style={[
                    styles.sparkleNode,
                    {
                      top: sp.top,
                      ...(sp.side === 'left' ? { left: sp.offset } : { right: sp.offset }),
                      opacity: reduceMotion ? sparkleProfile.maxOpacity * 0.8 : animVal,
                      transform: [{ scale: reduceMotion ? 1 : starScale }],
                    },
                  ]}
                >
                  <SparkleStar color={sparkleProfile.shadowColor} size={sp.size} />
                </Animated.View>
              );
            })}
            <Text style={[TYPOGRAPHY.title2, styles.glowTitle, { color: theme.textPrimary }]}>
              {openedPack.packName}
            </Text>
          </View>

          <Text
            style={[
              TYPOGRAPHY.caption,
              { color: theme.textSecondary, textAlign: 'center' },
            ]}
          >
            {t('relic.pack_choose_hint')}
          </Text>

          <View style={styles.optionsRow}>
            {openedPack.options.map((opt, idx) => {
              const anim = cardAnims[idx] ?? cardAnims[0];
              const isRelic = opt.kind === 'RELIC';
              const isSelectedForSwap = pickingSwapOption === opt.optionIndex;

              return (
                <Animated.View
                  key={`${opt.targetKey}-${opt.optionIndex}`}
                  style={[
                    styles.optionWrap,
                    {
                      opacity: anim.opacity,
                      transform: [{ translateY: anim.y }, { scale: anim.scale }],
                    },
                  ]}
                >
                  <Pressable
                    onPress={() => handleOptionPress(opt.optionIndex, isRelic)}
                    style={[
                      styles.optionCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor: isSelectedForSwap ? theme.primary : theme.borderDefault,
                      },
                    ]}
                  >
                    {isRelic ? (
                      <RelicEmblem
                        iconKey={opt.iconKey}
                        color={opt.accentColor}
                        size={46}
                      />
                    ) : (
                      <View
                        style={[
                          styles.diagramBox,
                          { backgroundColor: theme.surfaceSubdued },
                        ]}
                      >
                        <MiniPatternDiagram
                          patternKey={opt.iconKey}
                          accentColor={accentColor}
                        />
                      </View>
                    )}
                    <Text
                      style={[styles.optName, { color: theme.textPrimary }]}
                      numberOfLines={1}
                    >
                      {opt.name}
                    </Text>
                    <Text
                      style={[styles.optDesc, { color: theme.textSecondary }]}
                      numberOfLines={3}
                    >
                      {opt.description}
                    </Text>
                    <View style={[styles.pickPill, { backgroundColor: packColor }]}>
                      <Text style={[styles.pickText, { color: theme.primaryFg }]}>
                        {isRelic && isRelicSlotsFull
                          ? t('relic.pack_swap')
                          : t('relic.pack_pick')}
                      </Text>
                    </View>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>

          {pickingSwapOption !== null ? (
            <View style={styles.swapSection}>
              <Text style={[styles.swapLabel, { color: theme.textSecondary }]}>
                {t('relic.pack_slots_full')}
              </Text>
              <View style={styles.swapRow}>
                {equippedRelics.map((relic) => (
                  <Pressable
                    key={`${relic.id}-${relic.slotIndex}`}
                    onPress={() => {
                      sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
                      packController.pickPackOption(pickingSwapOption, relic.slotIndex);
                    }}
                    style={[
                      styles.swapSlot,
                      { backgroundColor: theme.surface, borderColor: theme.borderDefault },
                    ]}
                  >
                    <RelicEmblem
                      iconKey={relic.iconKey}
                      color={relic.accentColor}
                      size={28}
                    />
                    <Text
                      style={[styles.swapName, { color: theme.textPrimary }]}
                      numberOfLines={1}
                    >
                      {relic.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <AppButton
            label={t('relic.pack_skip')}
            size="m"
            variant="secondary"
            fullWidth
            theme={theme}
            isDark={isDark}
            onPress={() => {
              sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
              packController.skipPack();
            }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.s4,
    zIndex: 60,
  },
  packStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  packBody: {
    alignItems: 'center',
    marginTop: -SPACING.s1,
  },
  packLabel: {
    position: 'absolute',
    bottom: 18,
    fontSize: TYPOGRAPHY.caption.fontSize,
    fontWeight: '800',
    letterSpacing: LETTER_SPACING.overline,
  },
  modal: {
    width: '100%',
    maxWidth: 380,
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s4,
    alignItems: 'center',
    gap: SPACING.s3,
  },
  tag: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    letterSpacing: LETTER_SPACING.wide,
  },
  sparkleTitleWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.s3,
    overflow: 'visible',
  },
  sparkleNode: {
    position: 'absolute',
  },
  glowTitle: {
    textAlign: 'center',
    fontWeight: '800',
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: SPACING.s2,
    width: '100%',
    marginVertical: SPACING.s1,
  },
  optionWrap: {
    flex: 1,
  },
  optionCard: {
    width: '100%',
    minHeight: 164,
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s2,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.s2,
  },
  diagramBox: {
    width: 50,
    height: 44,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optName: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '700',
    textAlign: 'center',
  },
  optDesc: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    textAlign: 'center',
    minHeight: 36,
  },
  pickPill: {
    width: '100%',
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    alignItems: 'center',
  },
  pickText: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    fontWeight: '700',
  },
  swapSection: {
    width: '100%',
    gap: SPACING.s2,
  },
  swapLabel: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: TYPOGRAPHY.overline.fontWeight,
    textAlign: 'center',
    letterSpacing: LETTER_SPACING.overline,
  },
  swapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.s2,
    justifyContent: 'center',
  },
  swapSlot: {
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s2,
    alignItems: 'center',
    width: '30%',
    gap: 2,
  },
  swapName: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    fontWeight: '700',
  },
});
