import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import { DARK_THEME, type Theme } from '../theme';
import { BottomNavBar, type BottomNavItem } from '../ui';
import {
  PlayFabIcon,
  PointsMenuIcon,
  SettingsMenuIcon,
} from '../ui-icons/MenuIcons';

export type HomeMenuItemKey = 'POINTS' | 'PLAY' | 'SETTINGS';

export interface HomeBottomMenuProps {
  readonly selectedMenu: HomeMenuItemKey;
  readonly isPointsAvailable?: boolean;
  readonly menuHeight: number;
  readonly bottomSafeInset: number;
  readonly menuIconSize: number;
  readonly theme: Theme;
  readonly isDark?: boolean;
  readonly textCatalog: ITextCatalog;
  readonly locale: SupportedLocale;
  readonly playAccessibilityLabel?: string;
  readonly items?: readonly BottomNavItem<HomeMenuItemKey>[];
  readonly onPressPoints: () => void;
  readonly onPressPlay: () => void;
  readonly onPressSettings: () => void;
}

export function HomeBottomMenu({
  selectedMenu,
  isPointsAvailable = true,
  menuHeight,
  bottomSafeInset,
  menuIconSize,
  theme,
  isDark: isDarkProp,
  textCatalog,
  locale,
  playAccessibilityLabel,
  items,
  onPressPoints,
  onPressPlay,
  onPressSettings,
}: HomeBottomMenuProps) {
  const isDark = isDarkProp ?? theme.bg === DARK_THEME.bg;
  const playLabel = textCatalog.resolve('home.play', locale);
  const activeFabSize = Math.round(menuIconSize * 2.75);
  const idleFabSize = Math.round(menuIconSize * 2.05);

  const defaultItems: readonly BottomNavItem<HomeMenuItemKey>[] = [
    {
      key: 'POINTS',
      label: textCatalog.resolve('home.points', locale),
      disabled: !isPointsAvailable,
      onPress: onPressPoints,
      renderIcon: ({ color, cutoutColor, iconSize, selected }) => (
        <PointsMenuIcon
          color={color}
          cutoutColor={cutoutColor}
          size={iconSize}
          filled={selected}
        />
      ),
    },
    {
      key: 'PLAY',
      testID: 'home-play-button',
      label: playLabel,
      accessibilityLabel: playAccessibilityLabel ?? playLabel,
      prominent: true,
      onPress: onPressPlay,
      renderIcon: ({ selected, isDark: dark }) => (
        <PlayFabIcon
          fillColor={selected ? theme.primary : theme.surfaceSubdued}
          strokeColor={
            selected
              ? dark
                ? 'rgba(34, 211, 238, 0.55)'
                : 'rgba(255, 255, 255, 0.45)'
              : theme.borderDefault
          }
          glyphColor={selected ? theme.primaryFg : theme.textSecondary}
          size={selected ? activeFabSize : idleFabSize}
          active={selected}
        />
      ),
    },
    {
      key: 'SETTINGS',
      label: textCatalog.resolve('home.settings', locale),
      onPress: onPressSettings,
      renderIcon: ({ color, cutoutColor, iconSize, selected }) => (
        <SettingsMenuIcon
          color={color}
          cutoutColor={cutoutColor}
          size={iconSize}
          filled={selected}
        />
      ),
    },
  ];

  return (
    <BottomNavBar
      items={items ?? defaultItems}
      selectedKey={selectedMenu}
      height={menuHeight}
      bottomSafeInset={bottomSafeInset}
      iconSize={menuIconSize}
      theme={theme}
      isDark={isDark}
    />
  );
}
