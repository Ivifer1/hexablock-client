import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { BackendConnectionStatus } from '../../application/dtos';
import { BORDER_WIDTH, RADIUS, SPACING, type ButtonSize, type Theme } from '../theme';
import { AppButton, AppLogo } from '../ui';
import { SessionActionIcon } from '../ui-icons/MenuIcons';

export interface HomeHeaderProps {
  readonly sessionLabel: string;
  readonly hasSession: boolean;
  readonly backendStatus?: BackendConnectionStatus;
  readonly sessionButtonSize?: ButtonSize;
  readonly fontScale: number;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onPressSession: () => void;
}

function resolveBackendDotColor(status: BackendConnectionStatus, theme: Theme): string {
  switch (status) {
    case 'ONLINE':
      return theme.success;
    case 'CONNECTING':
      return theme.warning;
    case 'LOCAL':
    case 'OFFLINE':
      return theme.textTertiary;
  }
}

export function HomeHeader({
  sessionLabel,
  hasSession,
  backendStatus = 'OFFLINE',
  sessionButtonSize = 's',
  fontScale,
  theme,
  isDark,
  onPressSession,
}: HomeHeaderProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const brandSize = Math.round(34 * fontScale);
  const dotColor = resolveBackendDotColor(backendStatus, theme);

  return (
    <View style={styles.header}>
      <AppLogo size={brandSize} testID="home-brand-logo" />

      <AppButton
        testID="home-session-button"
        label={sessionLabel}
        variant="outline"
        size={sessionButtonSize}
        fontScale={fontScale}
        theme={theme}
        isDark={isDark}
        onPress={onPressSession}
        style={styles.sessionButton}
        leftIcon={({ color, size }) => (
          <SessionActionIcon hasSession={hasSession} color={color} size={size} />
        )}
        badge={
          <View
            testID="home-session-active-dot"
            accessibilityLabel={`backend-status-${backendStatus.toLowerCase()}`}
            style={[styles.sessionActiveDot, { backgroundColor: dotColor }]}
          />
        }
      />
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
      gap: SPACING.s2,
    },
    sessionButton: {
      maxWidth: '58%',
      flexShrink: 0,
    },
    sessionActiveDot: {
      position: 'absolute',
      top: -2,
      right: -2,
      width: 11,
      height: 11,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thick,
      borderColor: theme.bg,
    },
  });
}
