import { memo, useCallback, useMemo, useState } from 'react';
import {
  Platform,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type {
  IAssetResolver,
  IHomeController,
  ITextCatalog,
  IThemeController,
  SupportedLocale,
} from '../application/ports';
import type { HomeModeDTO, HomeViewDTO } from '../application/dtos';
import { HexModeSelector, type ExtendedHomeModeDTO } from './HexModeSelector';
import type { IHomePreview } from './home-previews';
import { HomeBottomMenu, type HomeMenuItemKey } from './home/HomeBottomMenu';
import { HomeHeader } from './home/HomeHeader';
import { HomeModeCard } from './home/HomeModeCard';
import type { HomeProgressFormatterMap } from './home/progressFormatters';
import { computeHomeLayoutMetrics } from './homeLayout';
import type { ModeIconComponent } from './mode-icons';
import { useReducedMotion } from './motion';
import {
  SPACING,
  TYPOGRAPHY,
  useTheme,
  type Theme,
} from './theme';
import { MenuScreenShell } from './ui';

export type { ExtendedHomeModeDTO };

export interface HomeScreenProps {
  readonly view: HomeViewDTO;
  readonly controller: IHomeController;
  readonly textCatalog: ITextCatalog;
  readonly themeController?: IThemeController;
  readonly locale?: SupportedLocale;
  readonly modeIconResolver?: IAssetResolver<ModeIconComponent>;
  readonly previewResolver?: IAssetResolver<IHomePreview>;
  readonly progressFormatters?: HomeProgressFormatterMap;
  readonly activeTab?: HomeMenuItemKey;
}

function splitHeroTitle(title: string): { readonly lead: string; readonly tail: string | null } {
  const lastSpaceIndex = title.trim().lastIndexOf(' ');
  if (lastSpaceIndex <= 0) {
    return { lead: title, tail: null };
  }
  return {
    lead: title.slice(0, lastSpaceIndex),
    tail: title.slice(lastSpaceIndex + 1),
  };
}

export const HomeScreen = memo(function HomeScreen({
  view,
  controller,
  textCatalog,
  themeController,
  locale = 'es',
  modeIconResolver,
  previewResolver,
  progressFormatters,
  activeTab,
}: HomeScreenProps) {
  const { theme, isDark } = useTheme(themeController);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const layout = computeHomeLayoutMetrics(
    viewportWidth,
    viewportHeight,
    Platform.OS,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 0) : 0,
  );

  const modesList = view.modes;
  const selectedId = view.selectedModeId ?? modesList[0]?.id ?? null;
  const [selectedMenu, setSelectedMenu] = useState<HomeMenuItemKey>('PLAY');
  const [navState, setNavState] = useState<{
    readonly lastId: string | null;
    readonly direction: 1 | -1;
  }>({ lastId: selectedId, direction: 1 });

  let cardDirection: 1 | -1 = navState.direction;
  if (selectedId !== navState.lastId) {
    const count = modesList.length;
    const fromIdx = modesList.findIndex((item) => item.id === navState.lastId);
    const toIdx = modesList.findIndex((item) => item.id === selectedId);
    if (count > 1 && fromIdx >= 0 && toIdx >= 0) {
      let diff = (toIdx - fromIdx) % count;
      if (diff > count / 2) diff -= count;
      if (diff <= -count / 2) diff += count;
      cardDirection = diff >= 0 ? 1 : -1;
    }
    setNavState({ lastId: selectedId, direction: cardDirection });
  }

  const selected = useMemo(
    () =>
      modesList.find((mode) => mode.id === selectedId) ??
      modesList.find((mode) => mode.isSelected) ??
      null,
    [modesList, selectedId],
  );

  const handleSelectMode = (mode: HomeModeDTO) => {
    if (mode.id === selectedId) {
      controller.play(mode.id);
      return;
    }
    controller.selectMode(mode.id);
  };

  const resolveShortLabel = useCallback(
    (mode: HomeModeDTO) =>
      mode.shortName
        ? textCatalog.resolve(mode.shortName, locale)
        : textCatalog.resolve(mode.name, locale),
    [textCatalog, locale],
  );

  const { lead: titleLead, tail: titleTail } = splitHeroTitle(
    textCatalog.resolve(view.title, locale),
  );
  const playLabel = textCatalog.resolve('home.play', locale);
  const selectedPlayLabel = selected
    ? textCatalog.resolve(
        {
          key: 'home.play_mode',
          parameters: { name: textCatalog.resolve(selected.name, locale) },
        },
        locale,
      )
    : playLabel;

  return (
    <MenuScreenShell
      theme={theme}
      isDark={isDark}
      horizontalPadding={layout.horizontalPadding}
      topSafeInset={layout.topSafeInset}
      bodyPaddingBottom={layout.bodyPaddingBottom}
      scrollable={layout.estimatedTotalHeight > viewportHeight}
      centerBody={layout.estimatedTotalHeight > viewportHeight}
      header={
        <HomeHeader
          sessionLabel={textCatalog.resolve(view.sessionLabel, locale)}
          hasSession={view.hasSession}
          backendStatus={view.backendStatus}
          fontScale={layout.fontScale}
          theme={theme}
          isDark={isDark}
          onPressSession={() => controller.openSession(view.hasSession)}
        />
      }
      bottomMenu={
        <HomeBottomMenu
          selectedMenu={activeTab ?? selectedMenu}
          isPointsAvailable={view.isPointsAvailable}
          menuHeight={layout.menuHeight}
          bottomSafeInset={layout.bottomSafeInset}
          menuIconSize={layout.menuIconSize}
          theme={theme}
          isDark={isDark}
          textCatalog={textCatalog}
          locale={locale}
          playAccessibilityLabel={selectedPlayLabel}
          onPressPoints={() => {
            const navigated = controller.openPoints(
              view.hasSession,
              view.isPointsAvailable,
            );
            if (navigated) {
              setSelectedMenu('POINTS');
            }
          }}
          onPressPlay={() => {
            setSelectedMenu('PLAY');
            if (selected) {
              controller.play(selected.id);
            }
          }}
          onPressSettings={() => {
            setSelectedMenu('SETTINGS');
            controller.openSettings();
          }}
        />
      }
    >
      <View
        style={[
          styles.mainBody,
          { paddingVertical: layout.mainBodyPaddingVertical },
        ]}
      >
            <Text
              accessibilityRole="header"
              style={[
                styles.heroTitle,
                {
                  fontSize: layout.heroTitleFontSize,
                  lineHeight: layout.heroTitleLineHeight,
                },
              ]}
            >
              {titleLead}
              {titleTail ? (
                <>
                  {' '}
                  {'\n'}
                  <Text
                    style={[
                      styles.heroTitleTail,
                      {
                        fontSize: layout.heroTitleTailFontSize,
                        lineHeight: layout.heroTitleTailLineHeight,
                      },
                    ]}
                  >
                    {titleTail}
                  </Text>
                </>
              ) : null}
            </Text>

            <Text
              style={[
                styles.heroSubtitle,
                layout.narrow && styles.heroSubtitleNarrow,
                layout.compact && styles.heroSubtitleCompact,
              ]}
            >
              {textCatalog.resolve(view.heroSubtitle, locale)}
            </Text>

            {view.state === 'EMPTY' ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>
                  {textCatalog.resolve('home.empty', locale)}
                </Text>
              </View>
            ) : (
              <>
                <HexModeSelector
                  modes={modesList}
                  selectedId={selectedId}
                  onSelectMode={handleSelectMode}
                  layout={layout}
                  theme={theme}
                  isDark={isDark}
                  reduceMotion={reduceMotion}
                  modeIconResolver={modeIconResolver}
                  previewResolver={previewResolver}
                  resolveModeName={(mode) => textCatalog.resolve(mode.name, locale)}
                  resolveShortLabel={resolveShortLabel}
                  prevModeLabel={textCatalog.resolve('home.prev_mode', locale)}
                  nextModeLabel={textCatalog.resolve('home.next_mode', locale)}
                  middleContent={
                    selected ? (
                      <HomeModeCard
                        mode={selected}
                        shortLabel={resolveShortLabel(selected)}
                        errorMessage={view.errorMessage}
                        transitionKey={selected.id}
                        transitionDirection={cardDirection}
                        reduceMotion={reduceMotion}
                        layout={layout}
                        theme={theme}
                        isDark={isDark}
                        textCatalog={textCatalog}
                        locale={locale}
                        modeIconResolver={modeIconResolver}
                        progressFormatters={progressFormatters}
                      />
                    ) : null
                  }
                />
              </>
            )}
      </View>
    </MenuScreenShell>
  );
});

function createStyles(theme: Theme) {
  return StyleSheet.create({
    mainBody: {
      flex: 1,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      justifyContent: 'center',
    },
    heroTitle: {
      marginTop: 0,
      textAlign: 'center',
      fontWeight: '800',
      color: theme.textPrimary,
      letterSpacing: -0.5,
    },
    heroTitleTail: {
      fontWeight: '500',
      color: theme.textSecondary,
      letterSpacing: -0.2,
    },
    heroSubtitle: {
      marginTop: SPACING.s1,
      textAlign: 'center',
      fontSize: TYPOGRAPHY.body.fontSize,
      lineHeight: TYPOGRAPHY.body.lineHeight,
      color: theme.textSecondary,
      paddingHorizontal: SPACING.s2,
    },
    heroSubtitleNarrow: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
    },
    heroSubtitleCompact: { marginTop: 2 },
    empty: { height: 220, alignItems: 'center', justifyContent: 'center' },
    emptyText: { color: theme.textSecondary, fontSize: TYPOGRAPHY.subtitle.fontSize },
  });
}
