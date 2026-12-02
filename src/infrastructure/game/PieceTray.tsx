import { useMemo } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import type { TrayPieceViewDTO } from '../../application/dtos';
import { AnimatedPulse, AnimatedScale, MOTION_SPRINGS, useReducedMotion } from '../motion';
import { axialToPixel, CELL_COLOR_PALETTE, hexPolygonPoints } from './HexBoardSvg';

interface PieceTrayProps {
  readonly tray: readonly (TrayPieceViewDTO | null)[];
  readonly accentColor: string;
  readonly isDark: boolean;
  readonly draggingIndex: number | null;
  readonly onSelectPiece: (trayIndex: number) => void;
  readonly onRotatePiece: (trayIndex: number) => void;
  readonly onDragStart: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragMove: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragEnd: (trayIndex: number, pageX: number, pageY: number) => void;
}

export function MiniPieceSvg({
  piece,
  hexSize = 13,
  svgSize = 72,
}: {
  readonly piece: TrayPieceViewDTO;
  readonly hexSize?: number;
  readonly svgSize?: number;
}) {
  const pixels = piece.cells.map((c) => axialToPixel(c.q, c.r, hexSize));
  const minX = Math.min(...pixels.map((p) => p.x)) - hexSize;
  const maxX = Math.max(...pixels.map((p) => p.x)) + hexSize;
  const minY = Math.min(...pixels.map((p) => p.y)) - hexSize;
  const maxY = Math.max(...pixels.map((p) => p.y)) + hexSize;
  const boxSpan = Math.max(52, maxX - minX + 10, maxY - minY + 10);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const offsetX = boxSpan / 2 - centerX;
  const offsetY = boxSpan / 2 - centerY;
  const fill = CELL_COLOR_PALETTE[piece.color] ?? '#0891B2';

  return (
    <Svg width={svgSize} height={svgSize} viewBox={`0 0 ${boxSpan} ${boxSpan}`}>
      {pixels.map((pos, idx) => (
        <Polygon
          key={`${piece.id}-${idx}`}
          points={hexPolygonPoints(pos.x + offsetX, pos.y + offsetY, hexSize - 1.5)}
          fill={fill}
          stroke="#FFFFFF"
          strokeWidth={1.2}
        />
      ))}
    </Svg>
  );
}

interface DraggableTraySlotProps {
  readonly piece: TrayPieceViewDTO;
  readonly slotIndex: number;
  readonly accentColor: string;
  readonly isDark: boolean;
  readonly isDragging: boolean;
  readonly onSelectPiece: (trayIndex: number) => void;
  readonly onRotatePiece: (trayIndex: number) => void;
  readonly onDragStart: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragMove: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragEnd: (trayIndex: number, pageX: number, pageY: number) => void;
}

function DraggableTraySlot({
  piece,
  slotIndex,
  accentColor,
  isDark,
  isDragging,
  onSelectPiece,
  onRotatePiece,
  onDragStart,
  onDragMove,
  onDragEnd,
}: DraggableTraySlotProps) {
  const slotBg = isDark ? '#1E293B' : '#FFFFFF';
  const defaultBorder = isDark ? '#334155' : '#CBD5E1';
  const rotateBg = isDark ? '#334155' : '#F1F5F9';
  const rotateText = isDark ? '#E2E8F0' : '#0F172A';
  const reduceMotion = useReducedMotion();
  const orientationKey = piece.cells.map((c) => `${c.q},${c.r}`).join('|');

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          onSelectPiece(slotIndex);
          onDragStart(slotIndex, evt.nativeEvent.pageX, evt.nativeEvent.pageY);
        },
        onPanResponderMove: (evt, gestureState) => {
          const x = gestureState.moveX || evt.nativeEvent.pageX;
          const y = gestureState.moveY || evt.nativeEvent.pageY;
          onDragMove(slotIndex, x, y);
        },
        onPanResponderRelease: (evt, gestureState) => {
          const x = gestureState.moveX || evt.nativeEvent.pageX;
          const y = gestureState.moveY || evt.nativeEvent.pageY;
          onDragEnd(slotIndex, x, y);
        },
        onPanResponderTerminate: (evt, gestureState) => {
          const x = gestureState.moveX || evt.nativeEvent.pageX;
          const y = gestureState.moveY || evt.nativeEvent.pageY;
          onDragEnd(slotIndex, x, y);
        },
      }),
    [slotIndex, onSelectPiece, onDragStart, onDragMove, onDragEnd],
  );

  return (
    <AnimatedScale
      scale={isDragging ? 0.92 : piece.isSelected ? 1.04 : 1}
      spring={MOTION_SPRINGS.snappy}
      reduceMotion={reduceMotion}
      style={styles.slotWrapper}
    >
      <View
        testID={`tray-piece-${slotIndex}`}
        style={[
          styles.slot,
          {
            backgroundColor: slotBg,
            borderColor: piece.isSelected ? accentColor : defaultBorder,
            borderWidth: piece.isSelected ? 2.5 : 1.5,
            opacity: isDragging ? 0.3 : 1,
          },
        ]}
      >
        <View style={styles.dragArea} {...panResponder.panHandlers}>
          <AnimatedPulse
            triggerKey={orientationKey}
            fromScale={0.86}
            spring={MOTION_SPRINGS.snappy}
            reduceMotion={reduceMotion}
          >
            <MiniPieceSvg piece={piece} />
          </AnimatedPulse>
        </View>
        <Pressable
          testID={`rotate-piece-${slotIndex}`}
          onPress={() => onRotatePiece(slotIndex)}
          style={[styles.rotateBtn, { backgroundColor: rotateBg }]}
          accessibilityLabel={`rotate-piece-${slotIndex}`}
        >
          <Text selectable={false} style={[styles.rotateText, { color: rotateText }]}>
            ↻
          </Text>
        </Pressable>
      </View>
    </AnimatedScale>
  );
}

export function PieceTray({
  tray,
  accentColor,
  isDark,
  draggingIndex,
  onSelectPiece,
  onRotatePiece,
  onDragStart,
  onDragMove,
  onDragEnd,
}: PieceTrayProps) {
  const slotBg = isDark ? '#1E293B' : '#FFFFFF';
  const defaultBorder = isDark ? '#334155' : '#CBD5E1';

  return (
    <View style={styles.row} accessibilityLabel="piece-tray">
      {tray.map((piece, idx) => {
        if (!piece) {
          return (
            <View
              key={`empty-${idx}`}
              style={[
                styles.slot,
                { backgroundColor: slotBg, borderColor: defaultBorder, opacity: 0.35 },
              ]}
            />
          );
        }
        return (
          <DraggableTraySlot
            key={`${piece.id}-${idx}`}
            piece={piece}
            slotIndex={idx}
            accentColor={accentColor}
            isDark={isDark}
            isDragging={draggingIndex === idx}
            onSelectPiece={onSelectPiece}
            onRotatePiece={onRotatePiece}
            onDragStart={onDragStart}
            onDragMove={onDragMove}
            onDragEnd={onDragEnd}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 380,
  },
  slotWrapper: {
    flex: 1,
  },
  slot: {
    flex: 1,
    height: 104,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dragArea: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    userSelect: 'none',
    cursor: 'grab',
  } as Record<string, unknown>,
  rotateBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    userSelect: 'none',
  } as Record<string, unknown>,
  rotateText: {
    fontSize: 15,
    fontWeight: '700',
    userSelect: 'none',
  } as Record<string, unknown>,
});
