import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { AppButton, UserAvatar } from '../ui';
import { SessionActionIcon } from '../ui-icons/MenuIcons';

export interface PointsProfileCardProps {
  readonly displayName: string | null;
  readonly isAuthenticated: boolean;
  readonly withAvatarBackground?: boolean;
  readonly guestLabel: string;
  readonly syncedHint: string;
  readonly guestHint: string;
  readonly signInLabel: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onOpenAuth: () => void;
}

export function PointsProfileCard({
  displayName,
  isAuthenticated,
  withAvatarBackground = true,
  guestLabel,
  syncedHint,
  guestHint,
  signInLabel,
  theme,
  isDark,
  onOpenAuth,
}: PointsProfileCardProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const title = isAuthenticated && displayName ? displayName : guestLabel;
  const subtitle = isAuthenticated ? syncedHint : guestHint;

  return (
    <View testID="points-profile-card" style={styles.card}>
      <View style={styles.profileRow}>
        <UserAvatar
          testID="points-profile-avatar-icon"
          isAuthenticated={isAuthenticated}
          displayName={displayName}
          withBackground={withAvatarBackground}
          theme={theme}
          isDark={isDark}
        />

        <View style={styles.profileInfo}>
          <Text style={styles.profileName} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.profileSub} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>
      </View>

      {!isAuthenticated ? (
        <View style={styles.signInWrap}>
          <AppButton
            testID="points-sign-in-button"
            label={signInLabel}
            onPress={onOpenAuth}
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
      ) : null}
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s5,
      gap: SPACING.s4,
      ...theme.shadowLow,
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
    profileName: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      lineHeight: TYPOGRAPHY.subtitle.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    profileSub: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      color: theme.textSecondary,
    },
    signInWrap: {
      marginTop: 0,
    },
  });
}
