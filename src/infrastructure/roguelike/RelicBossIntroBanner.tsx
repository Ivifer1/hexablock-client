import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { AppButton } from '../ui';
import { RelicEmblem } from './RelicSvgIcons';

interface RelicBossIntroBannerProps {
  readonly level: number;
  readonly bossName: string;
  readonly bossRule: string;
  readonly targetScore: number;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onDismiss: () => void;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function RelicBossIntroBanner({
  level,
  bossName,
  bossRule,
  targetScore,
  theme,
  isDark,
  onDismiss,
}: RelicBossIntroBannerProps) {
  const [scale] = useState(() => new Animated.Value(0.75));
  const [opacity] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        stiffness: 200,
        damping: 14,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 650,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 650,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, pulse, scale]);

  return (
    <Animated.View
      style={[styles.backdrop, { backgroundColor: theme.backdrop, opacity }]}
    >
      <Pressable style={styles.hitArea} onPress={onDismiss}>
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.danger,
              transform: [{ scale }],
            },
          ]}
        >
          <View
            style={[
              styles.alertBadge,
              { backgroundColor: `${theme.danger}22`, borderColor: theme.danger },
            ]}
          >
            <Text style={[styles.alertText, { color: theme.danger }]}>
              JEFE · NIVEL {level}
            </Text>
          </View>

          <Animated.View style={{ transform: [{ scale: pulse }] }}>
            <RelicEmblem iconKey="crown" color={theme.danger} size={86} />
          </Animated.View>

          <Text
            style={[
              TYPOGRAPHY.title1,
              { color: theme.textPrimary, textAlign: 'center' },
            ]}
          >
            {bossName}
          </Text>

          <View
            style={[
              styles.ruleBox,
              { backgroundColor: `${theme.danger}14`, borderColor: `${theme.danger}44` },
            ]}
          >
            <Text style={[styles.ruleLabel, { color: theme.danger }]}>
              CONDICION DEL JEFE
            </Text>
            <Text
              style={[
                TYPOGRAPHY.subtitle,
                { color: theme.textPrimary, textAlign: 'center' },
              ]}
            >
              {bossRule}
            </Text>
          </View>

          <Text style={[styles.targetText, { color: theme.textSecondary }]}>
            Objetivo: <Text style={{ color: theme.danger, fontWeight: '800' }}>{targetScore} pts</Text>
          </Text>

          <AppButton
            label="Enfrentar Jefe"
            size="l"
            fullWidth
            theme={theme}
            isDark={isDark}
            onPress={onDismiss}
          />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    inset: 0,
    zIndex: 65,
  },
  hitArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.s6,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thick,
    padding: SPACING.s5,
    alignItems: 'center',
    gap: SPACING.s3,
  },
  alertBadge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
  },
  alertText: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  ruleBox: {
    width: '100%',
    borderRadius: RADIUS.lg,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s3,
    alignItems: 'center',
    gap: 4,
  },
  ruleLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  targetText: { fontSize: 13, fontWeight: '600' },
});
