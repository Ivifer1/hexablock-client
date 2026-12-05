import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { HEADER_ACTION_ICON_SIZE, HeaderIconButton } from '../ui';
import { BackArrowIcon } from '../ui-icons/SettingsIcons';

export interface SettingsHeaderProps {
  readonly title: string;
  readonly backLabel: string;
  readonly theme: Theme;
  readonly onBack: () => void;
}

export function SettingsHeader({
  title,
  backLabel,
  theme,
  onBack,
}: SettingsHeaderProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.header}>
      <View style={styles.leftGroup}>
        <HeaderIconButton
          testID="settings-back-button"
          accessibilityLabel={backLabel}
          onPress={onBack}
        >
          <BackArrowIcon color={theme.textPrimary} size={HEADER_ACTION_ICON_SIZE} />
        </HeaderIconButton>

        <Text
          accessibilityRole="header"
          numberOfLines={1}
          style={styles.title}
        >
          {title}
        </Text>
      </View>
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
    title: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: TYPOGRAPHY.title2.lineHeight,
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.3,
      flexShrink: 1,
    },
  });
}
