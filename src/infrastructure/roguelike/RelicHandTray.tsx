import { useMemo } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';
import type { RoguelikeHandTileDTO } from '../../application/dtos';
import { CELL_COLOR_PALETTE, hexPolygonPoints } from '../game/HexBoardSvg';
import { RADIUS, type Theme } from '../theme';

interface RelicHandTrayProps {
  readonly hand: readonly RoguelikeHandTileDTO[];
  readonly hideHandColors: boolean;
  readonly draggingIndex: number | null;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly onSelectTile: (index: number) => void;
  readonly onDragStart: (tile: RoguelikeHandTileDTO, pageX: number, pageY: number) => void;
  readonly onDragMove: (pageX: number, pageY: number) => void;
  readonly onDragEnd: (index: number, pageX: number, pageY: number) => void;
}

const BLIND_TILE_COLOR = '#475569';

interface DraggableTileProps {
  readonly tile: RoguelikeHandTileDTO;
  readonly hideColor: boolean;
  readonly isDragging: boolean;
  readonly accentColor: string;
  readonly theme: Theme;
  readonly onSelectTile: (index: number) => void;
  readonly onDragStart: (tile: RoguelikeHandTileDTO, pageX: number, pageY: number) => void;
  readonly onDragMove: (pageX: number, pageY: number) => void;
  readonly onDragEnd: (index: number, pageX: number, pageY: number) => void;
}

function DraggableHandSlot({
  tile,
  hideColor,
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
          const x = gesture.moveX || evt.nativeEvent.pageX;
          const y = gesture.moveY || evt.nativeEvent.pageY;
          onDragMove(x, y);
        },
        onPanResponderRelease: (evt, gesture) => {
          const x = gesture.moveX || evt.nativeEvent.pageX;
          const y = gesture.moveY || evt.nativeEvent.pageY;
          onDragEnd(tile.index, x, y);
        },
        onPanResponderTerminate: (evt, gesture) => {
          const x = gesture.moveX || evt.nativeEvent.pageX;
          const y = gesture.moveY || evt.nativeEvent.pageY;
          onDragEnd(tile.index, x, y);
        },
      }),
    [tile, onSelectTile, onDragStart, onDragMove, onDragEnd],
  );

  const fill = hideColor
    ? BLIND_TILE_COLOR
    : (CELL_COLOR_PALETTE[tile.color] ?? accentColor);

  return (
    <View
      {...responder.panHandlers}
      style={[
        styles.handSlot,
        {
          backgroundColor: tile.isSelected ? `${accentColor}1E` : theme.surfaceSubdued,
          borderColor: tile.isSelected ? accentColor : theme.borderDefault,
          opacity: tile.isPlaced || isDragging ? 0.25 : 1,
          transform: [{ translateY: tile.isSelected && !isDragging ? -5 : 0 }],
        },
      ]}
    >
      <Svg width={36} height={36} viewBox="-22 -22 44 44">
        <Polygon
          points={hexPolygonPoints(0, 0, 18)}
          fill={fill}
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
          {hideColor ? '?' : String(tile.value)}
        </SvgText>
      </Svg>
      <Text style={[styles.tileTag, { color: theme.textSecondary }]}>
        {hideColor ? 'Oculto' : `+${tile.value}`}
      </Text>
    </View>
  );
}

export function RelicHandTray({
  hand,
  hideHandColors,
  draggingIndex,
  accentColor,
  theme,
  onSelectTile,
  onDragStart,
  onDragMove,
  onDragEnd,
}: RelicHandTrayProps) {
  return (
    <View style={styles.handRow}>
      {hand.map((tile) => (
        <DraggableHandSlot
          key={tile.id}
          tile={tile}
          hideColor={hideHandColors}
          isDragging={draggingIndex === tile.index}
          accentColor={accentColor}
          theme={theme}
          onSelectTile={onSelectTile}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
          onDragEnd={onDragEnd}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  handRow: { flexDirection: 'row', gap: 5 },
  handSlot: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingVertical: 5,
    alignItems: 'center',
    gap: 2,
  },
  tileTag: { fontSize: 9, fontWeight: '800' },
});
