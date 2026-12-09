import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SettingsSessionDTO } from '../../application/dtos';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton, UserAvatar } from '../ui';
import { SessionActionIcon } from '../ui-icons/MenuIcons';
import { LogoutIcon } from '../ui-icons/SettingsIcons';

export interface SettingsAccountCardProps {
  readonly eyebrowLabel: string;
  readonly session: SettingsSessionDTO;
  readonly authenticatedTitle: string;
  readonly guestLabel?: string;
  readonly signInLabel: string;
  readonly logoutLabel: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onPressSignIn: () => void;
  readonly onPressLogout: () => void;
}

export function SettingsAccountCard({
  eyebrowLabel,
  session,
  authenticatedTitle,
  guestLabel = 'Invitado',
  signInLabel,
  logoutLabel,
  theme,
  isDark,
  onPressSignIn,
  onPressLogout,
}: SettingsAccountCardProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View testID="settings-account-card" style={styles.card}>
      <Text style={styles.eyebrow}>{eyebrowLabel}</Text>

      {session.isAuthenticated ? (
        <View style={styles.authenticatedContent}>
          <View style={styles.profileRow}>
            <UserAvatar
              testID="settings-account-avatar-icon"
              isAuthenticated
              displayName={session.displayName ?? authenticatedTitle}
              theme={theme}
              isDark={isDark}
            />
            <View style={styles.profileInfo}>
              <Text style={styles.profileTitle} numberOfLines={1}>
                {authenticatedTitle}
              </Text>
              {session.secondaryText ? (
                <Text style={styles.profileSecondary} numberOfLines={1}>
                  {session.secondaryText}
                </Text>
              ) : null}
            </View>
          </View>

          <AppButton
            testID="settings-logout-button"
            label={logoutLabel}
            onPress={onPressLogout}
            theme={theme}
            isDark={isDark}
            variant="dangerOutline"
            size="m"
            shape="pill"
            fullWidth
            leftIcon={({ color, size }) => <LogoutIcon color={color} size={size} />}
          />
        </View>
      ) : (
        <View style={styles.authenticatedContent}>
          <View style={styles.profileRow}>
            <UserAvatar
              testID="settings-account-avatar-icon"
              isAuthenticated={false}
              theme={theme}
              isDark={isDark}
            />
            <View style={styles.profileInfo}>
              <Text style={styles.profileTitle} numberOfLines={1}>
                {guestLabel}
              </Text>
            </View>
          </View>

          <AppButton
            testID="settings-signin-button"
            label={signInLabel}
            onPress={onPressSignIn}
            theme={theme}
            isDark={isDark}
            variant="primary"
            size="m"
            shape="pill"
            fullWidth
            leftIcon={({ color, size }) => (
              <SessionActionIcon hasSession={false} color={color} size={size} />
            )}
          />
        </View>
      )}
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      padding: SPACING.s5,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      gap: SPACING.s3,
    },
    eyebrow: {
      fontSize: TYPOGRAPHY.overline.fontSize + 1,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: '800',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: theme.textSecondary,
    },
    authenticatedContent: {
      gap: SPACING.s4,
    },
    profileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
    },
    profileInfo: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    profileTitle: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      lineHeight: TYPOGRAPHY.subtitle.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    profileSecondary: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      color: theme.textSecondary,
    },
  });
}
