import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
  withAlpha,
} from '../theme';
import { LockIcon, OfflineCloudIcon } from '../ui-icons/LevelSelectionIcons';

export interface LevelBannerProps {
  readonly message: string;
  readonly theme: Theme;
  readonly isDark: boolean;
}

export function LevelOfflineBanner({ message, theme, isDark }: LevelBannerProps) {
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  return (
    <View
      testID="level-selection-offline-banner"
      accessibilityRole="text"
      style={styles.offlineBanner}
    >
      <OfflineCloudIcon color={theme.textSecondary} size={18} />
      <Text style={styles.offlineText}>{message}</Text>
    </View>
  );
}

export function LevelLockedHintBanner({ message, theme, isDark }: LevelBannerProps) {
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  return (
    <View
      testID="level-selection-locked-hint"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={styles.lockedBanner}
    >
      <LockIcon color={theme.warning} size={18} />
      <Text style={styles.lockedText}>{message}</Text>
    </View>
  );
}

function createStyles(theme: Theme, isDark: boolean) {
  return StyleSheet.create({
    offlineBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s2,
    },
    offlineText: {
      flex: 1,
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    lockedBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
      backgroundColor: withAlpha(theme.warning, isDark ? '24' : '16'),
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: withAlpha(theme.warning, isDark ? '66' : '4D'),
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s3,
    },
    lockedText: {
      flex: 1,
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.textPrimary,
    },
  });
}
