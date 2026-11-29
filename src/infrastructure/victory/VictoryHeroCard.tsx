import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { VictoryViewDTO } from '../../application/value-objects';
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
  SparkleBadgeIcon,
  TrendUpIcon,
  TrophyIcon,
} from '../ui-icons/OutcomeIcons';
import { formatOutcomeNumber } from './formatters';
import { ModeContextPill, OutcomeStatGrid } from './OutcomeShared';
import {
  renderVictoryResultSummary,
  type VictoryResultRendererRegistry,
} from './resultBlockRenderers';

export interface VictoryHeroCardProps {
  readonly view: VictoryViewDTO;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly resultRenderers?: VictoryResultRendererRegistry;
}

export function VictoryHeroCard({
  view,
  accentColor,
  theme,
  isDark,
  textCatalog,
  locale,
  resultRenderers,
}: VictoryHeroCardProps) {
  const styles = useMemo(() => createStyles(theme, accentColor), [theme, accentColor]);
  const titleText = textCatalog.resolve(view.title, locale);
  const scoreLabel = textCatalog.resolve('common.score', locale);
  const scoreUnit = textCatalog.resolve(view.scoreUnit ?? { key: 'common.pts' }, locale);
  const formattedScore = formatOutcomeNumber(view.score, locale);
  const newBestLabel = textCatalog.resolve('common.new_best', locale);
  const newTagLabel = textCatalog.resolve('common.new_tag', locale);

  const modeLabel = view.modeName ? textCatalog.resolve(view.modeName, locale) : null;
  const levelLabel =
    view.levelNumber !== null && view.levelNumber !== undefined
      ? textCatalog.resolve(
          { key: 'common.level_n', parameters: { n: view.levelNumber } },
          locale,
        )
      : null;

  const newBestDeltaText =
    view.newBestDelta !== null && view.newBestDelta !== undefined
      ? textCatalog.resolve(
          {
            key: 'victory.new_best_delta',
            parameters: { value: formatOutcomeNumber(view.newBestDelta, locale) },
          },
          locale,
        )
      : null;

  const bestScoreText =
    view.bestScore !== null && view.bestScore !== undefined
      ? textCatalog.resolve(
          {
            key: 'common.best_value',
            parameters: { value: formatOutcomeNumber(view.bestScore, locale) },
          },
          locale,
        )
      : null;

  const secondaryStats = view.secondaryStats ?? [];
  const showTopNewBestBanner = view.isNewBest && !newBestDeltaText;

  return (
    <View style={styles.wrapper}>
      <View testID="victory-top-header" style={styles.topHeader}>
        {showTopNewBestBanner ? (
          <View testID="victory-new-best-badge" style={styles.topNewBestPill}>
            <SparkleBadgeIcon color={theme.primary} size={ICON_SIZE.xs} />
            <Text style={styles.topNewBestText}>{newBestLabel}</Text>
          </View>
        ) : (
          <View testID="victory-emblem" style={styles.emblemHalo}>
            <View style={styles.emblemCircle}>
              <TrophyIcon color={theme.primary} size={ICON_SIZE.lg} />
            </View>
          </View>
        )}

        <Text testID="victory-title" accessibilityRole="header" style={styles.title}>
          {titleText}
        </Text>

        {modeLabel ? (
          <ModeContextPill
            testID="victory-mode-pill"
            modeLabel={modeLabel}
            levelLabel={levelLabel}
            accentColor={accentColor}
            theme={theme}
          />
        ) : null}
      </View>

      <View testID="victory-hero-card" style={styles.card}>
        {renderVictoryResultSummary(
          view.result,
          {
            theme,
            isDark,
            accentColor,
            textCatalog,
            locale,
          },
          resultRenderers,
        )}

        <View testID="victory-score-block" style={styles.scoreBlock}>
          <Text style={styles.scoreLabel}>{scoreLabel}</Text>
          <View style={styles.scoreRow}>
            <Text testID="victory-score-value" style={styles.scoreValue}>
              {formattedScore}
            </Text>
            <Text style={styles.scoreUnit}>{scoreUnit}</Text>
          </View>
        </View>

        {newBestDeltaText ? (
          <View testID="victory-new-best-badge" style={styles.deltaPill}>
            <TrendUpIcon color={theme.primary} size={ICON_SIZE.xs} />
            <Text style={styles.deltaText}>{newBestDeltaText}</Text>
          </View>
        ) : null}

        {bestScoreText ? (
          <View testID="victory-best-value" style={styles.bestPill}>
            <TrophyIcon color={theme.primary} size={ICON_SIZE.sm} />
            <Text style={styles.bestText}>{bestScoreText}</Text>
            {view.isNewBest ? (
              <View style={styles.newTagPill}>
                <Text style={styles.newTagText}>{newTagLabel}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <OutcomeStatGrid
          stats={secondaryStats}
          accentColor={theme.primary}
          theme={theme}
          textCatalog={textCatalog}
          locale={locale}
          testIDPrefix="victory"
        />
      </View>
    </View>
  );
}

function createStyles(theme: Theme, accentColor: string) {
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
      backgroundColor: blendHex(theme.bg, theme.borderDefault, TINT_RATIO.strong),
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
    topNewBestPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
      backgroundColor: blendHex(theme.surfaceSubdued, theme.primary, TINT_RATIO.soft),
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s2,
    },
    topNewBestText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
      textTransform: 'uppercase',
      letterSpacing: LETTER_SPACING.wide,
    },
    title: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      lineHeight: TYPOGRAPHY.title1.lineHeight,
      fontWeight: TYPOGRAPHY.title1.fontWeight,
      color: theme.textPrimary,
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
    scoreUnit: {
      fontSize: TYPOGRAPHY.bodyMedium.fontSize,
      lineHeight: TYPOGRAPHY.bodyMedium.lineHeight,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    deltaPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.s2,
      backgroundColor: theme.surfaceSubdued,
      borderRadius: RADIUS.full,
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s2,
    },
    deltaText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.primary,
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
  });
}
