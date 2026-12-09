import { useMemo } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';
import type { RoguelikeHandTileDTO } from '../../application/dtos';
import { CELL_COLOR_PALETTE, hexPolygonPoints } from '../game/HexBoardSvg';
import { RADIUS, type Theme } from '../theme';

interface RelicHandTrayProps {
  readonly hand: readonly RoguelikeHandTileDTO[];
  readonly hideHandColors: boolean;
  readonly disabledColor: string | null;
  readonly draggingIndex: number | null;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly onSelectTile: (index: number) => void;
  readonly onDragStart: (tile: RoguelikeHandTileDTO, clientX: number, clientY: number) => void;
  readonly onDragMove: (clientX: number, clientY: number) => void;
  readonly onDragEnd: (index: number, clientX: number, clientY: number) => void;
}

const BLIND_TILE_COLOR = '#475569';
const TILES_PER_ROW = 4;

interface DraggableTileProps {
  readonly tile: RoguelikeHandTileDTO;
  readonly hideColor: boolean;
  readonly isDebuffed: boolean;
  readonly isDragging: boolean;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly onSelectTile: (index: number) => void;
  readonly onDragStart: (tile: RoguelikeHandTileDTO, clientX: number, clientY: number) => void;
  readonly onDragMove: (clientX: number, clientY: number) => void;
  readonly onDragEnd: (index: number, clientX: number, clientY: number) => void;
}

function DraggableHandSlot({
  tile,
  hideColor,
  isDebuffed,
  isDragging,
  accentColor,
  theme,
  onSelectTile,
  onDragStart,
  onDragMove,
  onDragEnd,
}: DraggableTileProps) {
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !tile.isPlaced,
        onMoveShouldSetPanResponder: () => !tile.isPlaced,
        onPanResponderGrant: (evt) => {
          onSelectTile(tile.index);
          onDragStart(tile, evt.nativeEvent.pageX, evt.nativeEvent.pageY);
        },
        onPanResponderMove: (evt, gesture) => {
          const x = evt.nativeEvent.pageX || gesture.moveX;
          const y = evt.nativeEvent.pageY || gesture.moveY;
          onDragMove(x, y);
        },
        onPanResponderRelease: (evt, gesture) => {
          const x = evt.nativeEvent.pageX || gesture.moveX;
          const y = evt.nativeEvent.pageY || gesture.moveY;
          onDragEnd(tile.index, x, y);
        },
        onPanResponderTerminate: (evt, gesture) => {
          const x = evt.nativeEvent.pageX || gesture.moveX;
          const y = evt.nativeEvent.pageY || gesture.moveY;
          onDragEnd(tile.index, x, y);
        },
      }),
    [tile, onSelectTile, onDragStart, onDragMove, onDragEnd],
  );

  const fill = hideColor
    ? BLIND_TILE_COLOR
    : (CELL_COLOR_PALETTE[tile.color] ?? accentColor);

  const label = hideColor ? 'Oculto' : isDebuffed ? '0' : `+${tile.value}`;

  return (
    <View
      {...responder.panHandlers}
      style={[
        styles.handSlot,
        {
          backgroundColor: tile.isSelected ? `${accentColor}1E` : theme.surfaceSubdued,
          borderColor: tile.isSelected ? accentColor : theme.borderDefault,
          opacity: tile.isPlaced || isDragging ? 0.25 : 1,
          transform: [{ translateY: tile.isSelected && !isDragging ? -4 : 0 }],
        },
      ]}
    >
      <Svg width={28} height={28} viewBox="-22 -22 44 44">
        <Polygon
          points={hexPolygonPoints(0, 0, 18)}
          fill={fill}
          fillOpacity={!hideColor && isDebuffed ? 0.42 : 1}
          stroke="#FFFFFF"
          strokeWidth={1.6}
        />
        <SvgText
          x={0}
          y={4}
          fontSize={11}
          fontWeight="800"
          fill="#FFFFFF"
          textAnchor="middle"
        >
          {hideColor ? '?' : isDebuffed ? '0' : String(tile.value)}
        </SvgText>
      </Svg>
      <Text
        style={[
          styles.tileTag,
          { color: isDebuffed && !hideColor ? theme.danger : theme.textSecondary },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function RelicHandTray({
  hand,
  hideHandColors,
  disabledColor,
  draggingIndex,
  accentColor,
  theme,
  onSelectTile,
  onDragStart,
  onDragMove,
  onDragEnd,
}: RelicHandTrayProps) {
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
}

const styles = StyleSheet.create({
  grid: { gap: 4 },
  handRow: { flexDirection: 'row', gap: 4 },
  handSlot: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingVertical: 3,
    alignItems: 'center',
    gap: 1,
  },
  emptySpacer: {
    flex: 1,
  },
  tileTag: { fontSize: 8.5, fontWeight: '800' },
});
