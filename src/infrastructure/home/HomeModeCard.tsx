import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { IAssetResolver, ITextCatalog, SupportedLocale } from '../../application/ports';
import type { I18nKeyDTO } from '../../application/dtos';
import type { HomeLayoutMetrics } from '../homeLayout';
import type { ModeIconComponent } from '../mode-icons';
import { AnimatedFade } from '../motion';
import { RADIUS, SPACING, TYPOGRAPHY, resolveAccentColor, type Theme } from '../theme';
import { Skeleton } from '../ui';
import { TrophyIcon } from '../ui-icons/OutcomeIcons';
import {
  formatHomeNumber,
  formatHomeProgress,
  type HomeProgressFormatterMap,
} from './progressFormatters';
import { renderModeIcon, type ExtendedHomeModeDTO } from './shared';

export interface HomeModeCardProps {
  readonly mode: ExtendedHomeModeDTO;
  readonly shortLabel: string;
  readonly errorMessage: I18nKeyDTO | null;
  readonly transitionKey: string;
  readonly transitionDirection?: 1 | -1;
  readonly reduceMotion: boolean;
  readonly layout: HomeLayoutMetrics;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly modeIconResolver?: IAssetResolver<ModeIconComponent>;
  readonly progressFormatters?: HomeProgressFormatterMap;
}

export function HomeModeCard({
  mode,
  shortLabel,
  errorMessage,
  transitionKey,
  transitionDirection = 1,
  reduceMotion,
  layout,
  theme,
  textCatalog,
  locale,
  modeIconResolver,
  progressFormatters,
}: HomeModeCardProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const accent = resolveAccentColor(mode.accentColor, theme);
  const entryKindLabel = textCatalog.resolve(mode.entryKindLabel, locale);
  const progressLabel = formatHomeProgress(
    mode.progress,
    textCatalog,
    locale,
    progressFormatters,
  );
  const resolvedError =
    errorMessage ?? (mode.progress.kind === 'ERROR' ? (mode.progress.message ?? null) : null);

  const hasCustomFormatter = Boolean(
    progressFormatters &&
      Object.prototype.hasOwnProperty.call(progressFormatters, mode.progress.kind),
  );
  const isLevelsProgress =
    !hasCustomFormatter &&
    mode.progress.kind === 'LEVELS' &&
    typeof mode.progress.completed === 'number' &&
    typeof mode.progress.total === 'number' &&
    mode.progress.total > 0;
  const isBestProgress =
    !hasCustomFormatter &&
    mode.progress.kind === 'BEST' &&
    typeof mode.progress.value === 'number';
  const isEmptyProgress = !hasCustomFormatter && mode.progress.kind === 'NONE';
  const isLoadingProgress = !hasCustomFormatter && mode.progress.kind === 'LOADING';

  const progressAccessibilityLabel = progressLabel
    ? `${entryKindLabel}, ${progressLabel}`
    : entryKindLabel;

  const progressValueSize = Math.round(12 * layout.fontScale);
  const progressBestValueSize = Math.round(13 * layout.fontScale);
  const progressLabelSize = Math.round(12 * layout.fontScale);

  const renderProgressIndicator = () => {
    if (isLevelsProgress) {
      const done = mode.progress.completed as number;
      const total = mode.progress.total as number;
      const ratio = Math.max(0, Math.min(1, done / total));
      const levelsUnit = textCatalog.resolve('home.progress_levels_unit', locale);

      return (
        <View
          testID="home-progress-indicator"
          accessible
          accessibilityLabel={progressAccessibilityLabel}
          style={styles.levelsBlock}
        >
          <View style={styles.levelsTextRow}>
            <Text
              style={[
                styles.progressAccentValue,
                { color: accent, fontSize: progressValueSize },
              ]}
              numberOfLines={1}
            >
              {`${done}/${total}`}
            </Text>
            <Text
              style={[styles.progressMutedLabel, { fontSize: progressLabelSize }]}
              numberOfLines={1}
            >
              {levelsUnit}
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: theme.borderDefault }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(ratio * 100)}%`,
                  backgroundColor: accent,
                },
              ]}
            />
          </View>
        </View>
      );
    }

    if (isBestProgress) {
      const formattedBest = formatHomeNumber(mode.progress.value as number, locale);
      const bestLabel = textCatalog.resolve('home.progress_best_label', locale);

      return (
        <View
          testID="home-progress-indicator"
          accessible
          accessibilityLabel={progressAccessibilityLabel}
          style={styles.bestRow}
        >
          <TrophyIcon color={accent} size={Math.round(14 * layout.fontScale)} />
          <Text
            style={[styles.progressMutedLabel, { fontSize: progressLabelSize }]}
            numberOfLines={1}
          >
            {bestLabel}
          </Text>
          <Text
            style={[
              styles.progressAccentValue,
              { color: accent, fontSize: progressBestValueSize },
            ]}
            numberOfLines={1}
          >
            {formattedBest}
          </Text>
        </View>
      );
    }

    if (isLoadingProgress) {
      return (
        <View
          testID="home-progress-indicator"
          accessible
          accessibilityLabel={progressAccessibilityLabel}
          style={styles.bestRow}
        >
          <Skeleton
            testID="home-progress-skeleton"
            width={92}
            height={Math.round(14 * layout.fontScale)}
            radius={RADIUS.full}
            theme={theme}
          />
        </View>
      );
    }

    if (progressLabel) {
      return (
        <View
          testID="home-progress-indicator"
          accessible
          accessibilityLabel={progressAccessibilityLabel}
          style={styles.bestRow}
        >
          <Text
            style={[
              isEmptyProgress ? styles.progressEmptyText : styles.progressMutedLabel,
              { fontSize: progressLabelSize },
            ]}
            numberOfLines={1}
          >
            {progressLabel}
          </Text>
        </View>
      );
    }

    return null;
  };

  return (
    <AnimatedFade
      key={transitionKey}
      triggerKey={transitionKey}
      animateOnMount
      fromOpacity={0.2}
      fromTranslateX={transitionDirection * 14}
      durationMs={170}
      reduceMotion={reduceMotion}
      style={styles.container}
    >
      <View
        testID="home-selected-mode-pill"
        style={[
          styles.modePill,
          {
            minHeight: layout.modePillMinHeight,
          },
        ]}
      >
        {renderModeIcon(
          mode,
          accent,
          Math.round(24 * layout.fontScale),
          true,
          modeIconResolver,
        )}
        <Text
          style={[
            styles.modePillText,
            {
              fontSize: Math.round(22 * layout.fontScale),
              lineHeight: Math.round(26 * layout.fontScale),
            },
          ]}
          numberOfLines={1}
        >
          {shortLabel}
        </Text>
      </View>

      <Text
        style={[
          styles.description,
          {
            fontSize: layout.descriptionFontSize,
            lineHeight: layout.descriptionLineHeight,
            maxHeight: layout.descriptionHeight,
          },
        ]}
        numberOfLines={2}
        ellipsizeMode="tail"
      >
        {textCatalog.resolve(mode.description, locale)}
      </Text>

      <View style={[styles.metadataRow, { minHeight: layout.metadataRowHeight }]}>
        {renderProgressIndicator()}
      </View>

      {resolvedError ? (
        <Text testID="home-progress-error" style={styles.errorHint}>
          {textCatalog.resolve(resolvedError, locale)}
        </Text>
      ) : null}
    </AnimatedFade>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    container: {
      width: '100%',
      alignItems: 'center',
    },
    modePill: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s2,
      paddingHorizontal: SPACING.s2,
      paddingVertical: SPACING.s1,
    },
    modePillText: {
      color: theme.textPrimary,
      fontWeight: '800',
      letterSpacing: -0.3,
    },
    description: {
      marginTop: SPACING.s1,
      color: theme.textSecondary,
      textAlign: 'center',
      paddingHorizontal: SPACING.s2,
    },
    metadataRow: {
      marginTop: SPACING.s2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    levelsBlock: {
      width: 152,
      alignItems: 'center',
      gap: 5,
    },
    levelsTextRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'center',
      gap: SPACING.s1,
    },
    bestRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },
    progressAccentValue: {
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    progressMutedLabel: {
      color: theme.textSecondary,
      fontWeight: '500',
    },
    progressEmptyText: {
      color: theme.textTertiary,
      fontWeight: '500',
    },
    progressTrack: {
      width: '100%',
      height: 3,
      borderRadius: RADIUS.full,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: RADIUS.full,
    },
    errorHint: {
      marginTop: SPACING.s1,
      color: theme.danger,
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '600',
      textAlign: 'center',
    },
  });
}
