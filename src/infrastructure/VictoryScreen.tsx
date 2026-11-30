import { useEffect } from 'react';
import {
  BackHandler,
  Platform,
  StatusBar as RNStatusBar,
  useWindowDimensions,
} from 'react-native';
import type {
  ITextCatalog,
  IThemeController,
  IVictoryController,
  SupportedLocale,
} from '../application/ports';
import type { VictoryViewDTO } from '../application/value-objects';
import { computeHomeLayoutMetrics } from './homeLayout';
import { SPACING, resolveAccentColor, useTheme } from './theme';
import { MenuScreenShell } from './ui';
import type { VictoryResultRendererRegistry } from './victory/resultBlockRenderers';
import { VictoryActionStack } from './victory/VictoryActionStack';
import { VictoryHeroCard } from './victory/VictoryHeroCard';

export interface VictoryScreenProps {
  readonly view: VictoryViewDTO;
  readonly controller: IVictoryController;
  readonly textCatalog: ITextCatalog;
  readonly themeController?: IThemeController;
  readonly locale?: SupportedLocale;
  readonly resultRenderers?: VictoryResultRendererRegistry;
}

export function VictoryScreen({
  view,
  controller,
  textCatalog,
  themeController,
  locale = 'es',
  resultRenderers,
}: VictoryScreenProps) {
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
  const showsAllDoneNotice =
    view.showsAllDoneNotice ??
    (!view.hasNextLevel && view.availableActions.includes('REPLAY_LEVEL'));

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
      <VictoryHeroCard
        view={view}
        accentColor={accentColor}
        theme={theme}
        isDark={isDark}
        textCatalog={textCatalog}
        locale={locale}
        resultRenderers={resultRenderers}
      />

      <VictoryActionStack
        availableActions={view.availableActions}
        showsAllDoneNotice={showsAllDoneNotice}
        onAction={(action) => controller.executeAction(action)}
        textCatalog={textCatalog}
        locale={locale}
        theme={theme}
        isDark={isDark}
      />
    </MenuScreenShell>
  );
}
