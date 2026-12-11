import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PauseConfirmationKind } from '../../application/dtos';
import {
  BORDER_WIDTH,
  ICON_SIZE,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton, EmblemMedal } from '../ui';
import { LevelsGridIcon } from '../ui-icons/OutcomeIcons';
import { HomeMenuIcon, RestartIcon } from '../ui-icons/PauseIcons';

export interface PauseConfirmDialogProps {
  readonly kind?: PauseConfirmationKind;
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
const EMBLEM_SIZE = 58;

const CONFIRM_ICON_BY_KIND: Readonly<
  Record<PauseConfirmationKind, (color: string) => ReactNode>
> = {
  RESTART: (color) => <RestartIcon color={color} size={ICON_SIZE.lg} />,
  EXIT: (color) => <HomeMenuIcon color={color} size={ICON_SIZE.lg} />,
  EXIT_TO_LEVELS: (color) => <LevelsGridIcon color={color} size={ICON_SIZE.lg} />,
};

export function PauseConfirmDialog({
  kind = 'EXIT',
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
  const icon = CONFIRM_ICON_BY_KIND[kind](theme.primaryFg);

  return (
    <View testID="pause-confirm-dialog" style={styles.card}>
      <EmblemMedal
        color={theme.primary}
        size={EMBLEM_SIZE}
        isDark={isDark}
        icon={icon}
        style={styles.emblem}
      />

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
            size="m"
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
            variant="primary"
            size="m"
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
    emblem: {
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
