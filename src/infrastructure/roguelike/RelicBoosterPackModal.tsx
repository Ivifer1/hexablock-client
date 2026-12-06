import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Polygon, Rect } from 'react-native-svg';
import type {
  RoguelikeOpenedPackDTO,
  RoguelikeRelicDTO,
} from '../../application/dtos';
import type { IRoguelikePackController } from '../../application/ports';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { AppButton } from '../ui';
import { MiniPatternDiagram, RelicEmblem } from './RelicSvgIcons';

interface RelicBoosterPackModalProps {
  readonly openedPack: RoguelikeOpenedPackDTO;
  readonly equippedRelics: readonly RoguelikeRelicDTO[];
  readonly isRelicSlotsFull: boolean;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly packController: IRoguelikePackController;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function RelicBoosterPackModal({
  openedPack,
  equippedRelics,
  isRelicSlotsFull,
  accentColor,
  theme,
  isDark,
  packController,
}: RelicBoosterPackModalProps) {
  const [pickingSwapOption, setPickingSwapOption] = useState<number | null>(null);
  const [phase, setPhase] = useState<'TEARING' | 'REVEALED'>('TEARING');

  const [packShake] = useState(() => new Animated.Value(0));
  const [packScale] = useState(() => new Animated.Value(0.85));
  const [flapY] = useState(() => new Animated.Value(0));
  const [flapOpacity] = useState(() => new Animated.Value(1));
  const [bodyY] = useState(() => new Animated.Value(0));
  const [bodyOpacity] = useState(() => new Animated.Value(1));
  const [cardAnims] = useState(() =>
    [0, 1, 2].map(() => ({
      y: new Animated.Value(95),
      scale: new Animated.Value(0.45),
      opacity: new Animated.Value(0),
    })),
  );

  const packColor =
    openedPack.packKind === 'PATTERN_PACK' ? '#7C3AED' : '#D97706';

  useEffect(() => {
    // Phase 1: Pack shakes, tears top flap upward, body drops away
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
        Animated.timing(flapY, { toValue: -95, duration: 340, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(flapOpacity, { toValue: 0, duration: 300, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(bodyY, { toValue: 55, duration: 360, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(bodyOpacity, { toValue: 0, duration: 340, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    ]);

    tearSeq.start(() => {
      setPhase('REVEALED');
      // Phase 2: Cards fan out from inside the torn pack!
      const fanAnims = openedPack.options.map((_, idx) => {
        const anim = cardAnims[idx] ?? cardAnims[0];
        return Animated.parallel([
          Animated.spring(anim.y, {
            toValue: 0,
            stiffness: 170,
            damping: 13,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(anim.scale, {
            toValue: 1,
            stiffness: 180,
            damping: 12,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(anim.opacity, {
            toValue: 1,
            duration: 240,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]);
      });
      Animated.stagger(135, fanAnims).start();
    });
  }, [
    bodyOpacity,
    bodyY,
    cardAnims,
    flapOpacity,
    flapY,
    openedPack.options,
    packScale,
    packShake,
  ]);

  const handleOptionPress = (optionIndex: number, isRelic: boolean) => {
    if (isRelic && isRelicSlotsFull) {
      setPickingSwapOption((prev) => (prev === optionIndex ? null : optionIndex));
      return;
    }
    packController.pickPackOption(optionIndex);
  };

  return (
    <View style={[styles.backdrop, { backgroundColor: theme.backdrop }]}>
      {phase === 'TEARING' ? (
        <Animated.View
          style={[
            styles.packStage,
            { transform: [{ scale: packScale }, { translateX: packShake }] },
          ]}
        >
          {/* Tearable Top Flap of Booster Pack */}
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
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            </Svg>
          </Animated.View>

          {/* Booster Pack Foil Body */}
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
                stroke="#FFFFFF"
                strokeWidth={2.4}
              />
              <Polygon
                points="75,38 112,60 112,104 75,126 38,104 38,60"
                fill="#FFFFFF"
                fillOpacity={0.18}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
              <Polygon
                points="75,56 96,68 96,94 75,106 54,94 54,68"
                fill="#FFFFFF"
                fillOpacity={0.35}
              />
            </Svg>
            <Text style={styles.packLabel}>{openedPack.packName}</Text>
          </Animated.View>
        </Animated.View>
      ) : (
        <View
          style={[
            styles.modal,
            { backgroundColor: theme.bg, borderColor: packColor },
          ]}
        >
          <Text style={[styles.tag, { color: packColor }]}>PAQUETE ABIERTO</Text>
          <Text
            style={[TYPOGRAPHY.title2, { color: theme.textPrimary, textAlign: 'center' }]}
          >
            {openedPack.packName}
          </Text>
          <Text
            style={[
              TYPOGRAPHY.caption,
              { color: theme.textSecondary, textAlign: 'center' },
            ]}
          >
            Elige 1 carta para tu run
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
                        borderColor: isSelectedForSwap ? accentColor : theme.borderStrong,
                      },
                    ]}
                  >
                    {isRelic ? (
                      <RelicEmblem
                        iconKey={opt.iconKey}
                        color={opt.accentColor}
                        size={48}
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
                      <Text style={styles.pickText}>
                        {isRelic && isRelicSlotsFull ? 'Cambiar' : 'Elegir'}
                      </Text>
                    </View>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>

          {pickingSwapOption !== null ? (
            <View style={styles.swapSection}>
              <Text style={[styles.swapLabel, { color: accentColor }]}>
                RANURAS LLENAS · ELIGE CUAL REEMPLAZAR
              </Text>
              <View style={styles.swapRow}>
                {equippedRelics.map((relic) => (
                  <Pressable
                    key={`${relic.id}-${relic.slotIndex}`}
                    onPress={() =>
                      packController.pickPackOption(pickingSwapOption, relic.slotIndex)
                    }
                    style={[
                      styles.swapSlot,
                      { backgroundColor: theme.surface, borderColor: accentColor },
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
            label="Saltar paquete"
            size="m"
            variant="secondary"
            fullWidth
            theme={theme}
            isDark={isDark}
            onPress={() => packController.skipPack()}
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
    marginTop: -4,
  },
  packLabel: {
    position: 'absolute',
    bottom: 18,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  modal: {
    width: '100%',
    maxWidth: 380,
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thick,
    padding: SPACING.s4,
    alignItems: 'center',
    gap: SPACING.s3,
  },
  tag: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
    width: '100%',
    marginVertical: 4,
  },
  optionWrap: { flex: 1 },
  optionCard: {
    width: '100%',
    minHeight: 162,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  diagramBox: {
    width: 50,
    height: 44,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optName: { fontSize: 11, fontWeight: '800', textAlign: 'center' },
  optDesc: { fontSize: 10, textAlign: 'center', lineHeight: 13, minHeight: 36 },
  pickPill: {
    width: '100%',
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    alignItems: 'center',
  },
  pickText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  swapSection: { width: '100%', gap: 6 },
  swapLabel: { fontSize: 9, fontWeight: '800', textAlign: 'center' },
  swapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, justifyContent: 'center' },
  swapSlot: {
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    padding: 6,
    alignItems: 'center',
    width: '30%',
    gap: 2,
  },
  swapName: { fontSize: 9, fontWeight: '700' },
});
