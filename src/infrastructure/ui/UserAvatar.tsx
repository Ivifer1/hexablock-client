import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { BORDER_WIDTH, RADIUS, type Theme } from '../theme';
import { IconBadge } from './IconBadge';

export interface UserAvatarProps {
  readonly testID?: string;
  readonly isAuthenticated: boolean;
  readonly displayName?: string | null;
  readonly withBackground?: boolean;
  readonly showActiveDot?: boolean;
  readonly size?: number;
  readonly theme: Theme;
  readonly isDark: boolean;
}

function buildUserOutlineSvg(color: string, size: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="8.2" r="3.7" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M5.2 19.5a6.8 6.8 0 0 1 13.6 0" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function resolveUserPaletteColor(seedText: string, theme: Theme): string {
  const palette = [
    theme.danger,
    theme.modeAccents.emerald,
    theme.modeAccents.amber,
    theme.modeAccents.cyan,
    theme.modeAccents.violet,
    theme.primary,
  ];
  let hash = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}

function extractInitial(displayName: string | null | undefined): string {
  const trimmed = displayName?.trim() ?? '';
  return trimmed.length > 0 ? trimmed.slice(0, 1).toUpperCase() : '?';
}

/**
 * Shared user avatar across Settings and Points:
 * - Guest: outline person icon inside a borderless circular IconBadge.
 * - Authenticated: first uppercase letter of the username on a vivid
 *   game-palette background color (deterministic per username).
 */
export function UserAvatar({
  testID,
  isAuthenticated,
  displayName,
  withBackground = true,
  showActiveDot = true,
  size = 40,
  theme,
  isDark,
}: UserAvatarProps) {
  if (!isAuthenticated) {
    const iconSize = Math.round(size * 0.52);
    return (
      <View style={styles.wrap}>
        <IconBadge
          testID={testID}
          withBackground={withBackground}
          accentColor={theme.textSecondary}
          isDark={isDark}
          size={size}
          shape="circle"
        >
          <SvgXml
            xml={buildUserOutlineSvg(theme.textSecondary, iconSize)}
            width={iconSize}
            height={iconSize}
          />
        </IconBadge>
      </View>
    );
  }

  const seed = displayName?.trim() || 'player';
  const initial = extractInitial(displayName);
  const bgColor = resolveUserPaletteColor(seed, theme);

  return (
    <View style={styles.wrap}>
      <View
        testID={testID}
        style={[
          styles.initialCircle,
          {
            width: size,
            height: size,
            backgroundColor: withBackground ? bgColor : 'transparent',
          },
        ]}
      >
        <Text
          style={[
            styles.initialText,
            {
              fontSize: Math.round(size * 0.45),
              color: withBackground ? '#FFFFFF' : bgColor,
            },
          ]}
        >
          {initial}
        </Text>
      </View>
      {showActiveDot ? (
        <View
          style={[
            styles.activeDot,
            {
              backgroundColor: theme.success,
              borderColor: theme.surface,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    flexShrink: 0,
  },
  initialCircle: {
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialText: {
    fontWeight: '800',
    includeFontPadding: false,
  },
  activeDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 11,
    height: 11,
    borderRadius: RADIUS.full,
    borderWidth: BORDER_WIDTH.thick,
  },
});
