import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type {
  RoguelikeLastHandDTO,
  RoguelikeRelicDTO,
} from '../../application/dtos';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { MiniPatternDiagram, RelicEmblem } from './RelicSvgIcons';

interface RelicScoreOverlayProps {
  readonly hand: RoguelikeLastHandDTO;
  readonly patternKey: string;
  readonly initialChips: number;
  readonly initialMult: number;
  readonly relics: readonly RoguelikeRelicDTO[];
  readonly accentColor: string;
  readonly theme: Theme;
  readonly onFinish: () => void;
}

interface ActiveRelicBanner {
  readonly name: string;
  readonly iconKey: string;
  readonly accentColor: string;
  readonly label: string;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const STEP_MS = 760;

export function RelicScoreOverlay({
  hand,
  patternKey,
  initialChips,
  initialMult,
  relics,
  accentColor,
  theme,
  onFinish,
}: RelicScoreOverlayProps) {
  const [chips, setChips] = useState(initialChips);
  const [mult, setMult] = useState(initialMult);
  const [stepCaption, setStepCaption] = useState('Patron formado');
  const [activeRelic, setActiveRelic] = useState<ActiveRelicBanner | null>(null);
  const [showTotal, setShowTotal] = useState(false);

  const [cardScale] = useState(() => new Animated.Value(0.65));
  const [cardOpacity] = useState(() => new Animated.Value(0));
  const [numScale] = useState(() => new Animated.Value(1));
  const [totalScale] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    Animated.parallel([
      Animated.spring(cardScale, {
        toValue: 1,
        stiffness: 200,
        damping: 14,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    const popNums = () => {
      numScale.setValue(1.22);
      Animated.spring(numScale, {
        toValue: 1,
        stiffness: 210,
        damping: 12,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    };

    const relicById = new Map(relics.map((r) => [r.id, r]));
    const relicSteps = hand.steps.filter((s) => s.kind === 'RELIC');
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Step 1: Add tile chip values
    timers.push(
      setTimeout(() => {
        setChips(hand.baseChips);
        setMult(hand.baseMult);
        setStepCaption('Valor de fichas sumado');
        popNums();
      }, 520),
    );

    // Step 2..N: Each triggered Relic pops inside the card
    relicSteps.forEach((step, idx) => {
      timers.push(
        setTimeout(() => {
          const r = relicById.get(step.sourceId);
          setActiveRelic({
            name: r?.name ?? 'Reliquia',
            iconKey: r?.iconKey ?? 'prism',
            accentColor: r?.accentColor ?? accentColor,
            label: step.label,
          });
          setStepCaption(`${r?.name ?? 'Reliquia'} activada`);
          setChips(step.chipsAfter);
          setMult(step.multAfter);
          popNums();
        }, 520 + (idx + 1) * STEP_MS),
      );
    });

    // Final Step: Reveal Total Points
    const totalDelay = 520 + (relicSteps.length + 1) * STEP_MS;
    timers.push(
      setTimeout(() => {
        setActiveRelic(null);
        setChips(hand.finalChips);
        setMult(hand.finalMult);
        setStepCaption('Puntuacion final');
        setShowTotal(true);
        totalScale.setValue(0.5);
        Animated.spring(totalScale, {
          toValue: 1,
          stiffness: 180,
          damping: 11,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
      }, totalDelay),
    );

    // Auto-close smoothly
    timers.push(
      setTimeout(() => {
        onFinish();
      }, totalDelay + 1250),
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [
    accentColor,
    cardOpacity,
    cardScale,
    hand,
    numScale,
    onFinish,
    relics,
    totalScale,
  ]);

  return (
    <Pressable
      style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
      onPress={onFinish}
    >
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: showTotal ? theme.success : accentColor,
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
                Nv.{hand.patternLevel}
              </Text>
            </Text>
          </View>
        </View>

        {/* Big Centered Base x Mult Boxes */}
        <Animated.View
          style={[styles.formulaRow, { transform: [{ scale: numScale }] }]}
        >
          <View style={[styles.bigPill, { backgroundColor: '#0891B2' }]}>
            <Text style={styles.pillLabel}>BASE</Text>
            <Text style={styles.pillValue}>{chips}</Text>
          </View>
          <Text style={[styles.timesSign, { color: theme.warning }]}>×</Text>
          <View style={[styles.bigPill, { backgroundColor: accentColor }]}>
            <Text style={styles.pillLabel}>MULT</Text>
            <Text style={styles.pillValue}>{mult}</Text>
          </View>
        </Animated.View>

        {/* Active Relic Trigger Showcase */}
        <View style={styles.stageArea}>
          {showTotal ? (
            <Animated.View
              style={[
                styles.totalBanner,
                {
                  backgroundColor: `${theme.success}20`,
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
                size={44}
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
              Calculando bonificaciones...
            </Text>
          )}
        </View>

        <Text style={[styles.skipHint, { color: theme.textTertiary }]}>
          Toca para continuar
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
    borderWidth: BORDER_WIDTH.thick,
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
  titleWrap: { flex: 1 },
  overline: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  lvlText: { fontSize: 13, fontWeight: '600' },
  formulaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
  },
  bigPill: {
    flex: 1,
    borderRadius: RADIUS.lg,
    paddingVertical: 10,
    alignItems: 'center',
  },
  pillLabel: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  pillValue: { color: '#FFFFFF', fontSize: 26, fontWeight: '800' },
  timesSign: { fontSize: 24, fontWeight: '800' },
  stageArea: {
    width: '100%',
    minHeight: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
  relicRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
  },
  relicInfo: { flex: 1 },
  relicName: { fontSize: 14, fontWeight: '800' },
  relicBonus: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  totalBanner: {
    width: '100%',
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    paddingVertical: 10,
    alignItems: 'center',
  },
  totalText: { fontSize: 26, fontWeight: '800', letterSpacing: 0.5 },
  skipHint: { fontSize: 11, fontWeight: '600' },
});
