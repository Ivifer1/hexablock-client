import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { VictoryResultSummary } from '../../application/value-objects';
import {
  BORDER_WIDTH,
  COMPONENT_SIZE,
  ICON_SIZE,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';
import { CheckCircleIcon, StarIcon } from '../ui-icons/LevelSelectionIcons';
import {
  HexHeroBadgeSvg,
  LayersStackIcon,
  SparkleBadgeIcon,
} from '../ui-icons/OutcomeIcons';
import { formatOutcomeNumber } from './formatters';

export interface TargetBadgeRenderProps {
  readonly fillColor: string;
  readonly innerFillColor: string;
  readonly strokeColor: string;
  readonly size: number;
}

export interface VictoryResultRenderContext {
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly accentColor: string;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly targetBadgeRenderer?: (props: TargetBadgeRenderProps) => ReactNode;
}

export type VictoryResultRenderer = (
  result: VictoryResultSummary,
  ctx: VictoryResultRenderContext,
) => ReactNode;

export type VictoryResultRendererRegistry = Readonly<Record<string, VictoryResultRenderer>>;

const DEFAULT_MAX_STARS = 3;

function LevelStarsResultBlock({
  result,
  ctx,
}: {
  readonly result: { readonly stars: number; readonly maxStars?: number };
  readonly ctx: VictoryResultRenderContext;
}) {
  const styles = useMemo(
    () => createStyles(ctx.theme, ctx.accentColor),
    [ctx.theme, ctx.accentColor],
  );
  const maxStars = Math.max(1, result.maxStars ?? DEFAULT_MAX_STARS);
  const centerIndex = Math.floor(maxStars / 2);
  const clampedStars = Math.max(0, Math.min(maxStars, result.stars));
  const starsAccessibility = ctx.textCatalog.resolve(
    { key: 'levels.stars', parameters: { n: clampedStars } },
    ctx.locale,
  );

  return (
    <View testID="victory-result-level-stars" style={styles.block}>
      <View
        testID="victory-stars-row"
        accessibilityLabel={starsAccessibility}
        style={styles.starsRow}
      >
        {Array.from({ length: maxStars }).map((_, index) => {
          const isCenter = maxStars % 2 === 1 && index === centerIndex;
          return (
            <View
              key={`victory-star-${index + 1}`}
              style={isCenter ? styles.centerStarSlot : undefined}
            >
              <StarIcon
                filled={index < clampedStars}
                color={ctx.theme.warning}
                emptyColor={ctx.theme.borderStrong}
                size={isCenter ? COMPONENT_SIZE.starHero : COMPONENT_SIZE.starLarge}
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}

function ObjectivesResultBlock({
  result,
  ctx,
}: {
  readonly result: { readonly goalsCompleted: number; readonly goalsTotal: number };
  readonly ctx: VictoryResultRenderContext;
}) {
  const styles = useMemo(
    () => createStyles(ctx.theme, ctx.accentColor),
    [ctx.theme, ctx.accentColor],
  );
  const ratio =
    result.goalsTotal > 0
      ? Math.min(1, Math.max(0, result.goalsCompleted / result.goalsTotal))
      : 1;
  const percent = Math.round(ratio * 100);
  const goalsText = ctx.textCatalog.resolve(
    {
      key: 'common.goals_progress',
      parameters: { done: result.goalsCompleted, total: result.goalsTotal },
    },
    ctx.locale,
  );

  return (
    <View testID="victory-result-objectives" style={styles.objectivesBlock}>
      <View style={styles.objectivesHeader}>
        <View style={styles.objectivesLabelGroup}>
          <LayersStackIcon color={ctx.accentColor} size={ICON_SIZE.sm} />
          <Text style={styles.objectivesTitle}>{goalsText}</Text>
        </View>
        <Text style={styles.objectivesPercent}>{`${percent}%`}</Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${percent}%` }]} />
      </View>
    </View>
  );
}

function TargetValueResultBlock({
  result,
  ctx,
}: {
  readonly result: { readonly targetTileValue: number };
  readonly ctx: VictoryResultRenderContext;
}) {
  const styles = useMemo(
    () => createStyles(ctx.theme, ctx.accentColor),
    [ctx.theme, ctx.accentColor],
  );
  const formattedTile = formatOutcomeNumber(result.targetTileValue, ctx.locale);
  const targetText = ctx.textCatalog.resolve(
    {
      key: 'victory.target_tile',
      parameters: { value: formattedTile },
    },
    ctx.locale,
  );
  const badgeProps: TargetBadgeRenderProps = {
    fillColor: ctx.theme.primary,
    innerFillColor: blendHex(ctx.theme.primary, ctx.theme.primaryFg, TINT_RATIO.subtle),
    strokeColor: blendHex(ctx.theme.primary, ctx.theme.primaryHover, TINT_RATIO.medium),
    size: COMPONENT_SIZE.hexTileHero,
  };

  return (
    <View testID="victory-result-target-value" style={styles.targetBlock}>
      <View style={styles.hexHeroWrap}>
        {ctx.targetBadgeRenderer ? (
          ctx.targetBadgeRenderer(badgeProps)
        ) : (
          <HexHeroBadgeSvg {...badgeProps} />
        )}
        <View style={styles.hexHeroContent}>
          <Text style={styles.hexHeroValue}>{result.targetTileValue}</Text>
          <SparkleBadgeIcon color={ctx.theme.primaryFg} size={ICON_SIZE.xs} />
        </View>
      </View>

      <Text style={styles.targetCaption}>{targetText}</Text>
      <View style={styles.divider} />
    </View>
  );
}

function CustomResultBlock({
  result,
  ctx,
}: {
  readonly result: { readonly metrics: readonly { readonly key: string; readonly label: import('../../application/value-objects').I18nKeyDTO; readonly value: number }[] };
  readonly ctx: VictoryResultRenderContext;
}) {
  const styles = useMemo(
    () => createStyles(ctx.theme, ctx.accentColor),
    [ctx.theme, ctx.accentColor],
  );

  return (
    <View testID="victory-result-custom" style={styles.customRow}>
      {result.metrics.map((metric) => (
        <View
          key={metric.key}
          testID={`victory-custom-metric-${metric.key}`}
          style={styles.customTile}
        >
          <View style={styles.customHeader}>
            <CheckCircleIcon color={ctx.accentColor} size={ICON_SIZE.xs} />
            <Text style={styles.customLabel}>
              {ctx.textCatalog.resolve(metric.label, ctx.locale)}
            </Text>
          </View>
          <Text style={styles.customValue}>
            {formatOutcomeNumber(metric.value, ctx.locale)}
          </Text>
        </View>
      ))}
    </View>
  );
}

export const DEFAULT_VICTORY_RESULT_RENDERERS: VictoryResultRendererRegistry = {
  LEVEL_STARS: (result, ctx) => (
    <LevelStarsResultBlock
      result={result as { readonly stars: number; readonly maxStars?: number }}
      ctx={ctx}
    />
  ),
  OBJECTIVES: (result, ctx) => (
    <ObjectivesResultBlock
      result={result as { readonly goalsCompleted: number; readonly goalsTotal: number }}
      ctx={ctx}
    />
  ),
  TARGET_VALUE: (result, ctx) => (
    <TargetValueResultBlock
      result={result as { readonly targetTileValue: number }}
      ctx={ctx}
    />
  ),
  SCORE_ONLY: () => null,
  CUSTOM: (result, ctx) => (
    <CustomResultBlock
      result={
        result as {
          readonly metrics: readonly {
            readonly key: string;
            readonly label: import('../../application/value-objects').I18nKeyDTO;
            readonly value: number;
          }[];
        }
      }
      ctx={ctx}
    />
  ),
};

export function renderVictoryResultSummary(
  result: VictoryResultSummary,
  ctx: VictoryResultRenderContext,
  registry: VictoryResultRendererRegistry = DEFAULT_VICTORY_RESULT_RENDERERS,
): ReactNode {
  const renderer = Object.prototype.hasOwnProperty.call(registry, result.kind)
    ? registry[result.kind]
    : Object.prototype.hasOwnProperty.call(DEFAULT_VICTORY_RESULT_RENDERERS, result.kind)
      ? DEFAULT_VICTORY_RESULT_RENDERERS[result.kind]
      : undefined;
  if (renderer) {
    return renderer(result, ctx);
  }
  const withMetrics = result as { readonly metrics?: readonly unknown[] };
  if (Array.isArray(withMetrics.metrics) && withMetrics.metrics.length > 0) {
    return DEFAULT_VICTORY_RESULT_RENDERERS.CUSTOM(result, ctx);
  }
  return null;
}

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    block: {
      width: '100%',
      alignItems: 'center',
    },
    starsRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'center',
      gap: SPACING.s3,
      paddingTop: SPACING.s2,
    },
    centerStarSlot: {
      marginBottom: SPACING.s2,
    },
    objectivesBlock: {
      width: '100%',
      gap: SPACING.s2,
    },
    objectivesHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s2,
    },
    objectivesLabelGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    objectivesTitle: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    objectivesPercent: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '700',
      color: accentColor,
    },
    progressTrack: {
      width: '100%',
      height: COMPONENT_SIZE.progressTrackHeight,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surfaceSubdued,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: RADIUS.full,
      backgroundColor: accentColor,
    },
    targetBlock: {
      width: '100%',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    hexHeroWrap: {
      width: COMPONENT_SIZE.hexTileHero,
      height: COMPONENT_SIZE.hexTileHero,
      alignItems: 'center',
      justifyContent: 'center',
      ...theme.shadowGlowPrimary,
    },
    hexHeroContent: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s1,
    },
    hexHeroValue: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: TYPOGRAPHY.title2.lineHeight,
      fontWeight: '800',
      color: theme.primaryFg,
    },
    targetCaption: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    divider: {
      width: '100%',
      height: COMPONENT_SIZE.dividerHeight,
      backgroundColor: theme.borderDefault,
    },
    customRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      width: '100%',
      gap: SPACING.s3,
    },
    customTile: {
      flex: 1,
      minWidth: COMPONENT_SIZE.statTileMinWidth,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.lg,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s3,
      alignItems: 'center',
      gap: SPACING.s1,
    },
    customHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s1,
    },
    customLabel: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: TYPOGRAPHY.caption.fontWeight,
      color: theme.textSecondary,
      letterSpacing: LETTER_SPACING.overline,
    },
    customValue: {
      fontSize: TYPOGRAPHY.title2.fontSize,
      lineHeight: TYPOGRAPHY.title2.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
    },
  });
}
