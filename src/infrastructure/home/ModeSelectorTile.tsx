import { useMemo } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { STANDARD_SOUND_EFFECTS, type IAssetResolver } from '../../application/ports';
import { useSoundEffects } from '../audio';
import type { ModeIconComponent } from '../mode-icons';
import { AnimatedScale, MOTION_SPRINGS } from '../motion';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  blendHex,
  resolveAccentColor,
  type Theme,
} from '../theme';
import { renderModeIcon, type ExtendedHomeModeDTO } from './shared';

export interface ModeSelectorTileProps {
  readonly mode: ExtendedHomeModeDTO;
  readonly isSelected: boolean;
  readonly tileHeight: number;
  readonly iconSize: number;
  readonly fontScale: number;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly reduceMotion: boolean;
  readonly modeIconResolver?: IAssetResolver<ModeIconComponent>;
  readonly modeName: string;
  readonly shortLabel: string;
  readonly onSelectMode: (mode: ExtendedHomeModeDTO) => void;
}

export function ModeSelectorTile({
  mode,
  isSelected,
  tileHeight,
  iconSize,
  theme,
  isDark,
  reduceMotion,
  modeIconResolver,
  modeName,
  onSelectMode,
}: ModeSelectorTileProps) {
  const styles = useMemo(() => createStyles(), []);
  const sfx = useSoundEffects();
  const accent = resolveAccentColor(mode.accentColor, theme);
  const circleSize = Math.max(SPACING.touchTargetMin, tileHeight);
  const activeBg = blendHex(theme.surface, accent, isDark ? 0.2 : 0.12);

  return (
    <AnimatedScale
      scale={isSelected ? 1.12 : 0.96}
      spring={MOTION_SPRINGS.tileSelection}
      reduceMotion={reduceMotion}
      style={styles.tileWrapper}
    >
      <Pressable
        testID={`mode-tile-${mode.id}`}
        accessibilityRole="button"
        accessibilityLabel={modeName}
        accessibilityState={{ selected: isSelected }}
        onPress={() => {
          sfx.playSfx(
            isSelected ? STANDARD_SOUND_EFFECTS.UI_CONFIRM : STANDARD_SOUND_EFFECTS.UI_TAP,
          );
          onSelectMode(mode);
        }}
        style={({ pressed }) => [
          styles.circle,
          {
            width: circleSize,
            height: circleSize,
            borderRadius: RADIUS.full,
            backgroundColor: isSelected ? activeBg : theme.surface,
            borderColor: isSelected ? accent : theme.borderDefault,
            borderWidth: isSelected ? BORDER_WIDTH.thick : BORDER_WIDTH.thin,
            opacity: isSelected ? 1 : 0.78,
          },
          isSelected ? theme.shadowGlowPrimary : theme.shadowLow,
          pressed && styles.pressed,
        ]}
      >
        {renderModeIcon(
          mode,
          isSelected ? accent : theme.textSecondary,
          isSelected ? Math.round(iconSize * 1.1) : iconSize,
          isSelected,
          modeIconResolver,
        )}
      </Pressable>
    </AnimatedScale>
  );
}

function createStyles() {
  return StyleSheet.create({
    tileWrapper: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    circle: {
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    pressed: {
      opacity: 0.9,
    },
  });
}
