import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, type Theme } from '../theme';

export interface LevelProgressSummaryProps {
  readonly progressLabel: string;
  readonly completedCount: number;
  readonly totalCount: number;
  readonly accentColor: string;
  readonly theme: Theme;
}

export function LevelProgressSummary({
  progressLabel,
  completedCount,
  totalCount,
  accentColor,
  theme,
}: LevelProgressSummaryProps) {
  const styles = useMemo(() => createStyles(theme, accentColor), [theme, accentColor]);
  const ratio = totalCount > 0 ? Math.min(1, Math.max(0, completedCount / totalCount)) : 0;
  const percent = Math.round(ratio * 100);

  return (
    <View testID="level-progress-summary" style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.progressText}>{progressLabel}</Text>
        <Text style={styles.percentText}>{`${percent}%`}</Text>
      </View>

      <View
        testID="level-progress-bar-track"
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: totalCount, now: completedCount }}
        style={styles.track}
      >
        <View
          testID="level-progress-bar-fill"
          style={[styles.fill, { width: `${percent}%` }]}
        />
      </View>
    </View>
  );
}

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s4,
      gap: SPACING.s3,
      ...theme.shadowLow,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s2,
    },
    progressText: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      lineHeight: TYPOGRAPHY.subtitle.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
      flexShrink: 1,
    },
    percentText: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '700',
      color: accentColor,
    },
    track: {
      width: '100%',
      height: 10,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surfaceSubdued,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: RADIUS.full,
      backgroundColor: accentColor,
    },
  });
}
