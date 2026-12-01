import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme, withAlpha } from '../theme';
import { BackArrowIcon } from '../ui-icons/SettingsIcons';

export interface LevelSelectionHeaderProps {
  readonly title: string;
  readonly subtitle: string;
  readonly backLabel: string;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onBack: () => void;
}

export function LevelSelectionHeader({
  title,
  subtitle,
  backLabel,
  accentColor,
  theme,
  isDark,
  onBack,
}: LevelSelectionHeaderProps) {
  const styles = useMemo(
    () => createStyles(theme, accentColor, isDark),
    [theme, accentColor, isDark],
  );

  return (
    <View style={styles.header}>
      <View style={styles.leftGroup}>
        <Pressable
          testID="level-selection-back-button"
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
        >
          <BackArrowIcon color={theme.textPrimary} size={22} />
        </Pressable>

        <View style={styles.titleGroup}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={styles.title}
          >
            {title}
          </Text>
          <View style={styles.subtitlePill}>
            <Text numberOfLines={1} style={styles.subtitleText}>
              {subtitle}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function createStyles(theme: Theme, accentColor: string, isDark: boolean) {
  return StyleSheet.create({
    header: {
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      minHeight: SPACING.touchTargetMin,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    leftGroup: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
    },
    backButton: {
      width: SPACING.touchTargetMin,
      height: SPACING.touchTargetMin,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surface,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      alignItems: 'center',
      justifyContent: 'center',
      ...theme.shadowLow,
    },
    backButtonPressed: {
      opacity: 0.85,
      transform: [{ scale: 0.96 }],
    },
    titleGroup: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    title: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: TYPOGRAPHY.title2.lineHeight,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.3,
      flexShrink: 1,
    },
    subtitlePill: {
      paddingHorizontal: SPACING.s2,
      paddingVertical: 2,
      borderRadius: RADIUS.full,
      backgroundColor: withAlpha(accentColor, isDark ? '2B' : '1A'),
      borderWidth: BORDER_WIDTH.thin,
      borderColor: withAlpha(accentColor, isDark ? '55' : '38'),
    },
    subtitleText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: accentColor,
    },
  });
}
