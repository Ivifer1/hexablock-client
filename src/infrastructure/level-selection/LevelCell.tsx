import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LevelSelectionItemDTO } from '../../application/value-objects';
import { AnimatedScale, MOTION_SPRINGS, useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  COMPONENT_SIZE,
  ICON_SIZE,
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

const DEFAULT_MAX_STARS = 3;

export interface LevelCellProps {
  readonly item: LevelSelectionItemDTO;
  readonly showsStars: boolean;
  readonly maxStars?: number;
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
  maxStars = DEFAULT_MAX_STARS,
  levelLabel,
  lockedLabel,
  completedLabel,
  starsLabel,
  accentColor,
  theme,
  isDark,
  onPress,
}: LevelCellProps) {
  const [isPressed, setIsPressed] = useState(false);
  const reduceMotion = useReducedMotion();
  const styles = useMemo(
    () => createStyles(theme, accentColor, isDark),
    [theme, accentColor, isDark],
  );

  const isLocked = item.status === 'LOCKED';
  const isAvailable = item.status === 'AVAILABLE';
  const isCompleted = item.status === 'COMPLETED';
  const safeMaxStars = Math.max(1, maxStars);
  const clampedStars = Math.max(0, Math.min(safeMaxStars, item.stars));

  const accessibilitySummary = isLocked
    ? `${levelLabel}, ${lockedLabel}`
    : isCompleted
      ? showsStars
        ? `${levelLabel}, ${completedLabel}, ${starsLabel}`
        : `${levelLabel}, ${completedLabel}`
      : levelLabel;

  return (
    <AnimatedScale
      scale={isPressed ? 0.94 : 1}
      spring={MOTION_SPRINGS.snappy}
      reduceMotion={reduceMotion}
    >
      <Pressable
        testID={`level-cell-${item.levelNumber}`}
        accessibilityRole="button"
        accessibilityLabel={accessibilitySummary}
        accessibilityState={{ disabled: false }}
        onPress={onPress}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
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
              <LockIcon color={theme.textTertiary} size={ICON_SIZE.sm} />
            </View>
          ) : null}

          {isAvailable ? (
            <View
              testID={`level-cell-available-${item.levelNumber}`}
              style={styles.availableBadge}
            >
              <PlayTriangleIcon color={theme.primaryFg} size={COMPONENT_SIZE.progressDot} />
            </View>
          ) : null}

          {isCompleted ? (
            <View testID={`level-cell-check-${item.levelNumber}`}>
              <CheckCircleIcon color={theme.success} size={ICON_SIZE.sm} />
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
              {Array.from({ length: safeMaxStars }, (_, index) => index + 1).map(
                (starIndex) => (
                  <StarIcon
                    key={starIndex}
                    filled={starIndex <= clampedStars}
                    color={theme.warning}
                    emptyColor={theme.borderStrong}
                    size={ICON_SIZE.xs}
                  />
                ),
              )}
            </View>
          ) : null}

          {isCompleted && !showsStars ? (
            <Text numberOfLines={1} style={styles.completedText}>
              {completedLabel}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </AnimatedScale>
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
      opacity: 0.9,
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
