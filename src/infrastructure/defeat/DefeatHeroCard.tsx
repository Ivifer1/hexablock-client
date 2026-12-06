import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { DefeatViewDTO } from '../../application/dtos';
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
import {
  EmblemMedal,
  ShapeMarker,
  type EmblemShapeStrategy,
} from '../ui';
import {
  BlockedNoMovesIcon,
  CloseMarkIcon,
  CrownIcon,
  LayersStackIcon,
} from '../ui-icons/OutcomeIcons';
import { formatOutcomeNumber } from '../victory/formatters';
import {
  ModeContextPill,
  OutcomeScoreHeroBlock,
  OutcomeStatGrid,
} from '../victory/OutcomeShared';

export interface DefeatEmblemIconProps {
  readonly color: string;
  readonly size: number;
}

export interface DefeatHeroCardProps {
  readonly view: DefeatViewDTO;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark?: boolean;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly emblemIconRenderer?: (props: DefeatEmblemIconProps) => ReactNode;
  readonly emblemShapeStrategy?: EmblemShapeStrategy;
}

const EMBLEM_SIZE = 66;
const MARKER_SIZE = 12;

export function DefeatHeroCard({
  view,
  theme,
  isDark = false,
  textCatalog,
  locale,
  emblemIconRenderer,
  emblemShapeStrategy,
}: DefeatHeroCardProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);

  const titleText = textCatalog.resolve(view.title, locale);
  const reasonText = textCatalog.resolve(view.reasonLabel, locale);
  const scoreLabel = textCatalog.resolve('common.score', locale);
  const scoreUnit = textCatalog.resolve(view.scoreUnit ?? { key: 'common.pts' }, locale);
  const formattedScore = formatOutcomeNumber(view.score, locale);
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

  const bestHeading = textCatalog.resolve('common.best', locale);

  const showRecordProgress =
    !hasGoals && !view.isNewBest && view.bestScore !== null && view.bestScore > 0;
  const recordProgressPercent = showRecordProgress
    ? Math.min(100, Math.max(0, Math.round((view.score / (view.bestScore ?? 1)) * 100)))
    : 0;

  const emblemColor = view.isNewBest ? theme.warning : theme.danger;
  const emblemGlyph = emblemIconRenderer ? (
    emblemIconRenderer({ color: theme.primaryFg, size: ICON_SIZE.lg })
  ) : view.isNewBest ? (
    <CrownIcon color={theme.primaryFg} size={ICON_SIZE.lg + 2} />
  ) : hasGoals ? (
    <CloseMarkIcon color={theme.primaryFg} size={ICON_SIZE.lg} />
  ) : (
    <BlockedNoMovesIcon color={theme.primaryFg} size={ICON_SIZE.lg} />
  );

  return (
    <View style={styles.wrapper}>
      <View testID="defeat-top-header" style={styles.topHeader}>
        <EmblemMedal
          testID="defeat-emblem"
          color={emblemColor}
          size={EMBLEM_SIZE}
          isDark={isDark}
          shapeStrategy={emblemShapeStrategy}
          icon={emblemGlyph}
        />

        <View style={styles.headerText}>
          <Text testID="defeat-title" accessibilityRole="header" style={styles.title}>
            {titleText}
          </Text>
          <Text testID="defeat-reason" style={styles.reason}>
            {reasonText}
          </Text>
        </View>

        {modeLabel ? (
          <ModeContextPill
            testID="defeat-mode-pill"
            modeLabel={modeLabel}
            levelLabel={levelLabel}
            theme={theme}
          />
        ) : null}
      </View>

      <View testID="defeat-hero-card" style={styles.card}>
        <OutcomeScoreHeroBlock
          label={scoreLabel}
          formattedScore={formattedScore}
          scoreUnit={scoreUnit}
          isNewBest={view.isNewBest}
          newBestLabel={newBestLabel}
          bestScoreText={bestScoreText}
          theme={theme}
          testIDPrefix="defeat"
        />

        {hasGoals ? (
          <>
            <View style={styles.divider} />

            <View
              testID="defeat-goals-row"
              accessibilityLabel={goalsAccessibility}
              style={styles.progressSection}
            >
              <View style={styles.progressHeaderRow}>
                <View style={styles.progressTitleGroup}>
                  <LayersStackIcon color={theme.primary} size={ICON_SIZE.sm} />
                  <Text style={styles.progressHeading}>{goalsHeading}</Text>
                </View>
                <View style={styles.progressMetricsGroup}>
                  <Text style={styles.goalsRatioValue}>{goalsRatioText}</Text>
                  <Text style={styles.progressPercent}>{`${goalsPercent}%`}</Text>
                </View>
              </View>

              <View
                testID="defeat-goals-progress-bar"
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: totalGoals, now: completedGoals }}
                style={styles.progressTrack}
              >
                <View style={[styles.progressFill, { width: `${goalsPercent}%` }]} />
              </View>

              <View style={styles.progressFooterRow}>
                {remainingGoalsText ? (
                  <Text style={styles.remainingText}>{remainingGoalsText}</Text>
                ) : (
                  <View />
                )}
                {view.showsGridSummary && totalGoals > 0 ? (
                  <View testID="defeat-grid-summary" style={styles.gridMarkersRow}>
                    {Array.from({ length: totalGoals }).map((_, index) => (
                      <ShapeMarker
                        key={`grid-dot-${index + 1}`}
                        testID={`defeat-grid-dot-${index + 1}`}
                        size={MARKER_SIZE}
                        shapeStrategy={emblemShapeStrategy}
                        color={
                          index < completedGoals ? theme.primary : theme.borderStrong
                        }
                      />
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          </>
        ) : showRecordProgress ? (
          <>
            <View style={styles.divider} />

            <View style={styles.progressSection}>
              <View style={styles.progressHeaderRow}>
                <Text style={styles.progressHeading}>{bestHeading}</Text>
                <Text style={styles.progressPercent}>{`${recordProgressPercent}%`}</Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: `${recordProgressPercent}%` }]}
                />
              </View>
            </View>
          </>
        ) : null}

        {view.secondaryStats && view.secondaryStats.length > 0 ? (
          <OutcomeStatGrid
            stats={view.secondaryStats}
            theme={theme}
            textCatalog={textCatalog}
            locale={locale}
            testIDPrefix="defeat"
          />
        ) : null}
      </View>
    </View>
  );
}

function createStyles(theme: Theme) {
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
    headerText: {
      alignItems: 'center',
      gap: SPACING.s1,
    },
    title: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      lineHeight: TYPOGRAPHY.title1.lineHeight,
      fontWeight: '800',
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
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s4,
      alignItems: 'center',
      gap: SPACING.s3,
      ...theme.shadowMedium,
    },
    divider: {
      width: '100%',
      height: COMPONENT_SIZE.dividerHeight,
      backgroundColor: theme.borderDefault,
    },
    progressSection: {
      width: '100%',
      gap: SPACING.s2,
    },
    progressHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: SPACING.s2,
    },
    progressTitleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    progressMetricsGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
    },
    progressHeading: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.wide,
    },
    goalsRatioValue: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    progressPercent: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.primary,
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
      backgroundColor: theme.primary,
    },
    progressFooterRow: {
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
    gridMarkersRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s1,
    },
  });
}
