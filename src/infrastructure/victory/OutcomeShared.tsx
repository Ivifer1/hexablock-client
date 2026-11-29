import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { OutcomeStatDTO } from '../../application/value-objects';
import {
  BORDER_WIDTH,
  COMPONENT_SIZE,
  ICON_SIZE,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';
import type { AppButtonVariantStrategy } from '../ui';
import { CheckCircleIcon } from '../ui-icons/LevelSelectionIcons';
import {
  ClockOutlineIcon,
  LinesGridIcon,
  MergesDotsIcon,
  MovesOutlineIcon,
} from '../ui-icons/OutcomeIcons';
import {
  formatCompactDuration,
  formatElapsedSeconds,
  formatOutcomeNumber,
} from './formatters';

export type OutcomeStatIconRenderer = (color: string) => ReactNode;

export type OutcomeStatValueFormatter = (
  value: number,
  locale: SupportedLocale,
) => string;

export const DEFAULT_STAT_ICON_RENDERERS: Readonly<
  Record<string, OutcomeStatIconRenderer>
> = {
  MOVES: (color) => <MovesOutlineIcon color={color} size={ICON_SIZE.xs} />,
  TIME: (color) => <ClockOutlineIcon color={color} size={ICON_SIZE.xs} />,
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
  fontWeight: '600',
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

export interface OutcomeStatGridProps {
  readonly stats: readonly OutcomeStatDTO[];
  readonly accentColor: string;
  readonly theme: Theme;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly testIDPrefix: string;
  readonly iconRenderers?: Readonly<Record<string, OutcomeStatIconRenderer>>;
  readonly valueFormatters?: Readonly<Record<string, OutcomeStatValueFormatter>>;
}

export function OutcomeStatGrid({
  stats,
  accentColor,
  theme,
  textCatalog,
  locale,
  testIDPrefix,
  iconRenderers = DEFAULT_STAT_ICON_RENDERERS,
  valueFormatters = DEFAULT_STAT_FORMATTERS,
}: OutcomeStatGridProps) {
  const styles = useMemo(() => createStyles(theme, accentColor), [theme, accentColor]);

  if (stats.length === 0) {
    return null;
  }

  return (
    <View testID={`${testIDPrefix}-stats-grid`} style={styles.statsRow}>
      {stats.map((stat) => {
        const iconColor = stat.icon === 'TIME' ? theme.textSecondary : accentColor;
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
              {renderIcon(iconColor)}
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
  readonly accentColor: string;
  readonly theme: Theme;
  readonly testID?: string;
}

export function ModeContextPill({
  modeLabel,
  levelLabel,
  accentColor,
  theme,
  testID = 'outcome-mode-pill',
}: ModeContextPillProps) {
  const styles = useMemo(() => createStyles(theme, accentColor), [theme, accentColor]);
  const text = levelLabel ? `${modeLabel} · ${levelLabel}` : modeLabel;

  return (
    <View testID={testID} style={styles.modePill}>
      <View style={styles.modeDot} />
      <Text style={styles.modePillText}>{text}</Text>
    </View>
  );
}

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    statsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      width: '100%',
      gap: SPACING.s3,
    },
    statTile: {
      flex: 1,
      minWidth: COMPONENT_SIZE.statTileMinWidth,
      borderRadius: RADIUS.lg,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s2,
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
      fontWeight: '700',
      color: theme.textPrimary,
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
      color: accentColor,
    },
    modePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
      backgroundColor: blendHex(theme.surfaceSubdued, accentColor, TINT_RATIO.subtle),
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s1,
    },
    modeDot: {
      width: COMPONENT_SIZE.modeDot,
      height: COMPONENT_SIZE.modeDot,
      borderRadius: RADIUS.full,
      backgroundColor: accentColor,
    },
    modePillText: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.textPrimary,
    },
  });
}
