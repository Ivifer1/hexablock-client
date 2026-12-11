import { memo, useEffect, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Text as SvgText } from 'react-native-svg';
import type { RoguelikeHandTileDTO } from '../../application/dtos';
import { CELL_COLOR_PALETTE, HexFilledTileSvg } from '../game/HexTileSvg';
import { AnimatedScale, MOTION_SPRINGS, useReducedMotion } from '../motion';
import {
  blendHex,
  BORDER_WIDTH,
  RADIUS,
  SPACING,
  TINT_RATIO,
  type Theme,
} from '../theme';

interface RelicHandTrayProps {
  readonly hand: readonly RoguelikeHandTileDTO[];
  readonly hideHandColors: boolean;
  readonly disabledColor: string | null;
  readonly draggingIndex: number | null;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onSelectTile: (index: number) => void;
  readonly onDragStart: (tile: RoguelikeHandTileDTO, clientX: number, clientY: number) => void;
  readonly onDragMove: (clientX: number, clientY: number) => void;
  readonly onDragEnd: (index: number, clientX: number, clientY: number) => void;
}

const TILES_PER_ROW = 4;

interface DraggableTileProps {
  readonly tile: RoguelikeHandTileDTO;
  readonly hideColor: boolean;
  readonly isDebuffed: boolean;
  readonly isDragging: boolean;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly reduceMotion: boolean;
  readonly onSelectTile: (index: number) => void;
  readonly onDragStart: (tile: RoguelikeHandTileDTO, clientX: number, clientY: number) => void;
  readonly onDragMove: (clientX: number, clientY: number) => void;
  readonly onDragEnd: (index: number, clientX: number, clientY: number) => void;
}

interface RelicDragCallbacks {
  readonly tile: RoguelikeHandTileDTO;
  readonly onSelectTile: (index: number) => void;
  readonly onDragStart: (tile: RoguelikeHandTileDTO, clientX: number, clientY: number) => void;
  readonly onDragMove: (clientX: number, clientY: number) => void;
  readonly onDragEnd: (index: number, clientX: number, clientY: number) => void;
}

function createStableRelicDragController(initial: RelicDragCallbacks) {
  let callbacks = initial;
  let lastX = 0;
  let lastY = 0;

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => !callbacks.tile.isPlaced,
    onMoveShouldSetPanResponder: () => !callbacks.tile.isPlaced,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (evt) => {
      lastX = evt.nativeEvent.pageX;
      lastY = evt.nativeEvent.pageY;
      callbacks.onSelectTile(callbacks.tile.index);
      callbacks.onDragStart(callbacks.tile, lastX, lastY);
    },
    onPanResponderMove: (evt, gesture) => {
      const x = gesture.moveX || evt.nativeEvent.pageX || lastX;
      const y = gesture.moveY || evt.nativeEvent.pageY || lastY;
      lastX = x;
      lastY = y;
      callbacks.onDragMove(x, y);
    },
    onPanResponderRelease: (evt, gesture) => {
      const x = gesture.moveX || evt.nativeEvent.pageX || lastX;
      const y = gesture.moveY || evt.nativeEvent.pageY || lastY;
      callbacks.onDragEnd(callbacks.tile.index, x, y);
    },
    onPanResponderTerminate: (evt, gesture) => {
      const x = gesture.moveX || evt.nativeEvent.pageX || lastX;
      const y = gesture.moveY || evt.nativeEvent.pageY || lastY;
      callbacks.onDragEnd(callbacks.tile.index, x, y);
    },
  });

  return {
    panHandlers: panResponder.panHandlers,
    setCallbacks(next: RelicDragCallbacks) {
      callbacks = next;
    },
  };
}

function DraggableHandSlot({
  tile,
  hideColor,
  isDebuffed,
  isDragging,
  accentColor,
  theme,
  isDark,
  reduceMotion,
  onSelectTile,
  onDragStart,
  onDragMove,
  onDragEnd,
}: DraggableTileProps) {
  const [dragController] = useState(() =>
    createStableRelicDragController({
      tile,
      onSelectTile,
      onDragStart,
      onDragMove,
      onDragEnd,
    }),
  );

  useEffect(() => {
    dragController.setCallbacks({
      tile,
      onSelectTile,
      onDragStart,
      onDragMove,
      onDragEnd,
    });
  }, [dragController, tile, onSelectTile, onDragStart, onDragMove, onDragEnd]);

  const fill = hideColor
    ? theme.textTertiary
    : (CELL_COLOR_PALETTE[tile.color] ?? accentColor);

  const slotBg = tile.isSelected
    ? blendHex(theme.surfaceSubdued, accentColor, TINT_RATIO.soft)
    : theme.surfaceSubdued;
  const slotBorder = tile.isSelected
    ? accentColor
    : isDebuffed && !hideColor
      ? blendHex(theme.borderDefault, theme.danger, TINT_RATIO.strong)
      : theme.borderDefault;

  const isLifted = tile.isSelected && !isDragging && !tile.isPlaced;

  return (
    <AnimatedScale
      scale={isLifted ? 1.05 : 1}
      translateY={isLifted ? -4 : 0}
      opacity={tile.isPlaced || isDragging ? 0.25 : 1}
      spring={MOTION_SPRINGS.tileSelection}
      reduceMotion={reduceMotion}
      style={styles.slotMotionWrap}
    >
      <View
        {...dragController.panHandlers}
        style={[
          styles.handSlot,
          {
            backgroundColor: slotBg,
            borderColor: slotBorder,
          },
        ]}
      >
        <Svg width={34} height={34} viewBox="-22 -22 44 44">
          <HexFilledTileSvg
            cx={0}
            cy={0}
            radius={18.5}
            colorKey={tile.color}
            fillOverride={fill}
            fillOpacity={!hideColor && isDebuffed ? 0.4 : 1}
            strokeWidthOverride={1.5}
            theme={theme}
            isDark={isDark}
          />
          <SvgText
            x={0}
            y={4.5}
            fontSize={12}
            fontWeight="800"
            fill={theme.primaryFg}
            textAnchor="middle"
          >
            {hideColor ? '?' : isDebuffed ? '0' : String(tile.value)}
          </SvgText>
        </Svg>
      </View>
    </AnimatedScale>
  );
}

function areHandTilesEqual(
  a: readonly RoguelikeHandTileDTO[],
  b: readonly RoguelikeHandTileDTO[],
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const left = a[i];
    const right = b[i];
    if (
      left.id !== right.id ||
      left.index !== right.index ||
      left.color !== right.color ||
      left.value !== right.value ||
      left.isSelected !== right.isSelected ||
      left.isPlaced !== right.isPlaced
    ) {
      return false;
    }
  }
  return true;
}

export const RelicHandTray = memo(
  function RelicHandTray({
    hand,
    hideHandColors,
    disabledColor,
    draggingIndex,
    accentColor,
    theme,
    isDark,
    onSelectTile,
    onDragStart,
    onDragMove,
    onDragEnd,
  }: RelicHandTrayProps) {
    const reduceMotion = useReducedMotion();
    const rows: (readonly RoguelikeHandTileDTO[])[] = [];
    for (let i = 0; i < hand.length; i += TILES_PER_ROW) {
      rows.push(hand.slice(i, i + TILES_PER_ROW));
    }

    return (
      <View style={styles.grid}>
        {rows.map((row, rowIdx) => {
          const missing = TILES_PER_ROW - row.length;
          return (
            <View key={`hand-row-${rowIdx}`} style={styles.handRow}>
              {row.map((tile) => (
                <DraggableHandSlot
                  key={tile.id}
                  tile={tile}
                  hideColor={hideHandColors}
                  isDebuffed={disabledColor === tile.color}
                  isDragging={draggingIndex === tile.index}
                  accentColor={accentColor}
                  theme={theme}
                  isDark={isDark}
                  reduceMotion={reduceMotion}
                  onSelectTile={onSelectTile}
                  onDragStart={onDragStart}
                  onDragMove={onDragMove}
                  onDragEnd={onDragEnd}
                />
              ))}
              {Array.from({ length: missing }).map((_, padIdx) => (
                <View key={`pad-${rowIdx}-${padIdx}`} style={styles.emptySpacer} />
              ))}
            </View>
          );
        })}
      </View>
    );
  },
  (prev, next) =>
    prev.hideHandColors === next.hideHandColors &&
    prev.disabledColor === next.disabledColor &&
    prev.draggingIndex === next.draggingIndex &&
    prev.accentColor === next.accentColor &&
    prev.theme === next.theme &&
    prev.isDark === next.isDark &&
    prev.onSelectTile === next.onSelectTile &&
    prev.onDragStart === next.onDragStart &&
    prev.onDragMove === next.onDragMove &&
    prev.onDragEnd === next.onDragEnd &&
    areHandTilesEqual(prev.hand, next.hand),
);

const styles = StyleSheet.create({
  grid: {
    width: '100%',
    gap: SPACING.s2,
  },
  handRow: {
    flexDirection: 'row',
    gap: SPACING.s2,
  },
  slotMotionWrap: {
    flex: 1,
  },
  handSlot: {
    width: '100%',
    minHeight: 46,
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
    paddingVertical: SPACING.s1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySpacer: {
    flex: 1,
  },
});
