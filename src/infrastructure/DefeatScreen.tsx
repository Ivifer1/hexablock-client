import { useEffect } from 'react';
import {
  BackHandler,
  Platform,
  StatusBar as RNStatusBar,
  useWindowDimensions,
} from 'react-native';
import type {
  IDefeatController,
  ITextCatalog,
  IThemeController,
  SupportedLocale,
} from '../application/ports';
import type { DefeatViewDTO } from '../application/dtos';
import { DefeatActionStack } from './defeat/DefeatActionStack';
import { DefeatHeroCard } from './defeat/DefeatHeroCard';
import { computeHomeLayoutMetrics } from './homeLayout';
import { SPACING, resolveAccentColor, useTheme } from './theme';
import { MenuScreenShell } from './ui';

export interface DefeatScreenProps {
  readonly view: DefeatViewDTO;
  readonly controller: IDefeatController;
  readonly textCatalog: ITextCatalog;
  readonly themeController?: IThemeController;
  readonly locale?: SupportedLocale;
}

export function DefeatScreen({
  view,
  controller,
  textCatalog,
  themeController,
  locale = 'es',
}: DefeatScreenProps) {
  const { theme, isDark } = useTheme(themeController);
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

  return (
    <MenuScreenShell
      theme={theme}
      isDark={isDark}
      horizontalPadding={layout.horizontalPadding}
      topSafeInset={layout.topSafeInset}
      scrollable={false}
      centerBody
      bodyPaddingTop={SPACING.s1}
      bodyPaddingBottom={layout.bottomSafeInset + SPACING.s2}
      header={null}
    >
      <DefeatHeroCard
        view={view}
        accentColor={accentColor}
        theme={theme}
        isDark={isDark}
        textCatalog={textCatalog}
        locale={locale}
      />

      <DefeatActionStack
        availableActions={view.availableActions}
        isEndless={view.levelNumber === null || view.levelNumber === undefined}
        onAction={(action) => controller.executeAction(action)}
        textCatalog={textCatalog}
        locale={locale}
        theme={theme}
        isDark={isDark}
      />
    </MenuScreenShell>
  );
}
