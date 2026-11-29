import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LevelSelectionItemDTO } from '../../application/value-objects';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  blendHex,
  type Theme,
  withAlpha,
} from '../theme';
import {
  CheckCircleIcon,
  LockIcon,
  PlayTriangleIcon,
  StarIcon,
} from '../ui-icons/LevelSelectionIcons';

const MAX_STARS = 3;

export interface LevelCellProps {
  readonly item: LevelSelectionItemDTO;
  readonly showsStars: boolean;
  readonly levelLabel: string;
  readonly lockedLabel: string;
  readonly completedLabel: string;
  readonly starsLabel: string;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onPress: () => void;
}

export function LevelCell({
  item,
  showsStars,
  levelLabel,
  lockedLabel,
  completedLabel,
  starsLabel,
  accentColor,
  theme,
  isDark,
  onPress,
}: LevelCellProps) {
  const styles = useMemo(
    () => createStyles(theme, accentColor, isDark),
    [theme, accentColor, isDark],
  );

  const isLocked = item.status === 'LOCKED';
  const isAvailable = item.status === 'AVAILABLE';
  const isCompleted = item.status === 'COMPLETED';
  const clampedStars = Math.max(0, Math.min(MAX_STARS, item.stars));

  const accessibilitySummary = isLocked
    ? `${levelLabel}, ${lockedLabel}`
    : isCompleted
      ? showsStars
        ? `${levelLabel}, ${completedLabel}, ${starsLabel}`
        : `${levelLabel}, ${completedLabel}`
      : levelLabel;

  return (
    <Pressable
      testID={`level-cell-${item.levelNumber}`}
      accessibilityRole="button"
      accessibilityLabel={accessibilitySummary}
      accessibilityState={{ disabled: false }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.cell,
        isLocked && styles.cellLocked,
        isAvailable && styles.cellAvailable,
        isCompleted && styles.cellCompleted,
        pressed && styles.cellPressed,
      ]}
    >
      <View style={styles.topRow}>
        <Text
          numberOfLines={1}
          style={[
            styles.numberText,
            isLocked && styles.numberLocked,
            isAvailable && styles.numberAvailable,
          ]}
        >
          {item.levelNumber}
        </Text>

        {isLocked ? (
          <View testID={`level-cell-lock-${item.levelNumber}`}>
            <LockIcon color={theme.textTertiary} size={16} />
          </View>
        ) : null}

        {isAvailable ? (
          <View
            testID={`level-cell-available-${item.levelNumber}`}
            style={styles.availableBadge}
          >
            <PlayTriangleIcon color={theme.primaryFg} size={10} />
          </View>
        ) : null}

        {isCompleted ? (
          <View testID={`level-cell-check-${item.levelNumber}`}>
            <CheckCircleIcon color={theme.success} size={16} />
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        {isLocked ? (
          <Text numberOfLines={1} style={styles.lockedText}>
            {lockedLabel}
          </Text>
        ) : null}

        {isAvailable ? (
          <Text numberOfLines={1} style={styles.availableText}>
            {levelLabel}
          </Text>
        ) : null}

        {isCompleted && showsStars ? (
          <View
            testID={`level-cell-stars-${item.levelNumber}`}
            accessibilityLabel={starsLabel}
            style={styles.starsRow}
          >
            {[1, 2, 3].map((starIndex) => (
              <StarIcon
                key={starIndex}
                filled={starIndex <= clampedStars}
                color={theme.warning}
                emptyColor={theme.borderStrong}
                size={14}
              />
            ))}
          </View>
        ) : null}

        {isCompleted && !showsStars ? (
          <Text numberOfLines={1} style={styles.completedText}>
            {completedLabel}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function createStyles(theme: Theme, accentColor: string, isDark: boolean) {
  return StyleSheet.create({
    cell: {
      width: '100%',
      minHeight: 84,
      minWidth: SPACING.touchTargetMin,
      borderRadius: RADIUS.lg,
      backgroundColor: theme.surface,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      padding: SPACING.s3,
      justifyContent: 'space-between',
      ...theme.shadowLow,
    },
    cellLocked: {
      backgroundColor: theme.surfaceSubdued,
      borderColor: theme.borderDefault,
      shadowOpacity: 0,
      elevation: 0,
    },
    cellAvailable: {
      backgroundColor: blendHex(theme.surface, accentColor, isDark ? 0.16 : 0.08),
      borderWidth: BORDER_WIDTH.thick,
      borderColor: accentColor,
    },
    cellCompleted: {
      backgroundColor: theme.surface,
      borderColor: withAlpha(theme.success, isDark ? '66' : '55'),
    },
    cellPressed: {
      opacity: 0.86,
      transform: [{ scale: 0.97 }],
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s1,
    },
    numberText: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      lineHeight: TYPOGRAPHY.title1.lineHeight,
      fontWeight: '800',
      color: theme.textPrimary,
    },
    numberLocked: {
      color: theme.textTertiary,
    },
    numberAvailable: {
      color: accentColor,
    },
    availableBadge: {
      width: 22,
      height: 22,
      borderRadius: RADIUS.full,
      backgroundColor: accentColor,
      alignItems: 'center',
      justifyContent: 'center',
    },
    footer: {
      minHeight: 18,
      justifyContent: 'flex-end',
    },
    lockedText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: theme.textTertiary,
    },
    availableText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: accentColor,
    },
    completedText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: theme.success,
    },
    starsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
  });
}
