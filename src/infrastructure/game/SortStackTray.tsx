import { useMemo } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';
import Svg from 'react-native-svg';
import type { SortStackViewDTO } from '../../application/dtos';
import {
  BORDER_WIDTH,
  LETTER_SPACING,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';
import { HexTileStackSvg } from './HexTileSvg';

const PREVIEW_SVG_SIZE = 96;
const PREVIEW_HEX_RADIUS = 24;
const PREVIEW_LAYER_STEP_Y = 4.2;

export function MiniStackSvg({
  stack,
  isDark,
  theme,
  size = PREVIEW_SVG_SIZE,
}: {
  readonly stack: SortStackViewDTO;
  readonly isDark: boolean;
  readonly theme: Theme;
  readonly size?: number;
}) {
  const cx = PREVIEW_SVG_SIZE / 2;
  const baseCy = PREVIEW_SVG_SIZE / 2 + Math.min(18, (stack.tiles.length - 1) * 2.1);

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${PREVIEW_SVG_SIZE} ${PREVIEW_SVG_SIZE}`}
    >
      <HexTileStackSvg
        cx={cx}
        baseCy={baseCy}
        radius={PREVIEW_HEX_RADIUS}
        tiles={stack.tiles}
        layerStepY={PREVIEW_LAYER_STEP_Y}
        badgeText={stack.height > 0 ? String(stack.height) : undefined}
        theme={theme}
        isDark={isDark}
      />
    </Svg>
  );
}

interface SortStackTrayProps {
  readonly nextStack: SortStackViewDTO;
  readonly nextStackLabel: string;
  readonly subtitleHint: string;
  readonly undoLabel: string;
  readonly canUndo: boolean;
  readonly isAnimating: boolean;
  readonly isDark: boolean;
  readonly theme: Theme;
  readonly accentColor: string;
  readonly onUndo: () => void;
  readonly onDragStart: (pageX: number, pageY: number) => void;
  readonly onDragMove: (pageX: number, pageY: number) => void;
  readonly onDragEnd: (pageX: number, pageY: number) => void;
  readonly onDragCancel: () => void;
}

export function SortStackTray({
  nextStack,
  nextStackLabel,
  subtitleHint,
  undoLabel,
  canUndo,
  isAnimating,
  isDark,
  theme,
  accentColor,
  onUndo,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDragCancel,
}: SortStackTrayProps) {
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !isAnimating,
        onMoveShouldSetPanResponder: () => !isAnimating,
        onPanResponderGrant: (evt: GestureResponderEvent) => {
          onDragStart(evt.nativeEvent.pageX, evt.nativeEvent.pageY);
        },
        onPanResponderMove: (
          evt: GestureResponderEvent,
          _gs: PanResponderGestureState,
        ) => {
          onDragMove(evt.nativeEvent.pageX, evt.nativeEvent.pageY);
        },
        onPanResponderRelease: (evt: GestureResponderEvent) => {
          onDragEnd(evt.nativeEvent.pageX, evt.nativeEvent.pageY);
        },
        onPanResponderTerminate: () => {
          onDragCancel();
        },
      }),
    [isAnimating, onDragStart, onDragMove, onDragEnd, onDragCancel],
  );

  const styles = useMemo(() => createStyles(theme, accentColor), [theme, accentColor]);

  return (
    <View style={styles.wrapper}>
      <View style={styles.controlsRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="sort-undo-button"
          accessibilityState={{ disabled: !canUndo }}
          disabled={!canUndo}
          onPress={onUndo}
          style={({ pressed }) => [
            styles.historyButton,
            !canUndo && styles.historyButtonDisabled,
            pressed && canUndo && styles.historyButtonPressed,
          ]}
        >
          <Text style={[styles.historyButtonText, !canUndo && styles.historyButtonTextDisabled]}>
            ↩ {undoLabel}
          </Text>
        </Pressable>
      </View>

      <View
        style={styles.trayCard}
        accessibilityLabel="sort-next-stack-tray"
        {...panResponder.panHandlers}
      >
        <Text style={styles.trayLabel}>{nextStackLabel}</Text>
        <View style={styles.stackPreviewWrap}>
          <MiniStackSvg stack={nextStack} isDark={isDark} theme={theme} size={88} />
        </View>
        <Text style={styles.subtitleHint}>{subtitleHint}</Text>
      </View>
    </View>
  );
}

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    wrapper: {
      width: '100%',
      gap: SPACING.s2,
    },
    controlsRow: {
      flexDirection: 'row',
      justifyContent: 'center',
    },
    historyButton: {
      paddingHorizontal: SPACING.s4,
      paddingVertical: SPACING.s2,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surface,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.borderDefault, accentColor, 0.35),
    },
    historyButtonPressed: {
      opacity: 0.78,
    },
    historyButtonDisabled: {
      opacity: 0.42,
      borderColor: theme.borderDefault,
    },
    historyButtonText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '700',
      color: theme.textPrimary,
      letterSpacing: LETTER_SPACING.wide,
    },
    historyButtonTextDisabled: {
      color: theme.textSecondary,
    },
    trayCard: {
      width: '100%',
      backgroundColor: theme.surface,
      borderRadius: RADIUS.xl,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.borderDefault, accentColor, 0.25),
      paddingVertical: SPACING.s3,
      paddingHorizontal: SPACING.s4,
      alignItems: 'center',
    },
    trayLabel: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      fontWeight: '800',
      color: theme.textSecondary,
      letterSpacing: LETTER_SPACING.wide,
      textTransform: 'uppercase',
    },
    stackPreviewWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      marginVertical: 2,
    },
    subtitleHint: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.textSecondary,
      textAlign: 'center',
    },
  });
}
