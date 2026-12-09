import { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SoundEffectId } from '../../application/ports';
import { UI_SOUND_EFFECTS, useSoundEffects } from '../audio';
import { AnimatedScale, MOTION_SPRINGS, useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  withAlpha,
  type Theme,
} from '../theme';

export interface SettingsToggleRowProps {
  readonly testID: string;
  readonly label: string;
  readonly value: boolean;
  readonly icon: ReactNode;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly soundEffect?: SoundEffectId | 'none';
  readonly onToggle: (nextValue: boolean) => void;
}

export function SettingsToggleRow({
  testID,
  label,
  value,
  icon,
  theme,
  isDark,
  soundEffect = UI_SOUND_EFFECTS.UI_TOGGLE,
  onToggle,
}: SettingsToggleRowProps) {
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const reduceMotion = useReducedMotion();
  const sfx = useSoundEffects();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        if (soundEffect !== 'none') {
          sfx.playSfx(soundEffect);
        }
        onToggle(!value);
      }}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.labelGroup}>
        <View style={styles.iconBadge}>{icon}</View>
        <Text style={styles.label} numberOfLines={2}>
          {label}
        </Text>
      </View>

      <View
        style={[
          styles.track,
          value ? styles.trackActive : styles.trackInactive,
        ]}
      >
        <AnimatedScale
          scale={value ? 1.04 : 1}
          translateX={value ? 24 : 0}
          spring={MOTION_SPRINGS.snappy}
          reduceMotion={reduceMotion}
          style={styles.knob}
        >
          <View
            style={[
              styles.knobDot,
              { backgroundColor: value ? theme.primary : theme.borderStrong },
            ]}
          />
        </AnimatedScale>
      </View>
    </Pressable>
  );
}

function createStyles(theme: Theme, isDark: boolean) {
  return StyleSheet.create({
    row: {
      minHeight: SPACING.touchTargetMin,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s3,
      paddingVertical: SPACING.s1,
    },
    rowPressed: {
      opacity: 0.85,
    },
    labelGroup: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
    },
    iconBadge: {
      width: 40,
      height: 40,
      borderRadius: RADIUS.lg,
      backgroundColor: withAlpha(theme.primary, isDark ? '24' : '16'),
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    label: {
      flex: 1,
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      lineHeight: TYPOGRAPHY.subtitle.lineHeight,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    track: {
      width: 56,
      height: 32,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
      padding: 3,
      justifyContent: 'center',
      flexShrink: 0,
    },
    trackActive: {
      backgroundColor: theme.primary,
      borderColor: 'transparent',
      alignItems: 'flex-start',
    },
    trackInactive: {
      backgroundColor: theme.surfaceSubdued,
      borderColor: theme.borderDefault,
      alignItems: 'flex-start',
    },
    knob: {
      width: 24,
      height: 24,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surface,
      alignItems: 'center',
      justifyContent: 'center',
      ...theme.shadowLow,
    },
    knobDot: {
      width: 6,
      height: 6,
      borderRadius: RADIUS.full,
    },
  });
}
