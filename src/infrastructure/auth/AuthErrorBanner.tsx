import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AnimatedFade, MOTION_TIMINGS, useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  withAlpha,
  type Theme,
} from '../theme';
import { AlertCircleIcon } from '../ui-icons/SettingsIcons';

export interface AuthErrorBannerProps {
  readonly message: string;
  readonly theme: Theme;
  readonly isDark: boolean;
}

export function AuthErrorBanner({
  message,
  theme,
  isDark,
}: AuthErrorBannerProps) {
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const reduceMotion = useReducedMotion();

  return (
    <AnimatedFade
      triggerKey={message}
      animateOnMount
      fromOpacity={0}
      fromScale={0.97}
      durationMs={MOTION_TIMINGS.cardFade.durationMs}
      reduceMotion={reduceMotion}
    >
      <View
        testID="auth-error-banner"
        accessibilityRole="alert"
        style={styles.banner}
      >
        <AlertCircleIcon color={theme.danger} size={20} />
        <Text style={styles.message}>{message}</Text>
      </View>
    </AnimatedFade>
  );
}

function createStyles(theme: Theme, isDark: boolean) {
  return StyleSheet.create({
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2 + 2,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s3,
      borderRadius: RADIUS.lg,
      backgroundColor: withAlpha(theme.danger, isDark ? '28' : '16'),
      borderWidth: BORDER_WIDTH.thin,
      borderColor: withAlpha(theme.danger, isDark ? '66' : '44'),
    },
    message: {
      flex: 1,
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.danger,
    },
  });
}
