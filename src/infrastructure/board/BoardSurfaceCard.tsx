import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  BORDER_WIDTH,
  COMPONENT_SIZE,
  LETTER_SPACING,
  LIGHT_THEME,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  resolveAccentColor,
  type Theme,
} from '../theme';

export interface BoardSurfaceCardProps {
  readonly children: ReactNode;
  readonly theme?: Theme;
  readonly accentColor?: string;
  readonly headerTitle?: string;
  readonly headerBadge?: string;
  readonly showStatusDot?: boolean;
  readonly testID?: string;
}

/**
 * BoardSurfaceCard (Infrastructure Layer)
 *
 * Reusable 2D Flat elevated card container for the central game board,
 * aligned with Stitch screens 09a–09d. Variant-agnostic: renders an optional
 * header (dot, uppercase title, pill badge) strictly from props and theme tokens.
 */
export function BoardSurfaceCard({
  children,
  theme = LIGHT_THEME,
  accentColor,
  headerTitle,
  headerBadge,
  showStatusDot = true,
  testID = 'board-surface-card',
}: BoardSurfaceCardProps) {
  const resolvedAccent = resolveAccentColor(accentColor, theme);
  const hasHeader = Boolean(headerTitle || headerBadge);

  return (
    <View
      testID={testID}
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.borderDefault,
        },
        theme.shadowLow,
      ]}
    >
      {hasHeader ? (
        <View testID={`${testID}-header`} style={styles.headerRow}>
          <View style={styles.titleGroup}>
            {showStatusDot && headerTitle ? (
              <View
                testID={`${testID}-status-dot`}
                style={[styles.statusDot, { backgroundColor: resolvedAccent }]}
              />
            ) : null}
            {headerTitle ? (
              <Text
                testID={`${testID}-title`}
                numberOfLines={1}
                style={[styles.headerTitle, { color: theme.textSecondary }]}
              >
                {headerTitle}
              </Text>
            ) : null}
          </View>
          {headerBadge ? (
            <View
              testID={`${testID}-badge`}
              style={[
                styles.badge,
                {
                  backgroundColor: blendHex(theme.surface, resolvedAccent, TINT_RATIO.subtle),
                  borderColor: blendHex(theme.borderDefault, resolvedAccent, TINT_RATIO.medium),
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[styles.badgeText, { color: resolvedAccent }]}
              >
                {headerBadge}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View testID={`${testID}-stage`} style={styles.boardStage}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: COMPONENT_SIZE.cardMaxWidth,
    borderRadius: RADIUS.xl,
    borderWidth: BORDER_WIDTH.thin,
    padding: SPACING.s4,
    gap: SPACING.s3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.s2,
    paddingHorizontal: SPACING.s1,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s2,
    flexShrink: 1,
  },
  statusDot: {
    width: COMPONENT_SIZE.modeDot,
    height: COMPONENT_SIZE.modeDot,
    borderRadius: RADIUS.full,
  },
  headerTitle: {
    ...TYPOGRAPHY.overline,
    letterSpacing: LETTER_SPACING.wide,
    textTransform: 'uppercase',
    flexShrink: 1,
  },
  badge: {
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thin,
    paddingHorizontal: SPACING.s2,
    paddingVertical: SPACING.s1 / 2,
  },
  badgeText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
  },
  boardStage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
