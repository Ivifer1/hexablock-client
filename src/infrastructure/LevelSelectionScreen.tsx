import { useEffect, useMemo, type ReactNode } from 'react';
import {
  BackHandler,
  Platform,
  StatusBar as RNStatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import type {
  ILevelSelectionController,
  ITextCatalog,
  IThemeController,
  SupportedLocale,
} from '../application/ports';
import type {
  LevelSelectionItemDTO,
  LevelSelectionViewDTO,
} from '../application/dtos';
import { computeHomeLayoutMetrics } from './homeLayout';
import { LevelCell } from './level-selection/LevelCell';
import { LevelProgressSummary } from './level-selection/LevelProgressSummary';
import {
  LevelLockedHintBanner,
  LevelOfflineBanner,
} from './level-selection/LevelSelectionBanners';
import { LevelSelectionHeader } from './level-selection/LevelSelectionHeader';
import { LevelSelectionStateCard } from './level-selection/LevelSelectionStateCard';
import { AnimatedFade, MOTION_TIMINGS, useReducedMotion } from './motion';
import { SPACING, resolveAccentColor, useTheme } from './theme';
import { MenuScreenShell } from './ui';

const GRID_COLUMNS = 3;

export interface LevelSelectionScreenProps {
  readonly view: LevelSelectionViewDTO;
  readonly controller: ILevelSelectionController;
  readonly textCatalog: ITextCatalog;
  readonly themeController?: IThemeController;
  readonly locale?: SupportedLocale;
  readonly headerAction?: ReactNode;
  readonly footerAction?: ReactNode;
}

function chunkLevels(
  levels: readonly LevelSelectionItemDTO[],
  columns: number,
): readonly (readonly LevelSelectionItemDTO[])[] {
  const rows: LevelSelectionItemDTO[][] = [];
  for (let index = 0; index < levels.length; index += columns) {
    rows.push(levels.slice(index, index + columns));
  }
  return rows;
}

export function LevelSelectionScreen({
  view,
  controller,
  textCatalog,
  themeController,
  locale = 'es',
  headerAction,
  footerAction,
}: LevelSelectionScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const reduceMotion = useReducedMotion();
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();

  const layout = computeHomeLayoutMetrics(
    viewportWidth,
    viewportHeight,
    Platform.OS,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0,
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      controller.goBack();
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [controller]);

  const accentColor = resolveAccentColor(view.accentColor, theme);
  const rows = useMemo(() => chunkLevels(view.levels, GRID_COLUMNS), [view.levels]);

  const title = textCatalog.resolve(view.title, locale);
  const subtitle = textCatalog.resolve(view.subtitle ?? { key: 'common.levels' }, locale);
  const backLabel = textCatalog.resolve(view.backLabel ?? { key: 'common.back' }, locale);
  const lockedLabel = textCatalog.resolve('levels.locked', locale);
  const completedLabel = textCatalog.resolve('levels.completed', locale);

  const canRetry = view.availableActions.includes('RETRY');
  const completedCount = view.completedCount ?? 0;
  const totalCount = view.totalCount ?? view.levels.length;
  const progressLabel = textCatalog.resolve(
    {
      key: 'common.levels_progress',
      parameters: { done: completedCount, total: totalCount },
    },
    locale,
  );

  return (
    <MenuScreenShell
      theme={theme}
      isDark={isDark}
      horizontalPadding={layout.horizontalPadding}
      topSafeInset={layout.topSafeInset}
      scrollable
      bodyPaddingBottom={layout.bottomSafeInset + SPACING.s6}
      transitionKey={view.gameId}
      bottomMenu={
        footerAction ? (
          <View
            testID="level-selection-footer-action"
            style={[
              styles.footerDock,
              {
                paddingHorizontal: layout.horizontalPadding,
                paddingBottom: Math.max(layout.bottomSafeInset, SPACING.s3),
              },
            ]}
          >
            <View style={styles.footerDockInner}>{footerAction}</View>
          </View>
        ) : undefined
      }
      header={
        <LevelSelectionHeader
          title={title}
          subtitle={subtitle}
          backLabel={backLabel}
          accentColor={accentColor}
          theme={theme}
          isDark={isDark}
          onBack={() => controller.goBack()}
          rightAction={headerAction}
        />
      }
    >
      {view.state === 'LOADING' ? (
        <LevelSelectionStateCard
          kind="LOADING"
          message={textCatalog.resolve('levels.loading', locale)}
          theme={theme}
          isDark={isDark}
        />
      ) : null}

      {view.state === 'ERROR' ? (
        <LevelSelectionStateCard
          kind="ERROR"
          message={textCatalog.resolve('levels.error_load', locale)}
          retryLabel={canRetry ? textCatalog.resolve('common.retry', locale) : undefined}
          onRetry={canRetry ? () => controller.retry() : undefined}
          theme={theme}
          isDark={isDark}
        />
      ) : null}

      {view.state === 'EMPTY' ? (
        <LevelSelectionStateCard
          kind="EMPTY"
          message={textCatalog.resolve('levels.empty', locale)}
          theme={theme}
          isDark={isDark}
        />
      ) : null}

      {view.state === 'NORMAL' ? (
        <AnimatedFade
          triggerKey={`${view.gameId}-levels-normal`}
          animateOnMount
          fromOpacity={0}
          fromTranslateY={6}
          durationMs={MOTION_TIMINGS.cardFade.durationMs}
          reduceMotion={reduceMotion}
          style={styles.normalContent}
        >
          <LevelProgressSummary
            progressLabel={progressLabel}
            completedCount={completedCount}
            totalCount={totalCount}
            accentColor={accentColor}
            theme={theme}
          />

          {view.isOffline ? (
            <LevelOfflineBanner
              message={textCatalog.resolve('levels.offline', locale)}
              theme={theme}
              isDark={isDark}
            />
          ) : null}

          {view.lockedHint ? (
            <AnimatedFade
              triggerKey={view.lockedHint.key}
              animateOnMount
              fromOpacity={0}
              fromScale={0.97}
              durationMs={MOTION_TIMINGS.cardFade.durationMs}
              reduceMotion={reduceMotion}
            >
              <LevelLockedHintBanner
                message={textCatalog.resolve(view.lockedHint, locale)}
                theme={theme}
                isDark={isDark}
              />
            </AnimatedFade>
          ) : null}

          <View testID="level-selection-grid" style={styles.grid}>
            {rows.map((row, rowIndex) => (
              <View key={`row-${rowIndex}`} style={styles.gridRow}>
                {row.map((item) => (
                  <View key={item.levelNumber} style={styles.gridSlot}>
                    <LevelCell
                      item={item}
                      showsStars={view.showsStars}
                      levelLabel={textCatalog.resolve(
                        { key: 'common.level_n', parameters: { n: item.levelNumber } },
                        locale,
                      )}
                      lockedLabel={lockedLabel}
                      completedLabel={completedLabel}
                      starsLabel={textCatalog.resolve(
                        { key: 'levels.stars', parameters: { n: item.stars } },
                        locale,
                      )}
                      accentColor={accentColor}
                      theme={theme}
                      isDark={isDark}
                      onPress={() => controller.selectLevel(item.levelNumber)}
                    />
                  </View>
                ))}

                {row.length < GRID_COLUMNS
                  ? Array.from({ length: GRID_COLUMNS - row.length }).map((_, fillerIndex) => (
                      <View
                        key={`filler-${rowIndex}-${fillerIndex}`}
                        testID={`level-grid-filler-${rowIndex}-${fillerIndex}`}
                        style={styles.gridSlot}
                      />
                    ))
                  : null}
              </View>
            ))}
          </View>
        </AnimatedFade>
      ) : null}
    </MenuScreenShell>
  );
}

const styles = StyleSheet.create({
  normalContent: {
    gap: SPACING.s4,
  },
  grid: {
    gap: SPACING.s3,
  },
  gridRow: {
    flexDirection: 'row',
    gap: SPACING.s3,
  },
  gridSlot: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  footerDock: {
    width: '100%',
    alignItems: 'center',
    paddingTop: SPACING.s2,
  },
  footerDockInner: {
    width: '100%',
    maxWidth: 480,
  },
});
