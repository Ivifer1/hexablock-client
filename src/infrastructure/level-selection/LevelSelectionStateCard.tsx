import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme } from '../theme';
import { AppButton, Skeleton } from '../ui';
import { AlertCircleIcon } from '../ui-icons/LevelSelectionIcons';

export interface LevelSelectionStateCardProps {
  readonly kind: 'LOADING' | 'ERROR' | 'EMPTY';
  readonly message: string;
  readonly retryLabel?: string;
  readonly onRetry?: () => void;
  readonly theme: Theme;
  readonly isDark: boolean;
}

export function LevelSelectionStateCard({
  kind,
  message,
  retryLabel,
  onRetry,
  theme,
  isDark,
}: LevelSelectionStateCardProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View
      testID={`level-selection-state-${kind.toLowerCase()}`}
      style={styles.card}
    >
      {kind === 'LOADING' ? (
        <View
          testID="level-selection-loading-indicator"
          style={styles.skeletonGrid}
        >
          {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
            <Skeleton
              key={idx}
              width={56}
              height={56}
              radius={RADIUS.lg}
              theme={theme}
              isDark={isDark}
            />
          ))}
        </View>
      ) : null}

      {kind === 'ERROR' ? (
        <AlertCircleIcon color={theme.danger} size={32} />
      ) : null}

      <Text style={styles.message}>{message}</Text>

      {kind === 'ERROR' && retryLabel && onRetry ? (
        <AppButton
          testID="level-selection-retry-button"
          label={retryLabel}
          onPress={onRetry}
          theme={theme}
          isDark={isDark}
          variant="primary"
          size="m"
        />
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
      paddingHorizontal: SPACING.s5,
      paddingVertical: SPACING.s8,
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s4,
    },
    skeletonGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      maxWidth: 268,
      gap: SPACING.s3,
    },
    message: {
      fontSize: TYPOGRAPHY.bodyLg.fontSize,
      lineHeight: TYPOGRAPHY.bodyLg.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
      textAlign: 'center',
    },
  });
}
