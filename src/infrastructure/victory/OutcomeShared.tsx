import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { OutcomeStatDTO } from '../../application/dtos';
import {
  BORDER_WIDTH,
  COMPONENT_SIZE,
  ICON_SIZE,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import type { AppButtonVariantStrategy } from '../ui';
import { CheckCircleIcon } from '../ui-icons/LevelSelectionIcons';
import {
  ClockOutlineIcon,
  LinesGridIcon,
  MergesDotsIcon,
  MovesOutlineIcon,
  TrophyIcon,
} from '../ui-icons/OutcomeIcons';
import {
  formatCompactDuration,
  formatElapsedSeconds,
  formatOutcomeNumber,
} from './formatters';

export type OutcomeStatIconRenderer = (color: string, theme?: Theme) => ReactNode;

export type OutcomeStatValueFormatter = (
  value: number,
  locale: SupportedLocale,
) => string;

export const DEFAULT_STAT_ICON_RENDERERS: Readonly<
  Record<string, OutcomeStatIconRenderer>
> = {
  MOVES: (color) => <MovesOutlineIcon color={color} size={ICON_SIZE.xs} />,
  TIME: (color, theme) => (
    <ClockOutlineIcon color={theme?.textSecondary ?? color} size={ICON_SIZE.xs} />
  ),
  CLUSTER: (color) => <MergesDotsIcon color={color} size={ICON_SIZE.xs} />,
  GRID: (color) => <LinesGridIcon color={color} size={ICON_SIZE.xs} />,
  CHECK: (color) => <CheckCircleIcon color={color} size={ICON_SIZE.xs} />,
};

export const DEFAULT_STAT_FORMATTERS: Readonly<
  Record<string, OutcomeStatValueFormatter>
> = {
  NUMBER: (value, locale) => formatOutcomeNumber(value, locale),
  DURATION_SECONDS: (value) => formatElapsedSeconds(value),
  DURATION_SHORT: (value) => formatCompactDuration(value),
  PERCENT: (value) => `${Math.round(value)}%`,
  RAW: (value) => String(value),
};

export const elevatedSecondaryButtonVariant: AppButtonVariantStrategy = (theme) => ({
  backgroundColor: theme.surface,
  borderColor: theme.borderDefault,
  borderWidth: BORDER_WIDTH.thin,
  textColor: theme.textPrimary,
  iconColor: theme.primary,
  fontWeight: '700',
  shadowStyle: theme.shadowLow,
});

function formatStatValue(
  stat: OutcomeStatDTO,
  locale: SupportedLocale,
  formatters: Readonly<Record<string, OutcomeStatValueFormatter>>,
): string {
  if (typeof stat.value === 'string') {
    return stat.value;
  }
  const formatter =
    (stat.format ? formatters[stat.format] : undefined) ?? formatters.NUMBER;
  return formatter ? formatter(stat.value, locale) : formatOutcomeNumber(stat.value, locale);
}

export interface NewRecordPillProps {
  readonly label: string;
  readonly theme: Theme;
  readonly testID?: string;
}

/**
 * In-game golden record badge reused verbatim from EndlessFeedbackBanner.tsx
 * so celebrating a personal best feels identical during and after a match.
 */
export function NewRecordPill({ label, theme, testID }: NewRecordPillProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View testID={testID} style={styles.recordPill}>
      <Text style={styles.recordPillStar}>★</Text>
      <Text style={styles.recordPillText}>{label}</Text>
    </View>
  );
}

export interface OutcomeScoreHeroBlockProps {
  readonly label: string;
  readonly formattedScore: string;
  readonly scoreUnit: string;
  readonly isNewBest?: boolean;
  readonly newBestLabel?: string | null;
  readonly bestScoreText?: string | null;
  readonly theme: Theme;
  readonly testIDPrefix: string;
}

/**
 * Standardized centered score block shared across Victory and Defeat cards.
 */
export function OutcomeScoreHeroBlock({
  label,
  formattedScore,
  scoreUnit,
  isNewBest = false,
  newBestLabel,
  bestScoreText,
  theme,
  testIDPrefix,
}: OutcomeScoreHeroBlockProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View testID={`${testIDPrefix}-score-block`} style={styles.scoreBlock}>
      <Text style={styles.scoreLabel}>{label}</Text>
      <View style={styles.scoreRow}>
        <Text testID={`${testIDPrefix}-score-value`} style={styles.scoreValue}>
          {formattedScore}
        </Text>
        <Text style={styles.scoreUnit}>{scoreUnit}</Text>
      </View>

      {isNewBest && newBestLabel ? (
        <NewRecordPill
          testID={`${testIDPrefix}-new-best-badge`}
          label={newBestLabel}
          theme={theme}
        />
      ) : bestScoreText ? (
        <View
          testID={
            testIDPrefix === 'victory'
              ? 'victory-best-value'
              : `${testIDPrefix}-best-row`
          }
          style={styles.bestPill}
        >
          <TrophyIcon color={theme.primary} size={ICON_SIZE.xs} />
          <Text style={styles.bestText}>{bestScoreText}</Text>
        </View>
      ) : null}
    </View>
  );
}

export interface OutcomeStatGridProps {
  readonly stats: readonly OutcomeStatDTO[];
  readonly accentColor?: string;
  readonly theme: Theme;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly testIDPrefix: string;
  readonly iconRenderers?: Readonly<Record<string, OutcomeStatIconRenderer>>;
  readonly valueFormatters?: Readonly<Record<string, OutcomeStatValueFormatter>>;
}

export function OutcomeStatGrid({
  stats,
  theme,
  textCatalog,
  locale,
  testIDPrefix,
  iconRenderers = DEFAULT_STAT_ICON_RENDERERS,
  valueFormatters = DEFAULT_STAT_FORMATTERS,
}: OutcomeStatGridProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);

  if (stats.length === 0) {
    return null;
  }

  return (
    <View testID={`${testIDPrefix}-stats-grid`} style={styles.statsRow}>
      {stats.map((stat) => {
        const renderIcon = iconRenderers[stat.icon] ?? DEFAULT_STAT_ICON_RENDERERS.CHECK;
        const sublabelText = stat.sublabel
          ? textCatalog.resolve(stat.sublabel, locale)
          : null;

        return (
          <View
            key={stat.key}
            testID={`${testIDPrefix}-stat-${stat.key}`}
            style={styles.statTile}
          >
            <View style={styles.statHeader}>
              {renderIcon(theme.primary, theme)}
              <Text style={styles.statLabel} numberOfLines={1}>
                {textCatalog.resolve(stat.label, locale)}
              </Text>
            </View>
            <Text style={styles.statValue}>
              {formatStatValue(stat, locale, valueFormatters)}
            </Text>
            {sublabelText ? (
              <Text
                style={
                  stat.sublabelAccent
                    ? styles.statSublabelAccent
                    : styles.statSublabel
                }
                numberOfLines={1}
              >
                {sublabelText}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export interface ModeContextPillProps {
  readonly modeLabel: string;
  readonly levelLabel?: string | null;
  readonly accentColor?: string;
  readonly theme: Theme;
  readonly testID?: string;
}

export function ModeContextPill({
  modeLabel,
  levelLabel,
  theme,
  testID = 'outcome-mode-pill',
}: ModeContextPillProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const text = levelLabel ? `${modeLabel} · ${levelLabel}` : modeLabel;

  return (
    <View testID={testID} style={styles.modePill}>
      <Text style={styles.modePillText}>{text}</Text>
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    scoreBlock: {
      width: '100%',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    scoreLabel: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.wide,
    },
    scoreRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: SPACING.s1,
    },
    scoreValue: {
      fontSize: TYPOGRAPHY.scoreHero.fontSize,
      lineHeight: TYPOGRAPHY.scoreHero.lineHeight,
      fontWeight: TYPOGRAPHY.scoreHero.fontWeight,
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    scoreUnit: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    recordPill: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s1,
      backgroundColor: theme.warning,
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.s3,
      paddingVertical: 5,
    },
    recordPillStar: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '900',
      color: theme.primaryFg,
    },
    recordPillText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '900',
      color: theme.primaryFg,
      letterSpacing: LETTER_SPACING.wide,
      textTransform: 'uppercase',
    },
    bestPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s1 + 2,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s1 + 1,
    },
    bestText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    statsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      width: '100%',
      gap: SPACING.s2,
    },
    statTile: {
      flex: 1,
      minWidth: COMPONENT_SIZE.statTileMinWidth,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.lg,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s2 + 2,
      alignItems: 'center',
      gap: SPACING.s1,
    },
    statHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s1,
    },
    statLabel: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: TYPOGRAPHY.caption.fontWeight,
      color: theme.textSecondary,
    },
    statValue: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: TYPOGRAPHY.title2.lineHeight,
      fontWeight: '800',
      color: theme.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    statSublabel: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: TYPOGRAPHY.caption.fontWeight,
      color: theme.textSecondary,
    },
    statSublabelAccent: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
      color: theme.primary,
    },
    modePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    modePillText: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
    },
  });
}
