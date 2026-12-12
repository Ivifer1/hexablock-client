import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { HEADER_ACTION_ICON_SIZE, HeaderIconButton } from '../ui';
import { BackArrowIcon } from '../ui-icons/SettingsIcons';

export interface LevelSelectionHeaderProps {
  readonly title: string;
  readonly subtitle: string;
  readonly backLabel: string;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onBack: () => void;
  readonly rightAction?: ReactNode;
}

export function LevelSelectionHeader({
  title,
  subtitle,
  backLabel,
  accentColor: _accentColor,
  theme,
  isDark: _isDark,
  onBack,
  rightAction,
}: LevelSelectionHeaderProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.header}>
      <View style={styles.leftGroup}>
        <HeaderIconButton
          testID="level-selection-back-button"
          accessibilityLabel={backLabel}
          onPress={onBack}
        >
          <BackArrowIcon color={theme.textPrimary} size={HEADER_ACTION_ICON_SIZE} />
        </HeaderIconButton>

        <View style={styles.titleGroup}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={styles.title}
          >
            {title}
          </Text>
          <Text numberOfLines={1} style={styles.subtitleText}>
            {subtitle}
          </Text>
        </View>
      </View>
      {rightAction ? <View style={styles.rightGroup}>{rightAction}</View> : null}
    </View>
  );
}

function createStyles(theme: Theme) {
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
    subtitleText: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    rightGroup: {
      marginLeft: SPACING.s2,
      flexShrink: 0,
    },
  });
}
