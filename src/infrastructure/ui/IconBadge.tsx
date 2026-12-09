import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { RADIUS, withAlpha } from '../theme';

export type IconBadgeShape = 'rounded' | 'circle';

export interface IconBadgeProps {
  readonly testID?: string;
  readonly withBackground?: boolean;
  readonly accentColor: string;
  readonly isDark: boolean;
  readonly size?: number;
  readonly shape?: IconBadgeShape;
  readonly children: ReactNode;
}

/**
 * Borderless icon container matching Settings' icon style.
 * Controlled via `withBackground`:
 * - true: tinted rounded/circular surface without border.
 * - false: transparent container with no background or border.
 */
export function IconBadge({
  testID,
  withBackground = true,
  accentColor,
  isDark,
  size = 40,
  shape = 'rounded',
  children,
}: IconBadgeProps) {
  return (
    <View
      testID={testID}
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: shape === 'circle' ? RADIUS.full : RADIUS.lg,
          backgroundColor: withBackground
            ? withAlpha(accentColor, isDark ? '24' : '16')
            : 'transparent',
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
