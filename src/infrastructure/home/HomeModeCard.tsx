import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { IAssetResolver, ITextCatalog, SupportedLocale } from '../../application/ports';
import type { I18nKeyDTO } from '../../application/dtos';
import type { HomeLayoutMetrics } from '../homeLayout';
import type { ModeIconComponent } from '../mode-icons';
import { AnimatedFade } from '../motion';
import { BORDER_WIDTH, RADIUS, SPACING, TYPOGRAPHY, resolveAccentColor, type Theme } from '../theme';
import {
  formatHomeProgress,
  type HomeProgressFormatterMap,
} from './progressFormatters';
import { renderModeIcon, withAlpha, type ExtendedHomeModeDTO } from './shared';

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
  isDark,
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
            height: layout.descriptionHeight,
          },
        ]}
        numberOfLines={2}
        ellipsizeMode="tail"
      >
        {textCatalog.resolve(mode.description, locale)}
      </Text>

      <View style={[styles.metadataRow, { minHeight: layout.metadataRowHeight }]}>
        <View
          testID="home-entry-kind-badge"
          style={[
            styles.entryKindBadge,
            {
              backgroundColor: theme.surfaceSubdued,
              borderColor: theme.borderDefault,
            },
          ]}
        >
          <Text
            style={[styles.entryKindText, { fontSize: Math.round(11 * layout.fontScale) }]}
            numberOfLines={1}
          >
            {entryKindLabel}
          </Text>
        </View>

        {progressLabel ? (
          <View
            testID="home-progress-badge"
            style={[
              styles.progressBadge,
              {
                minHeight: layout.progressBadgeMinHeight,
                backgroundColor: withAlpha(accent, isDark ? '2B' : '1A'),
                borderColor: withAlpha(accent, isDark ? '66' : '4D'),
              },
            ]}
          >
            <Text
              style={[
                styles.progressBadgeText,
                { color: accent, fontSize: 11 * layout.fontScale },
              ]}
              numberOfLines={1}
            >
              {progressLabel}
            </Text>
          </View>
        ) : null}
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
      marginTop: SPACING.s1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      flexWrap: 'wrap',
      gap: SPACING.s2,
    },
    entryKindBadge: {
      paddingHorizontal: SPACING.s2 + 2,
      paddingVertical: 2,
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
    },
    entryKindText: {
      color: theme.textSecondary,
      fontWeight: '600',
    },
    progressBadge: {
      borderRadius: RADIUS.full,
      borderWidth: BORDER_WIDTH.thin,
      paddingHorizontal: SPACING.s3,
      paddingVertical: 2,
      justifyContent: 'center',
    },
    progressBadgeText: {
      fontWeight: '700',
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
