import { useEffect, useMemo, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  LETTER_SPACING,
  LIGHT_THEME,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';

export interface EndlessFeedbackLabels {
  readonly singleLabel: string;
  readonly comboLabel: string;
  readonly superComboLabel: string;
  readonly megaComboLabel: string;
  readonly newBestLabel: string;
  readonly milestoneTitle?: string;
  readonly milestoneSubtitle?: string;
}

export interface EndlessFeedbackBannerProps {
  readonly triggerKey: number;
  readonly comboMultiplier: number;
  readonly pointsEarned: number;
  readonly accentColor: string;
  readonly theme?: Theme;
  readonly labels: EndlessFeedbackLabels;
  readonly showNewBestBadge?: boolean;
  readonly newBestTriggerKey?: number;
  readonly milestoneValue?: number | null;
  readonly customHeadline?: string | null;
  readonly comboTestID?: string;
  readonly milestoneTestID?: string;
}

interface KineticTierSpec {
  readonly color: string;
  readonly headline: string;
  readonly fontSize: number;
  readonly holdMs: number;
  readonly peakScale: number;
  readonly showHexRing: boolean;
}

const HEX_RING_POINTS = '28,3 50,15.5 50,40.5 28,53 6,40.5 6,15.5';
const MINI_HEX_POINTS = '14,1 26,7.5 26,20.5 14,27 2,20.5 2,7.5';

export function resolveEndlessComboTier(
  multiplier: number,
  accentColor: string,
  theme: Theme,
  labels: EndlessFeedbackLabels,
): KineticTierSpec {
  if (multiplier >= 4) {
    return {
      color: theme.modeAccents.amber ?? theme.warning,
      headline: `×${multiplier} ${labels.megaComboLabel}`,
      fontSize: 23,
      holdMs: 760,
      peakScale: 1.12,
      showHexRing: true,
    };
  }
  if (multiplier === 3) {
    return {
      color: theme.modeAccents.violet ?? accentColor,
      headline: `×${multiplier} ${labels.superComboLabel}`,
      fontSize: 21,
      holdMs: 640,
      peakScale: 1.1,
      showHexRing: true,
    };
  }
  if (multiplier === 2) {
    return {
      color: theme.modeAccents.emerald ?? accentColor,
      headline: `×${multiplier} ${labels.comboLabel}`,
      fontSize: 19,
      holdMs: 540,
      peakScale: 1.07,
      showHexRing: false,
    };
  }
  return {
    color: accentColor,
    headline: labels.singleLabel,
    fontSize: 15,
    holdMs: 420,
    peakScale: 1.04,
    showHexRing: false,
  };
}

/**
 * Tracks the one-time transition into a new personal best during an endless
 * match so both the score shimmer and New Best badge fire once per match
 * and reset cleanly on restart.
 */
export function useNewBestFeedbackState(
  isNewBest: boolean,
  moveCount: number,
): {
  readonly shimmerTriggerKey: number;
  readonly showBadgeForCurrentMove: boolean;
} {
  const [celebrated, setCelebrated] = useState(false);
  const [triggerKey, setTriggerKey] = useState(0);
  const [celebratedMoveCount, setCelebratedMoveCount] = useState<number | null>(null);

  if (moveCount === 0 && (celebrated || celebratedMoveCount !== null)) {
    setCelebrated(false);
    setCelebratedMoveCount(null);
  } else if (isNewBest && !celebrated && moveCount > 0) {
    setCelebrated(true);
    setTriggerKey((prev) => prev + 1);
    setCelebratedMoveCount(moveCount);
  }

  return {
    shimmerTriggerKey: triggerKey,
    showBadgeForCurrentMove: celebratedMoveCount !== null && celebratedMoveCount === moveCount,
  };
}

/**
 * Persistent golden medal shown next to the mode title after reaching 2048.
 */
export function MilestoneMedalBadge({
  value,
  theme = LIGHT_THEME,
}: {
  readonly value: number;
  readonly theme?: Theme;
}) {
  const amber = theme.modeAccents.amber ?? theme.warning;
  return (
    <View
      testID="milestone-header-medal"
      style={[styles.headerMedal, { backgroundColor: amber }]}
    >
      <Text selectable={false} style={[styles.headerMedalText, { color: theme.primaryFg }]}>
        {String(value)}
      </Text>
    </View>
  );
}

/**
 * Shared above-board feedback indicator for endless HexaBlock modes (Lines & Merge):
 * - Priority 1: Non-blocking golden milestone banner (e.g. 2048) above the board
 * - Priority 2: Compact golden New Best Record badge
 * - Priority 3: Box-free kinetic combo typography (×1 .. ×4, ×5, ×6...) with
 *   expanding hexagonal ring on ×3+ tiers
 */
export function EndlessFeedbackBanner({
  triggerKey,
  comboMultiplier,
  pointsEarned,
  accentColor,
  theme = LIGHT_THEME,
  labels,
  showNewBestBadge = false,
  newBestTriggerKey = 0,
  milestoneValue = null,
  customHeadline = null,
  comboTestID = 'endless-combo-banner',
  milestoneTestID = 'merge-milestone-banner',
}: EndlessFeedbackBannerProps) {
  const reduceMotion = useReducedMotion();
  const amber = theme.modeAccents.amber ?? theme.warning;

  const activeMode: 'milestone' | 'record' | 'combo' | 'idle' =
    milestoneValue !== null
      ? 'milestone'
      : showNewBestBadge
        ? 'record'
        : comboMultiplier > 0 && (pointsEarned > 0 || Boolean(customHeadline))
          ? 'combo'
          : 'idle';

  const tierSpec = useMemo(
    () => resolveEndlessComboTier(Math.max(1, comboMultiplier), accentColor, theme, labels),
    [comboMultiplier, accentColor, theme, labels],
  );

  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(10));
  const [scale] = useState(() => new Animated.Value(0.8));
  const [ringProgress] = useState(() => new Animated.Value(0));

  const effectiveTrigger =
    activeMode === 'milestone'
      ? `milestone-${milestoneValue}-${triggerKey}`
      : activeMode === 'record'
        ? `record-${newBestTriggerKey}-${triggerKey}`
        : activeMode === 'combo'
          ? `combo-${triggerKey}-${comboMultiplier}-${pointsEarned}-${customHeadline ?? ''}`
          : '';

  useEffect(() => {
    if (activeMode === 'idle') return undefined;

    opacity.setValue(0);
    translateY.setValue(reduceMotion ? 0 : activeMode === 'combo' ? 10 : -8);
    scale.setValue(reduceMotion ? 1 : activeMode === 'combo' ? 0.74 : 0.92);
    ringProgress.setValue(0);

    const holdMs =
      activeMode === 'milestone'
        ? 2200
        : activeMode === 'record'
          ? 1600
          : tierSpec.holdMs;
    const peakScale = activeMode === 'combo' ? tierSpec.peakScale : 1.03;

    const anim = Animated.sequence([
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: reduceMotion ? 70 : 140,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: reduceMotion ? 0 : 170,
          useNativeDriver: true,
        }),
        reduceMotion
          ? Animated.timing(scale, { toValue: 1, duration: 0, useNativeDriver: true })
          : Animated.sequence([
              Animated.spring(scale, {
                toValue: peakScale,
                friction: 6,
                tension: 210,
                useNativeDriver: true,
              }),
              Animated.spring(scale, {
                toValue: 1,
                friction: 8,
                tension: 180,
                useNativeDriver: true,
              }),
            ]),
        Animated.timing(ringProgress, {
          toValue: 1,
          duration: reduceMotion ? 0 : 540,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(holdMs),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: reduceMotion ? 80 : 220,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: reduceMotion ? 0 : -10,
          duration: reduceMotion ? 0 : 220,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: reduceMotion ? 1 : 0.94,
          duration: reduceMotion ? 0 : 220,
          useNativeDriver: true,
        }),
      ]),
    ]);

    anim.start();
    return () => anim.stop();
  }, [
    effectiveTrigger,
    activeMode,
    reduceMotion,
    tierSpec.holdMs,
    tierSpec.peakScale,
    opacity,
    translateY,
    scale,
    ringProgress,
  ]);

  if (activeMode === 'idle') {
    return null;
  }

  if (activeMode === 'milestone' && milestoneValue !== null) {
    return (
      <Animated.View
        pointerEvents="none"
        testID={milestoneTestID}
        style={[
          styles.milestoneBanner,
          {
            backgroundColor: amber,
            borderColor: 'rgba(255,255,255,0.35)',
            opacity,
            transform: [{ translateY }, { scale }],
          },
        ]}
      >
        <View style={styles.milestoneHexWrap}>
          <Svg width={28} height={28} viewBox="0 0 28 28">
            <Polygon points={MINI_HEX_POINTS} fill="rgba(255,255,255,0.22)" />
          </Svg>
          <Text selectable={false} style={[styles.milestoneHexText, { color: theme.primaryFg }]}>
            {String(milestoneValue)}
          </Text>
        </View>
        <View style={styles.milestoneTextCol}>
          <Text selectable={false} style={[styles.milestoneTitle, { color: theme.primaryFg }]}>
            {labels.milestoneTitle ?? `${milestoneValue}`}
          </Text>
          {labels.milestoneSubtitle ? (
            <Text selectable={false} style={[styles.milestoneSubtitle, { color: theme.primaryFg }]}>
              {labels.milestoneSubtitle}
            </Text>
          ) : null}
        </View>
      </Animated.View>
    );
  }

  if (activeMode === 'record') {
    return (
      <Animated.View
        pointerEvents="none"
        testID="new-best-badge"
        style={[
          styles.recordPill,
          {
            backgroundColor: amber,
            opacity,
            transform: [{ translateY }, { scale }],
          },
        ]}
      >
        <Text selectable={false} style={[styles.recordPillText, { color: theme.primaryFg }]}>
          {`★ ${labels.newBestLabel}`}
        </Text>
      </Animated.View>
    );
  }

  const ringScale = ringProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1.7],
  });
  const ringOpacity = ringProgress.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.85, 0.55, 0],
  });

  return (
    <View pointerEvents="none" style={styles.kineticHost}>
      {tierSpec.showHexRing && !reduceMotion ? (
        <Animated.View
          style={[
            styles.hexRingWrap,
            {
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        >
          <Svg width={56} height={56} viewBox="0 0 56 56">
            <Polygon
              points={HEX_RING_POINTS}
              fill="none"
              stroke={tierSpec.color}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>
      ) : null}
      <Animated.View
        testID={comboTestID}
        style={[
          styles.kineticContent,
          {
            opacity,
            transform: [{ translateY }, { scale }],
          },
        ]}
      >
        <Text
          selectable={false}
          style={[
            styles.kineticHeadline,
            {
              color: tierSpec.color,
              fontSize: tierSpec.fontSize,
              lineHeight: tierSpec.fontSize + 4,
            },
          ]}
        >
          {customHeadline || tierSpec.headline}
        </Text>
        {pointsEarned > 0 ? (
          <Text selectable={false} style={[styles.kineticPoints, { color: theme.textSecondary }]}>
            {`+${pointsEarned}`}
          </Text>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerMedal: {
    paddingHorizontal: SPACING.s2,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  headerMedalText: {
    fontSize: TYPOGRAPHY.overline.fontSize,
    lineHeight: TYPOGRAPHY.overline.lineHeight,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  kineticHost: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  hexRingWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kineticContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  kineticHeadline: {
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  kineticPoints: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  recordPill: {
    paddingHorizontal: SPACING.s3,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordPillText: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: TYPOGRAPHY.caption.lineHeight,
    fontWeight: '900',
    letterSpacing: LETTER_SPACING.wide,
    textTransform: 'uppercase',
  },
  milestoneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s2,
    paddingHorizontal: SPACING.s3,
    paddingVertical: 5,
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
  },
  milestoneHexWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  milestoneHexText: {
    position: 'absolute',
    fontSize: 9,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  milestoneTextCol: {
    alignItems: 'flex-start',
  },
  milestoneTitle: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    lineHeight: 15,
    fontWeight: '900',
  },
  milestoneSubtitle: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    opacity: 0.92,
  },
});
