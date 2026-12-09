import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AnimatedFade,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useReducedMotion,
} from '../motion';
import {
  BORDER_WIDTH,
  ICON_SIZE,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton, EmblemMedal } from '../ui';
import { LogoutDoorIcon } from '../ui-icons/PauseIcons';

export interface SettingsLogoutDialogProps {
  readonly visible: boolean;
  readonly title?: string;
  readonly message: string;
  readonly cancelLabel: string;
  readonly confirmLabel: string;
  readonly theme: Theme;
  readonly isDark?: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

const DIALOG_MAX_WIDTH = 326;
const EMBLEM_SIZE = 58;

export function SettingsLogoutDialog({
  visible,
  title,
  message,
  cancelLabel,
  confirmLabel,
  theme,
  isDark = false,
  onCancel,
  onConfirm,
}: SettingsLogoutDialogProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const reduceMotion = useReducedMotion();
  const [isRendered, setIsRendered] = useState(visible);

  if (visible && !isRendered) {
    setIsRendered(true);
  }

  if (!isRendered) return null;

  return (
    <Modal
      visible={isRendered}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (visible) onCancel();
      }}
    >
      <View style={styles.modalRoot}>
        <AnimatedFade
          triggerKey="logout-backdrop"
          visible={visible}
          onExited={() => setIsRendered(false)}
          animateOnMount
          fromOpacity={0}
          durationMs={MOTION_TIMINGS.modalBackdrop.durationMs}
          exitDurationMs={MOTION_TIMINGS.modalExit.durationMs}
          reduceMotion={reduceMotion}
          style={styles.backdropLayer}
        >
          <Pressable
            testID="settings-logout-backdrop"
            accessibilityRole="button"
            accessibilityLabel={cancelLabel}
            onPress={() => {
              if (visible) onCancel();
            }}
            style={StyleSheet.absoluteFill}
          />
        </AnimatedFade>

        <AnimatedFade
          triggerKey="logout-dialog"
          visible={visible}
          animateOnMount
          fromOpacity={0}
          fromScale={0.92}
          fromTranslateY={12}
          exitScale={0.95}
          exitTranslateY={6}
          spring={MOTION_SPRINGS.modal}
          durationMs={MOTION_TIMINGS.modalFade.durationMs}
          exitDurationMs={MOTION_TIMINGS.modalExit.durationMs}
          reduceMotion={reduceMotion}
          style={styles.dialogContainer}
        >
          <View
            testID="settings-logout-dialog"
            accessibilityViewIsModal
            style={styles.dialog}
          >
            <EmblemMedal
              color={theme.danger}
              size={EMBLEM_SIZE}
              isDark={isDark}
              icon={<LogoutDoorIcon color={theme.primaryFg} size={ICON_SIZE.lg} />}
              style={styles.emblem}
            />

            {title ? (
              <Text accessibilityRole="header" style={styles.title}>
                {title}
              </Text>
            ) : null}

            <Text style={title ? styles.message : styles.messageSolo}>{message}</Text>

            <View style={styles.actions}>
              <View style={styles.actionCell}>
                <AppButton
                  testID="settings-logout-cancel"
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
                  testID="settings-logout-confirm"
                  label={confirmLabel}
                  onPress={onConfirm}
                  theme={theme}
                  isDark={isDark}
                  variant="danger"
                  size="m"
                  fullWidth
                />
              </View>
            </View>
          </View>
        </AnimatedFade>
      </View>
    </Modal>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    modalRoot: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.s6,
    },
    backdropLayer: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: theme.backdrop,
    },
    dialogContainer: {
      width: '100%',
      alignItems: 'center',
    },
    dialog: {
      width: '100%',
      maxWidth: DIALOG_MAX_WIDTH,
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      padding: SPACING.s6,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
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
    messageSolo: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: TYPOGRAPHY.title2.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
      textAlign: 'center',
      marginBottom: SPACING.s6,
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
