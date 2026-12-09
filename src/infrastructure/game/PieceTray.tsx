import { memo, useEffect, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';
import type { TrayPieceViewDTO } from '../../application/dtos';
import {
  AnimatedFade,
  AnimatedPulse,
  AnimatedScale,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useReducedMotion,
} from '../motion';
import { BORDER_WIDTH, LIGHT_THEME, RADIUS, SPACING, type Theme } from '../theme';
import {
  axialToPixel,
  HexFilledTileSvg,
  resolveLinesPieceColor,
} from './HexTileSvg';

interface PieceTrayProps {
  readonly tray: readonly (TrayPieceViewDTO | null)[];
  readonly trayCellColors?: readonly (readonly string[] | undefined)[];
  readonly accentColor: string;
  readonly isDark: boolean;
  readonly theme?: Theme;
  readonly draggingIndex: number | null;
  readonly onSelectPiece: (trayIndex: number) => void;
  readonly onRotatePiece: (trayIndex: number) => void;
  readonly onDragStart: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragMove: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragEnd: (trayIndex: number, pageX: number, pageY: number) => void;
}

export function MiniPieceSvg({
  piece,
  cellColors,
  hexSize = 13,
  svgSize = 72,
  theme = LIGHT_THEME,
  isDark = false,
}: {
  readonly piece: TrayPieceViewDTO;
  readonly cellColors?: readonly string[];
  readonly hexSize?: number;
  readonly svgSize?: number;
  readonly theme?: Theme;
  readonly isDark?: boolean;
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
  const fallbackFill = resolveLinesPieceColor(piece.color, theme);

  return (
    <Svg width={svgSize} height={svgSize} viewBox={`0 0 ${boxSpan} ${boxSpan}`}>
      {pixels.map((pos, idx) => {
        const fill = cellColors?.[idx] ?? fallbackFill;
        return (
          <HexFilledTileSvg
            key={`${piece.id}-${idx}`}
            cx={pos.x + offsetX}
            cy={pos.y + offsetY}
            radius={hexSize - 1.5}
            colorKey={piece.color}
            fillOverride={fill}
            strokeWidthOverride={1.5}
            theme={theme}
            isDark={isDark}
          />
        );
      })}
    </Svg>
  );
}

const TRAY_SLOT_HEIGHT = 104;
const TRAY_DEAL_STAGGER_MS = 45;
const DRAG_ACTIVATION_DISTANCE = 8;
const ROTATE_HIT_SLOP = { top: 14, right: 14, bottom: 16, left: 16 } as const;

export interface PieceDragResponderCallbacks {
  readonly slotIndex: number;
  readonly isSelected: boolean;
  readonly onSelectPiece: (trayIndex: number) => void;
  readonly onRotatePiece: (trayIndex: number) => void;
  readonly onDragStart: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragMove: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragEnd: (trayIndex: number, pageX: number, pageY: number) => void;
}

export function createStablePieceDragController(initial: PieceDragResponderCallbacks) {
  let callbacks = initial;
  let hasDragged = false;
  let wasSelectedOnGrant = false;
  let lastX = 0;
  let lastY = 0;

  const finishDrag = (fallbackX: number, fallbackY: number) => {
    if (!hasDragged) return;
    hasDragged = false;
    const dropX = fallbackX || lastX;
    const dropY = fallbackY || lastY;
    callbacks.onDragEnd(callbacks.slotIndex, dropX, dropY);
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_evt, gestureState) =>
      Math.hypot(gestureState.dx, gestureState.dy) >= DRAG_ACTIVATION_DISTANCE,
    onPanResponderTerminationRequest: () => !hasDragged,
    onPanResponderGrant: (evt) => {
      hasDragged = false;
      wasSelectedOnGrant = callbacks.isSelected;
      lastX = evt.nativeEvent.pageX;
      lastY = evt.nativeEvent.pageY;
      if (!wasSelectedOnGrant) {
        callbacks.onSelectPiece(callbacks.slotIndex);
      }
    },
    onPanResponderMove: (evt, gestureState) => {
      const x = gestureState.moveX || evt.nativeEvent.pageX;
      const y = gestureState.moveY || evt.nativeEvent.pageY;
      lastX = x;
      lastY = y;

      if (!hasDragged) {
        if (Math.hypot(gestureState.dx, gestureState.dy) < DRAG_ACTIVATION_DISTANCE) {
          return;
        }
        hasDragged = true;
        callbacks.onDragStart(callbacks.slotIndex, x, y);
      }

      callbacks.onDragMove(callbacks.slotIndex, x, y);
    },
    onPanResponderRelease: (evt, gestureState) => {
      if (!hasDragged) {
        if (wasSelectedOnGrant) {
          callbacks.onRotatePiece(callbacks.slotIndex);
        }
        wasSelectedOnGrant = false;
        return;
      }
      wasSelectedOnGrant = false;
      finishDrag(gestureState.moveX || evt.nativeEvent.pageX, gestureState.moveY || evt.nativeEvent.pageY);
    },
    onPanResponderTerminate: (evt, gestureState) => {
      wasSelectedOnGrant = false;
      finishDrag(gestureState.moveX || evt.nativeEvent.pageX, gestureState.moveY || evt.nativeEvent.pageY);
    },
  });

  return {
    panHandlers: panResponder.panHandlers,
    setCallbacks(next: PieceDragResponderCallbacks) {
      callbacks = next;
    },
  };
}

interface TraySlotHostProps {
  readonly piece: TrayPieceViewDTO | null;
  readonly cellColors?: readonly string[];
  readonly slotIndex: number;
  readonly accentColor: string;
  readonly isDark: boolean;
  readonly theme: Theme;
  readonly isDragging: boolean;
  readonly onSelectPiece: (trayIndex: number) => void;
  readonly onRotatePiece: (trayIndex: number) => void;
  readonly onDragStart: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragMove: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragEnd: (trayIndex: number, pageX: number, pageY: number) => void;
}

function TraySlotHost({
  piece,
  cellColors,
  slotIndex,
  accentColor,
  isDark,
  theme,
  isDragging,
  onSelectPiece,
  onRotatePiece,
  onDragStart,
  onDragMove,
  onDragEnd,
}: TraySlotHostProps) {
  const reduceMotion = useReducedMotion();
  const isVisible = piece !== null;
  const [cachedPiece, setCachedPiece] = useState<TrayPieceViewDTO | null>(piece);

  if (piece !== null && cachedPiece !== piece) {
    setCachedPiece(piece);
  }

  const activePiece = piece ?? cachedPiece;
  const isSelected = Boolean(piece?.isSelected);
  const slotBorderWidth = isSelected ? BORDER_WIDTH.thick : BORDER_WIDTH.thin;

  return (
    <View style={styles.slotWrapper}>
      <AnimatedScale
        scale={isVisible && isDragging ? 0.94 : isSelected ? 1.02 : 1}
        spring={MOTION_SPRINGS.snappy}
        reduceMotion={reduceMotion}
        style={styles.slotOverlay}
      >
        <View
          testID={isVisible ? `tray-piece-${slotIndex}` : undefined}
          renderToHardwareTextureAndroid
          collapsable={false}
          style={[
            styles.slot,
            isVisible && theme.shadowLow,
            {
              backgroundColor: isVisible ? theme.surface : theme.surfaceSubdued,
              borderColor: isSelected ? accentColor : theme.borderDefault,
              borderWidth: slotBorderWidth,
              opacity: !isVisible ? 0.4 : isDragging ? 0.3 : 1,
            },
          ]}
        >
          {activePiece ? (
            <AnimatedFade
              key={activePiece.id}
              triggerKey={activePiece.id}
              visible={isVisible}
              onExited={() => setCachedPiece(null)}
              animateOnMount
              fromOpacity={0}
              fromScale={0.78}
              durationMs={MOTION_TIMINGS.cardFade.durationMs + slotIndex * TRAY_DEAL_STAGGER_MS}
              reduceMotion={reduceMotion}
              style={styles.slotContent}
            >
              <View
                pointerEvents={isVisible ? 'auto' : 'none'}
                style={styles.slotContent}
              >
                <DraggableTraySlot
                  piece={activePiece}
                  cellColors={cellColors}
                  slotIndex={slotIndex}
                  isDark={isDark}
                  theme={theme}
                  onSelectPiece={onSelectPiece}
                  onRotatePiece={onRotatePiece}
                  onDragStart={onDragStart}
                  onDragMove={onDragMove}
                  onDragEnd={onDragEnd}
                />
              </View>
            </AnimatedFade>
          ) : null}
        </View>
      </AnimatedScale>
    </View>
  );
}

interface DraggableTraySlotProps {
  readonly piece: TrayPieceViewDTO;
  readonly cellColors?: readonly string[];
  readonly slotIndex: number;
  readonly isDark: boolean;
  readonly theme: Theme;
  readonly onSelectPiece: (trayIndex: number) => void;
  readonly onRotatePiece: (trayIndex: number) => void;
  readonly onDragStart: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragMove: (trayIndex: number, pageX: number, pageY: number) => void;
  readonly onDragEnd: (trayIndex: number, pageX: number, pageY: number) => void;
}

function DraggableTraySlot({
  piece,
  cellColors,
  slotIndex,
  isDark,
  theme,
  onSelectPiece,
  onRotatePiece,
  onDragStart,
  onDragMove,
  onDragEnd,
}: DraggableTraySlotProps) {
  const reduceMotion = useReducedMotion();
  const orientationKey = piece.cells.map((c) => `${c.q},${c.r}`).join('|');

  const [dragController] = useState(() =>
    createStablePieceDragController({
      slotIndex,
      isSelected: piece.isSelected,
      onSelectPiece,
      onRotatePiece,
      onDragStart,
      onDragMove,
      onDragEnd,
    }),
  );

  useEffect(() => {
    dragController.setCallbacks({
      slotIndex,
      isSelected: piece.isSelected,
      onSelectPiece,
      onRotatePiece,
      onDragStart,
      onDragMove,
      onDragEnd,
    });
  }, [dragController, slotIndex, piece.isSelected, onSelectPiece, onRotatePiece, onDragStart, onDragMove, onDragEnd]);

  return (
    <View style={styles.slotContent}>
      <View style={styles.dragArea} {...dragController.panHandlers}>
        <AnimatedPulse
          key={piece.id}
          triggerKey={orientationKey}
          fromScale={0.86}
          spring={MOTION_SPRINGS.snappy}
          reduceMotion={reduceMotion}
        >
          <MiniPieceSvg piece={piece} cellColors={cellColors} theme={theme} isDark={isDark} />
        </AnimatedPulse>
      </View>
      <Pressable
        testID={`rotate-piece-${slotIndex}`}
        onPress={() => onRotatePiece(slotIndex)}
        hitSlop={ROTATE_HIT_SLOP}
        style={styles.rotateBtn}
        accessibilityLabel={`rotate-piece-${slotIndex}`}
      >
        <Text selectable={false} style={[styles.rotateText, { color: theme.textPrimary }]}>
          ↻
        </Text>
      </Pressable>
    </View>
  );
}

function areTrayPiecesEqual(
  a: readonly (TrayPieceViewDTO | null)[],
  b: readonly (TrayPieceViewDTO | null)[],
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const left = a[i];
    const right = b[i];
    if (left === right) continue;
    if (!left || !right) return false;
    if (
      left.id !== right.id ||
      left.color !== right.color ||
      left.isSelected !== right.isSelected ||
      left.cells.length !== right.cells.length
    ) {
      return false;
    }
    for (let j = 0; j < left.cells.length; j += 1) {
      if (left.cells[j].q !== right.cells[j].q || left.cells[j].r !== right.cells[j].r) {
        return false;
      }
    }
  }
  return true;
}

function areTrayCellColorsEqual(
  a?: readonly (readonly string[] | undefined)[],
  b?: readonly (readonly string[] | undefined)[],
): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export const PieceTray = memo(
  function PieceTray({
    tray,
    trayCellColors,
    accentColor,
    isDark,
    theme = LIGHT_THEME,
    draggingIndex,
    onSelectPiece,
    onRotatePiece,
    onDragStart,
    onDragMove,
    onDragEnd,
  }: PieceTrayProps) {
    return (
      <View style={styles.row} accessibilityLabel="piece-tray">
        {tray.map((piece, idx) => (
          <TraySlotHost
            key={`tray-slot-${idx}`}
            piece={piece}
            cellColors={trayCellColors?.[idx]}
            slotIndex={idx}
            accentColor={accentColor}
            isDark={isDark}
            theme={theme}
            isDragging={draggingIndex === idx}
            onSelectPiece={onSelectPiece}
            onRotatePiece={onRotatePiece}
            onDragStart={onDragStart}
            onDragMove={onDragMove}
            onDragEnd={onDragEnd}
          />
        ))}
      </View>
    );
  },
  (prev, next) =>
    prev.draggingIndex === next.draggingIndex &&
    prev.accentColor === next.accentColor &&
    prev.isDark === next.isDark &&
    prev.theme === next.theme &&
    prev.onSelectPiece === next.onSelectPiece &&
    prev.onRotatePiece === next.onRotatePiece &&
    prev.onDragStart === next.onDragStart &&
    prev.onDragMove === next.onDragMove &&
    prev.onDragEnd === next.onDragEnd &&
    areTrayPiecesEqual(prev.tray, next.tray) &&
    areTrayCellColorsEqual(prev.trayCellColors, next.trayCellColors),
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: SPACING.s3,
    width: '100%',
    maxWidth: 420,
    height: TRAY_SLOT_HEIGHT,
  },
  slotWrapper: {
    flex: 1,
    height: TRAY_SLOT_HEIGHT,
    position: 'relative',
  },
  slotOverlay: {
    width: '100%',
    height: TRAY_SLOT_HEIGHT,
  },
  slotContent: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  slot: {
    width: '100%',
    height: TRAY_SLOT_HEIGHT,
    borderRadius: RADIUS.lg,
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
    touchAction: 'none',
    cursor: 'grab',
  } as Record<string, unknown>,
  rotateBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    elevation: 2,
    userSelect: 'none',
  } as Record<string, unknown>,
  rotateText: {
    fontSize: 20,
    lineHeight: 22,
    fontWeight: '700',
    userSelect: 'none',
  } as Record<string, unknown>,
});
