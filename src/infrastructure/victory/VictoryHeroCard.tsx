import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { VictoryViewDTO } from '../../application/dtos';
import {
  BORDER_WIDTH,
  COMPONENT_SIZE,
  ICON_SIZE,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  type Theme,
} from '../theme';
import { EmblemMedal, type EmblemShapeStrategy } from '../ui';
import { TrophyIcon } from '../ui-icons/OutcomeIcons';
import { formatOutcomeNumber } from './formatters';
import {
  ModeContextPill,
  OutcomeScoreHeroBlock,
  OutcomeStatGrid,
} from './OutcomeShared';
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
  readonly emblemShapeStrategy?: EmblemShapeStrategy;
}

const EMBLEM_SIZE = 64;

export function VictoryHeroCard({
  view,
  accentColor,
  theme,
  isDark,
  textCatalog,
  locale,
  resultRenderers,
  emblemShapeStrategy,
}: VictoryHeroCardProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const titleText = textCatalog.resolve(view.title, locale);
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
  const isLevelStars = view.result.kind === 'LEVEL_STARS';
  const resultSummaryNode = renderVictoryResultSummary(
    view.result,
    {
      theme,
      isDark,
      accentColor,
      textCatalog,
      locale,
    },
    resultRenderers,
  );

  return (
    <View style={styles.wrapper}>
      <View testID="victory-top-header" style={styles.topHeader}>
        {isLevelStars ? resultSummaryNode : null}

        <EmblemMedal
          testID="victory-emblem"
          color={theme.primary}
          size={EMBLEM_SIZE}
          isDark={isDark}
          shapeStrategy={emblemShapeStrategy}
          icon={<TrophyIcon color={theme.primaryFg} size={ICON_SIZE.lg + 2} />}
        />

        <Text testID="victory-title" accessibilityRole="header" style={styles.title}>
          {titleText}
        </Text>

        {modeLabel ? (
          <ModeContextPill
            testID="victory-mode-pill"
            modeLabel={modeLabel}
            levelLabel={levelLabel}
            theme={theme}
          />
        ) : null}
      </View>

      <View testID="victory-hero-card" style={styles.card}>
        <OutcomeScoreHeroBlock
          label={scoreLabel}
          formattedScore={formattedScore}
          scoreUnit={scoreUnit}
          isNewBest={view.isNewBest}
          newBestLabel={newBestDeltaText ?? newBestLabel}
          bestScoreText={bestScoreText}
          theme={theme}
          testIDPrefix="victory"
        />

        {!isLevelStars && resultSummaryNode ? (
          <>
            <View style={styles.divider} />
            {resultSummaryNode}
          </>
        ) : null}

        <OutcomeStatGrid
          stats={secondaryStats}
          theme={theme}
          textCatalog={textCatalog}
          locale={locale}
          testIDPrefix="victory"
        />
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
    title: {
      fontSize: TYPOGRAPHY.title1.fontSize,
      lineHeight: TYPOGRAPHY.title1.lineHeight,
      fontWeight: '800',
      color: theme.textPrimary,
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
  });
}
