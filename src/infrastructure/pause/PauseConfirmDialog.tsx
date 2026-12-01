import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  BORDER_WIDTH,
  ICON_SIZE,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';
import { AppButton } from '../ui';
import { WarningTriangleIcon } from '../ui-icons/PauseIcons';

export interface PauseConfirmDialogProps {
  readonly title: string;
  readonly message: string;
  readonly cancelLabel: string;
  readonly confirmLabel: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

const DIALOG_MAX_WIDTH = 326;
const BADGE_SIZE = 56;

export function PauseConfirmDialog({
  title,
  message,
  cancelLabel,
  confirmLabel,
  theme,
  isDark,
  onCancel,
  onConfirm,
}: PauseConfirmDialogProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View testID="pause-confirm-dialog" style={styles.card}>
      <View style={styles.iconBadge}>
        <WarningTriangleIcon color={theme.warning} size={ICON_SIZE.lg + 4} />
      </View>

      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>

      <Text style={styles.message}>{message}</Text>

      <View style={styles.actions}>
        <View style={styles.actionCell}>
          <AppButton
            testID="pause-confirm-cancel-button"
            label={cancelLabel}
            onPress={onCancel}
            theme={theme}
            isDark={isDark}
            variant="secondary"
            size="l"
            fullWidth
          />
        </View>
        <View style={styles.actionCell}>
          <AppButton
            testID="pause-confirm-accept-button"
            label={confirmLabel}
            onPress={onConfirm}
            theme={theme}
            isDark={isDark}
            variant="danger"
            size="l"
            fullWidth
          />
        </View>
      </View>
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    card: {
      width: '100%',
      maxWidth: DIALOG_MAX_WIDTH,
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s6,
      alignItems: 'center',
      ...theme.shadowMedium,
    },
    iconBadge: {
      width: BADGE_SIZE,
      height: BADGE_SIZE,
      borderRadius: RADIUS.full,
      backgroundColor: blendHex(theme.surface, theme.warning, TINT_RATIO.soft),
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.surface, theme.warning, TINT_RATIO.strong),
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: SPACING.s4,
    },
    title: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: TYPOGRAPHY.title2.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
      textAlign: 'center',
      marginBottom: SPACING.s2,
    },
    message: {
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      fontWeight: TYPOGRAPHY.body.fontWeight,
      color: theme.textSecondary,
      textAlign: 'center',
      marginBottom: SPACING.s6,
      paddingHorizontal: SPACING.s1,
    },
    actions: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
    },
    actionCell: {
      flex: 1,
    },
  });
}
