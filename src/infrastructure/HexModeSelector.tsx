import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { STANDARD_SOUND_EFFECTS, type IAssetResolver } from '../application/ports';
import { useSoundEffects } from './audio';
import type { IHomePreview } from './home-previews';
import { HexShowcaseFrame } from './home/HexShowcaseFrame';
import { ModeSelectorTile } from './home/ModeSelectorTile';
import type { ExtendedHomeModeDTO } from './home/shared';
import type { HomeLayoutMetrics } from './homeLayout';
import type { ModeIconComponent } from './mode-icons';
import { resolveAccentColor, type Theme } from './theme';

export type { ExtendedHomeModeDTO };

export interface HexModeSelectorProps {
  readonly modes: readonly ExtendedHomeModeDTO[];
  readonly selectedId: string | null;
  readonly onSelectMode: (mode: ExtendedHomeModeDTO) => void;
  readonly layout: HomeLayoutMetrics;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly reduceMotion: boolean;
  readonly modeIconResolver?: IAssetResolver<ModeIconComponent>;
  readonly previewResolver?: IAssetResolver<IHomePreview>;
  readonly resolveModeName: (mode: ExtendedHomeModeDTO) => string;
  readonly resolveShortLabel: (mode: ExtendedHomeModeDTO) => string;
  readonly prevModeLabel: string;
  readonly nextModeLabel: string;
  readonly middleContent?: ReactNode;
}

export function HexModeSelector({
  modes,
  selectedId,
  onSelectMode,
  layout,
  theme,
  isDark,
  reduceMotion,
  modeIconResolver,
  previewResolver,
  resolveModeName,
  resolveShortLabel,
  prevModeLabel,
  nextModeLabel,
  middleContent,
}: HexModeSelectorProps) {
  const selectedIndex = Math.max(
    0,
    modes.findIndex((mode) => mode.id === selectedId),
  );
  const selectedMode = modes[selectedIndex] ?? modes[0] ?? null;
  const prevMode =
    modes.length > 1
      ? (modes[(selectedIndex - 1 + modes.length) % modes.length] ?? null)
      : null;
  const nextMode =
    modes.length > 1
      ? (modes[(selectedIndex + 1) % modes.length] ?? null)
      : null;

  const activePreview = selectedMode
    ? (previewResolver?.resolve(selectedMode.previewKey) ?? null)
    : null;
  const prevPreview = prevMode
    ? (previewResolver?.resolve(prevMode.previewKey) ?? null)
    : null;
  const nextPreview = nextMode
    ? (previewResolver?.resolve(nextMode.previewKey) ?? null)
    : null;

  const activeAccentColor = selectedMode
    ? resolveAccentColor(selectedMode.accentColor, theme)
    : theme.primary;
  const prevAccentColor = prevMode
    ? resolveAccentColor(prevMode.accentColor, theme)
    : undefined;
  const nextAccentColor = nextMode
    ? resolveAccentColor(nextMode.accentColor, theme)
    : undefined;

  const showcaseItems = useMemo(
    () =>
      modes.map((mode) => ({
        id: mode.id,
        shortLabel: resolveShortLabel(mode),
        preview: previewResolver?.resolve(mode.previewKey) ?? null,
        accentColor: resolveAccentColor(mode.accentColor, theme),
      })),
    [modes, previewResolver, resolveShortLabel, theme],
  );

  const sfx = useSoundEffects();

  const handleStepMode = (delta: number) => {
    if (modes.length <= 1) return;
    const nextIndex = (selectedIndex + delta + modes.length) % modes.length;
    const targetMode = modes[nextIndex];
    if (targetMode) {
      sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
      onSelectMode(targetMode);
    }
  };

  const handleSelectByIndex = (index: number) => {
    const targetMode = modes[index];
    if (!targetMode || targetMode.id === selectedMode?.id) return;
    sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_TAP);
    onSelectMode(targetMode);
  };

  const showcaseBleed = layout.horizontalPadding;

  return (
    <View style={styles.selectorContainer}>
      <View
        style={{
          marginVertical: layout.showcaseMarginVertical,
          marginHorizontal: -showcaseBleed,
          alignSelf: 'stretch',
        }}
      >
        <HexShowcaseFrame
          showcaseSize={layout.showcaseSize}
          arrowButtonSize={layout.arrowButtonSize}
          arrowGap={layout.arrowGap}
          items={showcaseItems}
          selectedIndex={selectedIndex}
          activePreview={activePreview}
          activeAccentColor={activeAccentColor}
          prevPreview={prevPreview}
          prevShortLabel={prevMode ? resolveShortLabel(prevMode) : undefined}
          prevAccentColor={prevAccentColor}
          nextPreview={nextPreview}
          nextShortLabel={nextMode ? resolveShortLabel(nextMode) : undefined}
          nextAccentColor={nextAccentColor}
          pulseKey={selectedId ?? ''}
          reduceMotion={reduceMotion}
          totalModes={modes.length}
          prevModeLabel={prevModeLabel}
          nextModeLabel={nextModeLabel}
          theme={theme}
          isDark={isDark}
          onPrevMode={() => handleStepMode(-1)}
          onNextMode={() => handleStepMode(1)}
          onSelectIndex={handleSelectByIndex}
          onPressPreview={
            selectedMode
              ? () => {
                  sfx.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
                  onSelectMode(selectedMode);
                }
              : undefined
          }
        />
      </View>

      {middleContent}

      <View
        style={[
          styles.tileRow,
          {
            gap: layout.tileGap,
            marginTop: layout.sectionGap,
          },
        ]}
      >
        {modes.map((mode) => (
          <ModeSelectorTile
            key={mode.id}
            mode={mode}
            isSelected={mode.id === (selectedMode?.id ?? null)}
            tileHeight={layout.modeTileHeight}
            iconSize={layout.modeTileIconSize}
            fontScale={layout.fontScale}
            theme={theme}
            isDark={isDark}
            reduceMotion={reduceMotion}
            modeIconResolver={modeIconResolver}
            modeName={resolveModeName(mode)}
            shortLabel={resolveShortLabel(mode)}
            onSelectMode={onSelectMode}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  selectorContainer: {
    width: '100%',
    alignItems: 'center',
  },
  tileRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 6,
  },
});
