import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  STANDARD_SOUND_EFFECTS,
  type SoundEffectId,
} from '../../application/ports';
import {
  SPACING,
  blendHex,
  type Theme,
} from '../theme';
import {
  AppButton,
  type AppButtonIconContext,
  type AppButtonVariantStrategy,
} from '../ui';

export type GameActionTone = 'primary' | 'secondary';

export interface GameActionItem {
  readonly key: string;
  readonly label: string;
  readonly onPress: () => void;
  readonly tone?: GameActionTone;
  readonly active?: boolean;
  readonly disabled?: boolean;
  readonly flex?: number;
  readonly leftIcon?: (ctx: AppButtonIconContext) => ReactNode;
  readonly soundEffect?: SoundEffectId | 'none';
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export interface GameActionBarProps {
  readonly actions: readonly GameActionItem[];
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly accentColor: string;
  readonly testID?: string;
}

const ACTION_BORDER_WIDTH = 1.5;

function createActionVariantStrategy(
  tone: GameActionTone,
  accentColor: string,
  active: boolean,
): AppButtonVariantStrategy {
  if (tone === 'primary') {
    return (theme) => ({
      backgroundColor: accentColor,
      borderColor: accentColor,
      borderWidth: ACTION_BORDER_WIDTH,
      textColor: theme.primaryFg,
      iconColor: theme.primaryFg,
      fontWeight: '700',
    });
  }

  return (theme, isDark) => {
    if (active) {
      return {
        backgroundColor: blendHex(theme.surface, accentColor, isDark ? 0.18 : 0.12),
        borderColor: accentColor,
        borderWidth: ACTION_BORDER_WIDTH,
        textColor: accentColor,
        iconColor: accentColor,
        fontWeight: '700',
      };
    }

    return {
      backgroundColor: theme.surface,
      borderColor: isDark ? theme.borderStrong : theme.borderDefault,
      borderWidth: ACTION_BORDER_WIDTH,
      textColor: theme.textPrimary,
      iconColor: accentColor,
      fontWeight: '700',
    };
  };
}

/**
 * Shared gameplay action bar for all HexaBlock variants (Fit, Merge, Relic,
 * and future variants). Renders uniform pill buttons via AppButton using
 * Strategy-based tone styling keyed to the active mode's accent color (DRY / OCP).
 */
export function GameActionBar({
  actions,
  theme,
  isDark,
  accentColor,
  testID,
}: GameActionBarProps) {
  if (actions.length === 0) {
    return null;
  }

  const isSingle = actions.length === 1;

  return (
    <View testID={testID} style={styles.row}>
      {actions.map((action) => {
        const tone = action.tone ?? 'secondary';
        const variant = createActionVariantStrategy(tone, accentColor, Boolean(action.active));
        return (
          <View
            key={action.key}
            style={isSingle ? styles.singleItem : { flex: action.flex ?? 1 }}
          >
            <AppButton
              testID={action.testID}
              label={action.label}
              accessibilityLabel={action.accessibilityLabel ?? action.label}
              variant={variant}
              size="s"
              shape="squircle"
              fullWidth
              theme={theme}
              isDark={isDark}
              disabled={action.disabled}
              leftIcon={action.leftIcon}
              soundEffect={action.soundEffect ?? STANDARD_SOUND_EFFECTS.UI_TAP}
              onPress={action.onPress}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s2,
  },
  singleItem: {
    minWidth: 128,
    maxWidth: 168,
    flex: 1,
  },
});
