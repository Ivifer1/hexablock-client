import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HexDirection } from '../../domain/topology/hex-direction';
import { AnimatedFade, MOTION_TIMINGS, useReducedMotion } from '../motion';
import {
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';

export interface HexDirectionPadProps {
  readonly accentColor: string;
  readonly theme: Theme;
  readonly canUndo: boolean;
  readonly disabled?: boolean;
  readonly showDirections: boolean;
  readonly undoLabel: string;
  readonly showControlsLabel: string;
  readonly hideControlsLabel: string;
  readonly directionLabels: Readonly<Record<HexDirection, string>>;
  readonly onSlide: (direction: HexDirection) => void;
  readonly onUndo: () => void;
  readonly onToggleDirections: () => void;
}

interface DirectionButtonConfig {
  readonly direction: HexDirection;
  readonly glyph: string;
}

const TOP_ROW: readonly DirectionButtonConfig[] = [
  { direction: HexDirection.NORTHWEST, glyph: '↖' },
  { direction: HexDirection.NORTHEAST, glyph: '↗' },
];

const MIDDLE_ROW: readonly DirectionButtonConfig[] = [
  { direction: HexDirection.WEST, glyph: '←' },
  { direction: HexDirection.EAST, glyph: '→' },
];

const BOTTOM_ROW: readonly DirectionButtonConfig[] = [
  { direction: HexDirection.SOUTHWEST, glyph: '↙' },
  { direction: HexDirection.SOUTHEAST, glyph: '↘' },
];

/**
 * HexDirectionPad (Infrastructure UI Component - P-14)
 *
 * Always displays the single 1-move Undo button alongside a toggle to reveal
 * or hide the 6-direction hexagonal pad (hidden by default so players can
 * play cleanly by swiping).
 */
export function HexDirectionPad({
  accentColor,
  theme,
  canUndo,
  disabled = false,
  showDirections,
  undoLabel,
  showControlsLabel,
  hideControlsLabel,
  directionLabels,
  onSlide,
  onUndo,
  onToggleDirections,
}: HexDirectionPadProps) {
  const styles = useMemo(() => createStyles(theme, accentColor), [theme, accentColor]);
  const reduceMotion = useReducedMotion();

  const renderDirectionButton = (config: DirectionButtonConfig) => (
    <Pressable
      key={config.direction}
      testID={`merge-dir-${config.direction}`}
      accessibilityRole="button"
      accessibilityLabel={directionLabels[config.direction]}
      disabled={disabled}
      onPress={() => onSlide(config.direction)}
      style={({ pressed }) => [
        styles.dirBtn,
        pressed && !disabled ? styles.dirBtnPressed : null,
        disabled ? styles.btnDisabled : null,
      ]}
    >
      <Text style={styles.dirGlyph}>{config.glyph}</Text>
    </Pressable>
  );

  const undoDisabled = disabled || !canUndo;
  const toggleLabel = showDirections ? hideControlsLabel : showControlsLabel;

  return (
    <View testID="hex-direction-pad" style={styles.container}>
      <View style={styles.actionRow}>
        <Pressable
          testID="merge-undo-button"
          accessibilityRole="button"
          accessibilityLabel={undoLabel}
          accessibilityState={{ disabled: undoDisabled }}
          disabled={undoDisabled}
          onPress={onUndo}
          style={({ pressed }) => [
            styles.undoBtn,
            pressed && !undoDisabled ? styles.undoBtnPressed : null,
            undoDisabled ? styles.btnDisabled : null,
          ]}
        >
          <Text style={styles.undoGlyph}>↶</Text>
          <Text style={styles.undoText}>{undoLabel}</Text>
        </Pressable>

        <Pressable
          testID="merge-toggle-controls-button"
          accessibilityRole="button"
          accessibilityLabel={toggleLabel}
          accessibilityState={{ expanded: showDirections }}
          onPress={onToggleDirections}
          style={({ pressed }) => [
            styles.toggleBtn,
            showDirections ? styles.toggleBtnActive : null,
            pressed ? styles.toggleBtnPressed : null,
          ]}
        >
          <Text style={[styles.toggleGlyph, showDirections ? styles.toggleTextActive : null]}>
            {showDirections ? '▴' : '✥'}
          </Text>
          <Text style={[styles.toggleText, showDirections ? styles.toggleTextActive : null]}>
            {toggleLabel}
          </Text>
        </Pressable>
      </View>

      {showDirections ? (
        <AnimatedFade
          triggerKey="merge-direction-pad-open"
          animateOnMount
          fromOpacity={0}
          fromScale={0.95}
          durationMs={MOTION_TIMINGS.cardFade.durationMs}
          reduceMotion={reduceMotion}
          style={styles.padGrid}
        >
          <View style={styles.row}>{TOP_ROW.map(renderDirectionButton)}</View>
          <View style={styles.middleRow}>
            {renderDirectionButton(MIDDLE_ROW[0])}
            {renderDirectionButton(MIDDLE_ROW[1])}
          </View>
          <View style={styles.row}>{BOTTOM_ROW.map(renderDirectionButton)}</View>
        </AnimatedFade>
      ) : null}
    </View>
  );
}

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s2,
      paddingVertical: SPACING.s1,
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s3,
    },
    padGrid: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s2,
      paddingTop: SPACING.s1,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s5,
    },
    middleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s12,
    },
    dirBtn: {
      width: 52,
      height: 44,
      borderRadius: RADIUS.md,
      backgroundColor: theme.surface,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      alignItems: 'center',
      justifyContent: 'center',
      ...theme.shadowLow,
    },
    dirBtnPressed: {
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.subtle),
      borderColor: accentColor,
    },
    dirGlyph: {
      fontSize: 20,
      fontWeight: '800',
      color: theme.textPrimary,
    },
    undoBtn: {
      minWidth: 112,
      height: 44,
      paddingHorizontal: SPACING.s4,
      borderRadius: RADIUS.full,
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.subtle),
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.borderDefault, accentColor, TINT_RATIO.strong),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s1,
    },
    undoBtnPressed: {
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.medium),
    },
    undoGlyph: {
      fontSize: 16,
      fontWeight: '800',
      color: accentColor,
    },
    undoText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: accentColor,
    },
    toggleBtn: {
      minWidth: 112,
      height: 44,
      paddingHorizontal: SPACING.s4,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surface,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: theme.borderDefault,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s1,
    },
    toggleBtnActive: {
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.subtle),
      borderColor: accentColor,
    },
    toggleBtnPressed: {
      backgroundColor: blendHex(theme.surface, accentColor, TINT_RATIO.medium),
    },
    toggleGlyph: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    toggleText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.textSecondary,
    },
    toggleTextActive: {
      color: accentColor,
    },
    btnDisabled: {
      opacity: 0.4,
    },
  });
}
