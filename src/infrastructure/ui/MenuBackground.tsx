import { memo, useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { buildRoundedHexPath } from '../board/BoardViewportMath';
import { RADIUS, withAlpha, type Theme } from '../theme';

export interface MenuBackgroundPatternProps {
  readonly color: string;
  readonly isDark: boolean;
}

export interface MenuBackgroundProps {
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly testID?: string;
  readonly patternRenderer?: (props: MenuBackgroundPatternProps) => ReactNode;
}

export function buildMenuHexPatternSvg(color: string, isDark: boolean): string {
  const fillOpacity = isDark ? '0.06' : '0.05';
  const strokeOpacity = isDark ? '0.1' : '0.08';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="800" viewBox="0 0 400 800" fill="none">
    <path d="${buildRoundedHexPath(44, 227, 32)}" fill="${color}" fill-opacity="${fillOpacity}" stroke="${color}" stroke-opacity="${strokeOpacity}" stroke-width="1" stroke-linejoin="round"/>
    <path d="${buildRoundedHexPath(88, 251, 26)}" fill="${color}" fill-opacity="${fillOpacity}"/>
    <path d="${buildRoundedHexPath(356, 260, 40)}" fill="${color}" fill-opacity="${fillOpacity}" stroke="${color}" stroke-opacity="${strokeOpacity}" stroke-width="1" stroke-linejoin="round"/>
    <path d="${buildRoundedHexPath(318, 322, 30)}" fill="${color}" fill-opacity="${fillOpacity}"/>
    <path d="${buildRoundedHexPath(36, 594, 34)}" fill="${color}" fill-opacity="${fillOpacity}"/>
    <path d="${buildRoundedHexPath(364, 562, 32)}" fill="${color}" fill-opacity="${fillOpacity}"/>
  </svg>`;
}

/**
 * Standardized decorative background shared across primary menu screens
 * (radial atmosphere blobs plus subtle hexagonal vector overlay).
 */
export const MenuBackground = memo(function MenuBackground({
  theme,
  isDark,
  testID = 'menu-background',
  patternRenderer,
}: MenuBackgroundProps) {
  const patternSvg = useMemo(
    () => buildMenuHexPatternSvg(theme.primary, isDark),
    [theme.primary, isDark],
  );

  return (
    <View testID={testID} style={styles.atmosphere} pointerEvents="none">
      <View
        style={[
          styles.atmosphereBlob,
          styles.atmosphereBlobTop,
          { backgroundColor: withAlpha(theme.primary, isDark ? '18' : '12') },
        ]}
      />
      <View
        style={[
          styles.atmosphereBlob,
          styles.atmosphereBlobBottom,
          { backgroundColor: withAlpha(theme.primary, isDark ? '10' : '0A') },
        ]}
      />
      <View testID={`${testID}-hex-pattern`} style={styles.hexOverlay}>
        {patternRenderer ? (
          patternRenderer({ color: theme.primary, isDark })
        ) : (
          <SvgXml xml={patternSvg} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  atmosphere: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  atmosphereBlob: {
    position: 'absolute',
    borderRadius: RADIUS.full,
  },
  atmosphereBlobTop: {
    width: 300,
    height: 300,
    top: -90,
    right: -70,
  },
  atmosphereBlobBottom: {
    width: 260,
    height: 260,
    bottom: 70,
    left: -90,
  },
  hexOverlay: {
    ...StyleSheet.absoluteFill,
  },
});
