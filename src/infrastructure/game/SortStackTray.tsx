import { memo, useEffect, useMemo, useState } from 'react';
import {
  PanResponder,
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
import { UndoActionIcon } from '../ui-icons/GameActionIcons';
import { GameActionBar } from './GameActionBar';
import { HexTileStackSvg, countTopRun } from './HexTileSvg';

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
  const topRunCount = countTopRun(stack.tiles);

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
        badgeText={topRunCount > 0 ? String(topRunCount) : undefined}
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
  readonly isDragging?: boolean;
  readonly isDark: boolean;
  readonly theme: Theme;
  readonly accentColor: string;
  readonly onUndo: () => void;
  readonly onDragStart: (pageX: number, pageY: number) => void;
  readonly onDragMove: (pageX: number, pageY: number) => void;
  readonly onDragEnd: (pageX: number, pageY: number) => void;
  readonly onDragCancel: () => void;
}

interface SortDragCallbacks {
  readonly isAnimating: boolean;
  readonly onDragStart: (pageX: number, pageY: number) => void;
  readonly onDragMove: (pageX: number, pageY: number) => void;
  readonly onDragEnd: (pageX: number, pageY: number) => void;
  readonly onDragCancel: () => void;
}

function createStableSortDragController(initial: SortDragCallbacks) {
  let callbacks = initial;
  let lastX = 0;
  let lastY = 0;

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => !callbacks.isAnimating,
    onMoveShouldSetPanResponder: () => !callbacks.isAnimating,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (evt: GestureResponderEvent) => {
      lastX = evt.nativeEvent.pageX;
      lastY = evt.nativeEvent.pageY;
      callbacks.onDragStart(lastX, lastY);
    },
    onPanResponderMove: (
      evt: GestureResponderEvent,
      gs: PanResponderGestureState,
    ) => {
      const x = gs.moveX || evt.nativeEvent.pageX || lastX;
      const y = gs.moveY || evt.nativeEvent.pageY || lastY;
      lastX = x;
      lastY = y;
      callbacks.onDragMove(x, y);
    },
    onPanResponderRelease: (
      evt: GestureResponderEvent,
      gs: PanResponderGestureState,
    ) => {
      const x = gs.moveX || evt.nativeEvent.pageX || lastX;
      const y = gs.moveY || evt.nativeEvent.pageY || lastY;
      callbacks.onDragEnd(x, y);
    },
    onPanResponderTerminate: () => {
      callbacks.onDragCancel();
    },
  });

  return {
    panHandlers: panResponder.panHandlers,
    setCallbacks(next: SortDragCallbacks) {
      callbacks = next;
    },
  };
}

function areSortStacksEqual(a: SortStackViewDTO, b: SortStackViewDTO): boolean {
  if (a === b) return true;
  if (a.height !== b.height || a.tiles.length !== b.tiles.length) return false;
  for (let i = 0; i < a.tiles.length; i += 1) {
    if (a.tiles[i] !== b.tiles[i]) return false;
  }
  return true;
}

export const SortStackTray = memo(
  function SortStackTray({
    nextStack,
    nextStackLabel,
    subtitleHint,
    undoLabel,
    canUndo,
    isAnimating,
    isDragging = false,
    isDark,
    theme,
    accentColor,
    onUndo,
    onDragStart,
    onDragMove,
    onDragEnd,
    onDragCancel,
  }: SortStackTrayProps) {
    const [dragController] = useState(() =>
      createStableSortDragController({
        isAnimating,
        onDragStart,
        onDragMove,
        onDragEnd,
        onDragCancel,
      }),
    );

    useEffect(() => {
      dragController.setCallbacks({
        isAnimating,
        onDragStart,
        onDragMove,
        onDragEnd,
        onDragCancel,
      });
    }, [dragController, isAnimating, onDragStart, onDragMove, onDragEnd, onDragCancel]);

    const styles = useMemo(() => createStyles(theme, accentColor), [theme, accentColor]);

    return (
      <View style={styles.wrapper}>
        <GameActionBar
          theme={theme}
          isDark={isDark}
          accentColor={accentColor}
          actions={[
            {
              key: 'undo',
              testID: 'sort-undo-button',
              accessibilityLabel: 'sort-undo-button',
              label: undoLabel,
              disabled: !canUndo,
              soundEffect: 'none',
              leftIcon: ({ color, size }) => <UndoActionIcon color={color} size={size} />,
              onPress: onUndo,
            },
          ]}
        />

        <View
          style={styles.trayCard}
          accessibilityLabel="sort-next-stack-tray"
          {...dragController.panHandlers}
        >
          <Text style={styles.trayLabel}>{nextStackLabel}</Text>
          <View style={[styles.stackPreviewWrap, isDragging && styles.stackPreviewDragging]}>
            <MiniStackSvg stack={nextStack} isDark={isDark} theme={theme} size={88} />
          </View>
          <Text style={styles.subtitleHint}>{subtitleHint}</Text>
        </View>
      </View>
    );
  },
  (prev, next) =>
    prev.nextStackLabel === next.nextStackLabel &&
    prev.subtitleHint === next.subtitleHint &&
    prev.undoLabel === next.undoLabel &&
    prev.canUndo === next.canUndo &&
    prev.isAnimating === next.isAnimating &&
    prev.isDragging === next.isDragging &&
    prev.isDark === next.isDark &&
    prev.theme === next.theme &&
    prev.accentColor === next.accentColor &&
    prev.onUndo === next.onUndo &&
    prev.onDragStart === next.onDragStart &&
    prev.onDragMove === next.onDragMove &&
    prev.onDragEnd === next.onDragEnd &&
    prev.onDragCancel === next.onDragCancel &&
    areSortStacksEqual(prev.nextStack, next.nextStack),
);

function createStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    wrapper: {
      width: '100%',
      alignItems: 'center',
      gap: SPACING.s3,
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
    stackPreviewDragging: {
      opacity: 0.25,
    },
    subtitleHint: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.textSecondary,
      textAlign: 'center',
    },
  });
}
