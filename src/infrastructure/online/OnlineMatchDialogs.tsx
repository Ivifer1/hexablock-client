import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BORDER_WIDTH,
  ICON_SIZE,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton, EmblemMedal } from '../ui';
import {
  HomeMenuIcon,
  PauseBarsIcon,
  PlayTriangleIcon,
} from '../ui-icons/PauseIcons';

const DIALOG_MAX_WIDTH = 326;
const EMBLEM_SIZE = 58;

export interface OnlineAbandonModalProps {
  readonly title: string;
  readonly body: string;
  readonly keepPlayingLabel: string;
  readonly abandonLabel: string;
  readonly busy: boolean;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

/**
 * Design-system confirmation dialog for forfeiting an active online duel,
 * matching PauseConfirmDialog geometry, EmblemMedal header, and button hierarchy.
 */
export function OnlineAbandonModal({
  title,
  body,
  keepPlayingLabel,
  abandonLabel,
  busy,
  theme,
  isDark,
  onCancel,
  onConfirm,
}: OnlineAbandonModalProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View testID="online-abandon-modal" style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
      <View style={styles.card}>
        <EmblemMedal
          color={theme.danger}
          size={EMBLEM_SIZE}
          isDark={isDark}
          icon={<HomeMenuIcon color={theme.primaryFg} size={ICON_SIZE.lg} />}
          style={styles.emblem}
        />
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.message}>{body}</Text>
        <View style={styles.rowActions}>
          <View style={styles.rowCell}>
            <AppButton
              testID="online-abandon-cancel-button"
              theme={theme}
              isDark={isDark}
              variant="secondary"
              size="m"
              fullWidth
              label={keepPlayingLabel}
              onPress={onCancel}
            />
          </View>
          <View style={styles.rowCell}>
            <AppButton
              testID="online-abandon-confirm-button"
              theme={theme}
              isDark={isDark}
              variant="danger"
              size="m"
              fullWidth
              disabled={busy}
              label={abandonLabel}
              onPress={onConfirm}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

export interface OnlinePauseModalProps {
  readonly title: string;
  readonly note: string;
  readonly resumeLabel: string;
  readonly abandonLabel: string;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onResume: () => void;
  readonly onRequestAbandon: () => void;
}

/**
 * Design-system pause overlay for an online duel, matching PauseOverlay
 * geometry and EmblemMedal while transparently noting that the online clock continues.
 */
export function OnlinePauseModal({
  title,
  note,
  resumeLabel,
  abandonLabel,
  accentColor,
  theme,
  isDark,
  onResume,
  onRequestAbandon,
}: OnlinePauseModalProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View testID="online-pause-modal" style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onResume} />
      <View style={styles.card}>
        <EmblemMedal
          color={accentColor}
          size={EMBLEM_SIZE}
          isDark={isDark}
          icon={<PauseBarsIcon color={theme.primaryFg} size={ICON_SIZE.lg} />}
          style={styles.emblem}
        />
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.message}>{note}</Text>
        <View style={styles.stackActions}>
          <AppButton
            testID="online-pause-resume-button"
            theme={theme}
            isDark={isDark}
            variant="primary"
            size="l"
            fullWidth
            leftIcon={({ color, size }) => <PlayTriangleIcon color={color} size={size} />}
            label={resumeLabel}
            onPress={onResume}
          />
          <AppButton
            testID="online-pause-abandon-button"
            theme={theme}
            isDark={isDark}
            variant="dangerOutline"
            size="m"
            fullWidth
            leftIcon={({ color, size }) => <HomeMenuIcon color={color} size={size} />}
            label={abandonLabel}
            onPress={onRequestAbandon}
          />
        </View>
      </View>
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    backdrop: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: theme.backdrop,
      alignItems: 'center',
      justifyContent: 'center',
      padding: SPACING.s5,
      zIndex: 80,
    },
    card: {
      width: '100%',
      maxWidth: DIALOG_MAX_WIDTH,
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s6,
      alignItems: 'center',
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
      color: theme.textSecondary,
      textAlign: 'center',
      marginBottom: SPACING.s6,
      paddingHorizontal: SPACING.s1,
    },
    rowActions: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
    },
    rowCell: {
      flex: 1,
    },
    stackActions: {
      width: '100%',
      gap: SPACING.s3,
    },
  });
}
