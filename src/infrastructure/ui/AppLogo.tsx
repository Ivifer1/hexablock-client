import { StyleSheet, View } from 'react-native';
import { BlockIcon, type ModeIconComponent } from '../mode-icons';
import { BRAND_COLOR } from '../theme';

export const APP_LOGO_DEFAULT_COLOR = BRAND_COLOR.suiteMark;

export interface AppLogoProps {
  readonly size?: number;
  readonly color?: string;
  readonly testID?: string;
  /** Optional override for DI/OCP; defaults to the single shared suite mark (`BlockIcon`). */
  readonly LogoComponent?: ModeIconComponent;
}

/**
 * Single source of truth for the HexaBlock Suite brand mark across screens.
 * Updating the underlying logo asset/component updates Home, Auth, and any other screen automatically.
 */
export function AppLogo({
  size = 48,
  color = APP_LOGO_DEFAULT_COLOR,
  testID = 'app-logo',
  LogoComponent = BlockIcon,
}: AppLogoProps) {
  return (
    <View testID={testID} style={[styles.container, { width: size, height: size }]}>
      <LogoComponent color={color} size={size} isSelected />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
