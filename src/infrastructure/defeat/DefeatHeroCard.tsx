import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { DefeatViewDTO } from '../../application/value-objects';
import {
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
import {
  CloseMarkIcon,
  HexTileIcon,
  LayersStackIcon,
  LevelsGridIcon,
  LightbulbIcon,
  TrophyIcon,
} from '../ui-icons/OutcomeIcons';
import { formatOutcomeNumber } from '../victory/formatters';
import { ModeContextPill, OutcomeStatGrid } from '../victory/OutcomeShared';

export interface DefeatEmblemIconProps {
  readonly color: string;
  readonly size: number;
}

export interface DefeatHeroCardProps {
  readonly view: DefeatViewDTO;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly emblemIconRenderer?: (props: DefeatEmblemIconProps) => ReactNode;
}

export function DefeatHeroCard({
  view,
  accentColor,
  theme,
  textCatalog,
  locale,
  emblemIconRenderer,
}: DefeatHeroCardProps) {
  const isNeutral = view.tone === 'NEUTRAL';
  const haloTint = isNeutral ? accentColor : theme.danger;
  const styles = useMemo(
    () => createStyles(theme, accentColor, haloTint),
    [theme, accentColor, haloTint],
  );

  const titleText = textCatalog.resolve(view.title, locale);
  const reasonText = textCatalog.resolve(view.reasonLabel, locale);
  const scoreLabel = textCatalog.resolve('common.score', locale);
  const scoreUnit = textCatalog.resolve(view.scoreUnit ?? { key: 'common.pts' }, locale);
  const formattedScore = formatOutcomeNumber(view.score, locale);
  const newTagLabel = textCatalog.resolve('common.new_tag', locale);
  const newBestLabel = textCatalog.resolve('common.new_best', locale);

  const modeLabel = view.modeName ? textCatalog.resolve(view.modeName, locale) : null;
  const levelLabel =
    view.levelNumber !== null && view.levelNumber !== undefined
      ? textCatalog.resolve(
          { key: 'common.level_n', parameters: { n: view.levelNumber } },
          locale,
        )
      : null;

  const hasGoals = view.completedGoals !== null && view.totalGoals !== null;
  const completedGoals = view.completedGoals ?? 0;
  const totalGoals = view.totalGoals ?? 0;
  const goalsRatio =
    totalGoals > 0 ? Math.min(1, Math.max(0, completedGoals / totalGoals)) : 0;
  const goalsPercent = Math.round(goalsRatio * 100);

  const goalsHeading = textCatalog.resolve('common.goals', locale);
  const goalsRatioText = hasGoals
    ? textCatalog.resolve(
        {
          key: 'common.goals_ratio',
          parameters: { done: completedGoals, total: totalGoals },
        },
        locale,
      )
    : null;
  const goalsAccessibility = hasGoals
    ? textCatalog.resolve(
        {
          key: 'common.goals_progress',
          parameters: { done: completedGoals, total: totalGoals },
        },
        locale,
      )
    : undefined;
  const remainingGoalsText = view.remainingGoalsLabel
    ? textCatalog.resolve(view.remainingGoalsLabel, locale)
    : null;

  const bestScoreText =
    view.bestScore !== null
      ? textCatalog.resolve(
          {
            key: hasGoals ? 'common.best_personal_value' : 'common.best_value',
            parameters: { value: formatOutcomeNumber(view.bestScore, locale) },
          },
          locale,
        )
      : null;

  const tipText = view.tipMessage ? textCatalog.resolve(view.tipMessage, locale) : null;
  const gridSummaryLabel = textCatalog.resolve('defeat.grid_summary', locale);

  return (
    <View style={styles.wrapper}>
      <View testID="defeat-top-header" style={styles.topHeader}>
        <View testID="defeat-emblem" style={styles.emblemHalo}>
          <View style={styles.emblemCircle}>
            {isNeutral ? (
              emblemIconRenderer ? (
                emblemIconRenderer({ color: accentColor, size: ICON_SIZE.lg })
              ) : (
                <HexTileIcon color={accentColor} size={ICON_SIZE.lg} />
              )
            ) : (
              <View style={styles.defeatHexWrap}>
                {emblemIconRenderer ? (
                  emblemIconRenderer({ color: theme.borderStrong, size: ICON_SIZE.xl })
                ) : (
                  <HexTileIcon color={theme.borderStrong} size={ICON_SIZE.xl} />
                )}
                <View style={styles.defeatCenterBadge}>
                  <CloseMarkIcon color={theme.primaryFg} size={ICON_SIZE.xs} />
                </View>
              </View>
            )}
          </View>
          {isNeutral ? (
            <View style={styles.neutralMiniBadge}>
              <CloseMarkIcon color={theme.danger} size={ICON_SIZE.xs} />
            </View>
          ) : null}
        </View>

        {modeLabel ? (
          <ModeContextPill
            testID="defeat-mode-pill"
            modeLabel={modeLabel}
            levelLabel={levelLabel}
            accentColor={accentColor}
            theme={theme}
          />
        ) : null}

        <View style={styles.headerText}>
          <Text testID="defeat-title" accessibilityRole="header" style={styles.title}>
            {titleText}
          </Text>
          <Text testID="defeat-reason" style={styles.reason}>
            {reasonText}
          </Text>
        </View>
      </View>

      <View testID="defeat-hero-card" style={styles.card}>
        {hasGoals ? (
          <>
            <View
              testID="defeat-goals-row"
              accessibilityLabel={goalsAccessibility}
              style={styles.goalsBlock}
            >
              <View style={styles.goalsHeaderRow}>
                <View style={styles.goalsTitleGroup}>
                  <LayersStackIcon color={accentColor} size={ICON_SIZE.sm} />
                  <Text style={styles.goalsHeading}>{goalsHeading}</Text>
                </View>
                <Text style={styles.goalsRatioValue}>{goalsRatioText}</Text>
              </View>

              <View
                testID="defeat-goals-progress-bar"
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: totalGoals, now: completedGoals }}
                style={styles.progressTrack}
              >
                <View style={[styles.progressFill, { width: `${goalsPercent}%` }]} />
              </View>

              <View style={styles.goalsFooterRow}>
                {remainingGoalsText ? (
                  <Text style={styles.remainingText}>{remainingGoalsText}</Text>
                ) : (
                  <View />
                )}
                <Text style={styles.goalsPercent}>{`${goalsPercent}%`}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View testID="defeat-score-block" style={styles.horizontalScoreRow}>
              <View style={styles.horizontalScoreMeta}>
                <Text style={styles.scoreLabel}>{scoreLabel}</Text>
                {bestScoreText ? (
                  <Text testID="defeat-best-row" style={styles.personalBestText}>
                    {bestScoreText}
                  </Text>
                ) : null}
              </View>
              <View style={styles.scoreRow}>
                <Text testID="defeat-score-value" style={styles.scoreValueCompact}>
                  {formattedScore}
                </Text>
                <Text style={styles.scoreUnit}>{scoreUnit}</Text>
              </View>
            </View>

            {tipText ? (
              <View testID="defeat-tip-box" style={styles.tipCard}>
                <View style={styles.tipIconBadge}>
                  <LightbulbIcon color={accentColor} size={ICON_SIZE.sm} />
                </View>
                <Text style={styles.tipCardText}>{tipText}</Text>
              </View>
            ) : null}
          </>
        ) : (
          <>
            <View testID="defeat-score-block" style={styles.scoreBlock}>
              <Text style={styles.scoreLabel}>{scoreLabel}</Text>
              <View style={styles.scoreRow}>
                <Text testID="defeat-score-value" style={styles.scoreValue}>
                  {formattedScore}
                </Text>
                <Text style={styles.scoreUnit}>{scoreUnit}</Text>
              </View>
            </View>

            {view.isNewBest ? (
              <View testID="defeat-new-best-badge" style={styles.newBestPill}>
                <Text style={styles.newBestText}>{newBestLabel}</Text>
              </View>
            ) : null}

            {bestScoreText ? (
              <View testID="defeat-best-row" style={styles.bestPill}>
                <TrophyIcon color={accentColor} size={ICON_SIZE.sm} />
                <Text style={styles.bestText}>{bestScoreText}</Text>
                {view.isNewBest ? (
                  <View style={styles.newTagPill}>
                    <Text style={styles.newTagText}>{newTagLabel}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {view.secondaryStats && view.secondaryStats.length > 0 ? (
              <OutcomeStatGrid
                stats={view.secondaryStats}
                accentColor={accentColor}
                theme={theme}
                textCatalog={textCatalog}
                locale={locale}
                testIDPrefix="defeat"
              />
            ) : null}

            {tipText ? (
              <View testID="defeat-tip-box" style={styles.tipPill}>
                <LightbulbIcon color={accentColor} size={ICON_SIZE.sm} />
                <Text style={styles.tipPillText}>{tipText}</Text>
              </View>
            ) : null}
          </>
        )}
      </View>

      {view.showsGridSummary && hasGoals && totalGoals > 0 ? (
        <View testID="defeat-grid-summary" style={styles.gridSummaryCard}>
          <View style={styles.gridSummaryLabelGroup}>
            <LevelsGridIcon color={theme.textSecondary} size={ICON_SIZE.sm} />
            <Text style={styles.gridSummaryLabel}>{gridSummaryLabel}</Text>
          </View>
          <View style={styles.gridDotsRow}>
            {Array.from({ length: totalGoals }).map((_, index) => (
              <View
                key={`grid-dot-${index + 1}`}
                testID={`defeat-grid-dot-${index + 1}`}
                style={[
                  styles.gridDot,
                  index < completedGoals ? styles.gridDotFilled : styles.gridDotEmpty,
                ]}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function createStyles(theme: Theme, accentColor: string, haloTint: string) {
  return StyleSheet.create({
    wrapper: {
      width: '100%',
      gap: SPACING.s3,
    },
    topHeader: {
      width: '100%',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    emblemHalo: {
      width: COMPONENT_SIZE.emblemHalo,
      height: COMPONENT_SIZE.emblemHalo,
      borderRadius: RADIUS.full,
      backgroundColor: blendHex(theme.bg, haloTint, TINT_RATIO.soft),
      alignItems: 'center',
      justifyContent: 'center',
    },
    emblemCircle: {
      width: COMPONENT_SIZE.emblemBadge,
      height: COMPONENT_SIZE.emblemBadge,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surface,
      alignItems: 'center',
      justifyContent: 'center',
      ...theme.shadowMedium,
    },
    neutralMiniBadge: {
      position: 'absolute',
      right: SPACING.s2,
      bottom: SPACING.s2,
      width: COMPONENT_SIZE.emblemMiniBadge,
      height: COMPONENT_SIZE.emblemMiniBadge,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surface,
      alignItems: 'center',
      justifyContent: 'center',
      ...theme.shadowLow,
    },
    defeatHexWrap: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    defeatCenterBadge: {
      position: 'absolute',
      width: COMPONENT_SIZE.emblemMiniBadge,
      height: COMPONENT_SIZE.emblemMiniBadge,
      borderRadius: RADIUS.full,
      backgroundColor: theme.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerText: {
      alignItems: 'center',
      gap: SPACING.s1,
    },
    title: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      lineHeight: TYPOGRAPHY.title1.lineHeight,
      fontWeight: TYPOGRAPHY.title1.fontWeight,
      color: theme.textPrimary,
      textAlign: 'center',
    },
    reason: {
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      fontWeight: TYPOGRAPHY.body.fontWeight,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    card: {
      width: '100%',
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s4,
      alignItems: 'center',
      gap: SPACING.s3,
      ...theme.shadowMedium,
    },
    goalsBlock: {
      width: '100%',
      gap: SPACING.s2,
    },
    goalsHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s2,
    },
    goalsTitleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    goalsHeading: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.wide,
    },
    goalsRatioValue: {
      fontSize: TYPOGRAPHY.subtitle.fontSize,
      lineHeight: TYPOGRAPHY.subtitle.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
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
    goalsFooterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s2,
    },
    remainingText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: TYPOGRAPHY.caption.fontWeight,
      color: theme.textSecondary,
      flexShrink: 1,
    },
    goalsPercent: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: accentColor,
    },
    divider: {
      width: '100%',
      height: COMPONENT_SIZE.dividerHeight,
      backgroundColor: theme.borderDefault,
    },
    horizontalScoreRow: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s3,
    },
    horizontalScoreMeta: {
      gap: SPACING.s1,
      flexShrink: 1,
    },
    personalBestText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: TYPOGRAPHY.caption.fontWeight,
      color: theme.textSecondary,
    },
    scoreBlock: {
      alignItems: 'center',
      gap: SPACING.s1,
    },
    scoreLabel: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '600',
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
    },
    scoreValueCompact: {
      fontSize: TYPOGRAPHY.display.fontSize,
      lineHeight: TYPOGRAPHY.display.lineHeight,
      fontWeight: '800',
      color: theme.textPrimary,
    },
    scoreUnit: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    newBestPill: {
      backgroundColor: blendHex(theme.surfaceSubdued, theme.warning, TINT_RATIO.soft),
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.s3,
      paddingVertical: SPACING.s1,
    },
    newBestText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.warning,
      letterSpacing: LETTER_SPACING.overline,
    },
    bestPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s2,
    },
    bestText: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    newTagPill: {
      backgroundColor: blendHex(theme.surfaceSubdued, accentColor, TINT_RATIO.soft),
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.s2,
      paddingVertical: SPACING.s1,
    },
    newTagText: {
      fontSize: TYPOGRAPHY.overline.fontSize,
      lineHeight: TYPOGRAPHY.overline.lineHeight,
      fontWeight: TYPOGRAPHY.overline.fontWeight,
      color: theme.textPrimary,
      letterSpacing: LETTER_SPACING.overline,
    },
    tipPill: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s2,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s2,
    },
    tipPillText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '500',
      color: theme.textSecondary,
      flexShrink: 1,
    },
    tipCard: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s3,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.lg,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s3,
    },
    tipIconBadge: {
      width: COMPONENT_SIZE.tipIconBadge,
      height: COMPONENT_SIZE.tipIconBadge,
      borderRadius: RADIUS.full,
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.soft),
      alignItems: 'center',
      justifyContent: 'center',
    },
    tipCardText: {
      flex: 1,
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '500',
      color: theme.textPrimary,
    },
    gridSummaryCard: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.lg,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s3,
      gap: SPACING.s3,
    },
    gridSummaryLabelGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
      flexShrink: 1,
    },
    gridSummaryLabel: {
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      fontWeight: '500',
      color: theme.textSecondary,
    },
    gridDotsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    gridDot: {
      width: COMPONENT_SIZE.progressDot,
      height: COMPONENT_SIZE.progressDot,
      borderRadius: RADIUS.full,
    },
    gridDotFilled: {
      backgroundColor: accentColor,
    },
    gridDotEmpty: {
      backgroundColor: theme.borderDefault,
    },
  });
}
