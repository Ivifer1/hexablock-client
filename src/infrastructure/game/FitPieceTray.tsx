import { useEffect, useMemo, useState } from 'react';
import {
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg from 'react-native-svg';
import type { FitPieceViewDTO } from '../../application/dtos';
import {
  AnimatedFade,
  AnimatedPulse,
  AnimatedScale,
  MOTION_SPRINGS,
  MOTION_TIMINGS,
  useReducedMotion,
} from '../motion';
import {
  BORDER_WIDTH,
  LETTER_SPACING,
  LIGHT_THEME,
  RADIUS,
  SPACING,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';
import { HexFilledTileSvg, axialToPixel } from './HexTileSvg';

const MINI_PIECE_VIEW_SIZE = 74;
const MINI_PIECE_PADDING = 10;
const TRAY_SLOT_HEIGHT = 104;
const TRAY_SLOT_WIDTH = 96;
const TRAY_DEAL_STAGGER_MS = 40;
const DRAG_ACTIVATION_DISTANCE = 8;
const ROTATE_HIT_SLOP = { top: 14, right: 14, bottom: 16, left: 16 } as const;

export function MiniFitPieceSvg({
  piece,
  size = MINI_PIECE_VIEW_SIZE,
  isDark = false,
  theme = LIGHT_THEME,
}: {
  readonly piece: FitPieceViewDTO;
  readonly size?: number;
  readonly isDark?: boolean;
  readonly theme?: Theme;
}) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const cell of piece.cells) {
    const { x, y } = axialToPixel(cell.q, cell.r, 1);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const unitW = maxX - minX + Math.sqrt(3);
  const unitH = maxY - minY + 2;
  const available = size - MINI_PIECE_PADDING * 2;
  const hexSize = Math.min(16, available / Math.max(1, unitW), available / Math.max(1, unitH));
  const offsetX = size / 2 - ((minX + maxX) / 2) * hexSize;
  const offsetY = size / 2 - ((minY + maxY) / 2) * hexSize;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {piece.cells.map((cell, index) => {
        const { x, y } = axialToPixel(cell.q, cell.r, hexSize);
        return (
          <HexFilledTileSvg
            key={`${piece.id}-${index}`}
            cx={offsetX + x}
            cy={offsetY + y}
            radius={hexSize * 0.91}
            colorKey={piece.color}
            theme={theme}
            isDark={isDark}
          />
        );
      })}
    </Svg>
  );
}

interface FitDragCallbacks {
  readonly piece: FitPieceViewDTO;
  readonly onSelect: (pieceId: string) => void;
  readonly onRotate: (pieceId: string) => void;
  readonly onDragStart: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
  readonly onDragMove: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
  readonly onDragEnd: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
}

function createStableFitDragController(initial: FitDragCallbacks) {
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
    callbacks.onDragEnd(callbacks.piece, dropX, dropY);
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_evt, gestureState) =>
      Math.hypot(gestureState.dx, gestureState.dy) >= DRAG_ACTIVATION_DISTANCE,
    onPanResponderTerminationRequest: () => !hasDragged,
    onPanResponderGrant: (evt) => {
      hasDragged = false;
      wasSelectedOnGrant = callbacks.piece.isSelected;
      lastX = evt.nativeEvent.pageX;
      lastY = evt.nativeEvent.pageY;
      if (!wasSelectedOnGrant) {
        callbacks.onSelect(callbacks.piece.id);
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
        callbacks.onDragStart(callbacks.piece, x, y);
      }

      callbacks.onDragMove(callbacks.piece, x, y);
    },
    onPanResponderRelease: (evt, gestureState) => {
      if (!hasDragged) {
        if (wasSelectedOnGrant) {
          callbacks.onRotate(callbacks.piece.id);
        }
        wasSelectedOnGrant = false;
        return;
      }
      wasSelectedOnGrant = false;
      finishDrag(
        gestureState.moveX || evt.nativeEvent.pageX,
        gestureState.moveY || evt.nativeEvent.pageY,
      );
    },
    onPanResponderTerminate: (evt, gestureState) => {
      wasSelectedOnGrant = false;
      finishDrag(
        gestureState.moveX || evt.nativeEvent.pageX,
        gestureState.moveY || evt.nativeEvent.pageY,
      );
    },
  });

  return {
    panHandlers: panResponder.panHandlers,
    setCallbacks(next: FitDragCallbacks) {
      callbacks = next;
    },
  };
}

interface FitPieceCardProps {
  readonly piece: FitPieceViewDTO;
  readonly index: number;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly accentColor: string;
  readonly isDragging: boolean;
  readonly onSelect: (pieceId: string) => void;
  readonly onRotate: (pieceId: string) => void;
  readonly onDragStart: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
  readonly onDragMove: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
  readonly onDragEnd: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
}

function FitPieceCard({
  piece,
  index,
  theme,
  isDark,
  accentColor,
  isDragging,
  onSelect,
  onRotate,
  onDragStart,
  onDragMove,
  onDragEnd,
}: FitPieceCardProps) {
  const reduceMotion = useReducedMotion();
  const orientationKey = piece.cells.map((c) => `${c.q},${c.r}`).join('|');

  const [dragController] = useState(() =>
    createStableFitDragController({
      piece,
      onSelect,
      onRotate,
      onDragStart,
      onDragMove,
      onDragEnd,
    }),
  );

  useEffect(() => {
    dragController.setCallbacks({
      piece,
      onSelect,
      onRotate,
      onDragStart,
      onDragMove,
      onDragEnd,
    });
  }, [dragController, piece, onSelect, onRotate, onDragStart, onDragMove, onDragEnd]);

  const slotBorderWidth = piece.isSelected ? BORDER_WIDTH.thick : BORDER_WIDTH.thin;

  return (
    <AnimatedScale
      scale={isDragging ? 0.94 : piece.isSelected ? 1.02 : 1}
      spring={MOTION_SPRINGS.snappy}
      reduceMotion={reduceMotion}
      style={styles.slotWrapper}
    >
      <View
        testID={`fit-tray-piece-${piece.id}`}
        renderToHardwareTextureAndroid
        collapsable={false}
        style={[
          styles.slot,
          theme.shadowLow,
          {
            backgroundColor: theme.surface,
            borderColor: piece.isSelected ? accentColor : theme.borderDefault,
            borderWidth: slotBorderWidth,
            opacity: isDragging ? 0.3 : 1,
          },
        ]}
      >
        <AnimatedFade
          key={piece.id}
          triggerKey={piece.id}
          animateOnMount
          fromOpacity={0}
          fromScale={0.78}
          durationMs={MOTION_TIMINGS.cardFade.durationMs + index * TRAY_DEAL_STAGGER_MS}
          reduceMotion={reduceMotion}
          style={styles.slotContent}
        >
          <View style={styles.dragArea} {...dragController.panHandlers}>
            <AnimatedPulse
              key={piece.id}
              triggerKey={orientationKey}
              fromScale={0.86}
              spring={MOTION_SPRINGS.snappy}
              reduceMotion={reduceMotion}
            >
              <MiniFitPieceSvg piece={piece} isDark={isDark} theme={theme} />
            </AnimatedPulse>
          </View>
          <Pressable
            testID={`fit-rotate-piece-${piece.id}`}
            onPress={() => onRotate(piece.id)}
            hitSlop={ROTATE_HIT_SLOP}
            style={styles.rotateBtn}
            accessibilityRole="button"
            accessibilityLabel={`rotate-piece-${piece.id}`}
          >
            <Text selectable={false} style={[styles.rotateText, { color: theme.textPrimary }]}>
              ↻
            </Text>
          </Pressable>
        </AnimatedFade>
      </View>
    </AnimatedScale>
  );
}

interface FitPieceTrayProps {
  readonly pieces: readonly FitPieceViewDTO[];
  readonly draggingPieceId?: string | null;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly undoLabel: string;
  readonly redoLabel: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly accentColor: string;
  readonly onSelectPiece: (pieceId: string) => void;
  readonly onRotatePiece: (pieceId: string) => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onDragStart: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
  readonly onDragMove: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
  readonly onDragEnd: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
}

export function FitPieceTray({
  pieces,
  draggingPieceId = null,
  canUndo,
  canRedo,
  undoLabel,
  redoLabel,
  theme,
  isDark,
  accentColor,
  onSelectPiece,
  onRotatePiece,
  onUndo,
  onRedo,
  onDragStart,
  onDragMove,
  onDragEnd,
}: FitPieceTrayProps) {
  const pillStyles = useMemo(() => createPillStyles(theme, accentColor), [theme, accentColor]);

  return (
    <View style={styles.wrapper} testID="fit-piece-tray">
      <View style={pillStyles.actionsRow}>
        <Pressable
          testID="fit-undo-button"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canUndo }}
          disabled={!canUndo}
          onPress={onUndo}
          style={({ pressed }) => [
            pillStyles.secondaryPill,
            !canUndo && pillStyles.pillDisabled,
            pressed && canUndo && pillStyles.secondaryPillPressed,
          ]}
        >
          <Text style={[pillStyles.secondaryPillText, !canUndo && pillStyles.pillTextDisabled]}>
            {`↩ ${undoLabel}`}
          </Text>
        </Pressable>

        <Pressable
          testID="fit-redo-button"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canRedo }}
          disabled={!canRedo}
          onPress={onRedo}
          style={({ pressed }) => [
            pillStyles.secondaryPill,
            !canRedo && pillStyles.pillDisabled,
            pressed && canRedo && pillStyles.secondaryPillPressed,
          ]}
        >
          <Text style={[pillStyles.secondaryPillText, !canRedo && pillStyles.pillTextDisabled]}>
            {`↪ ${redoLabel}`}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.piecesRow}
        style={styles.scrollView}
      >
        {pieces.map((piece, idx) => (
          <FitPieceCard
            key={piece.id}
            piece={piece}
            index={idx}
            theme={theme}
            isDark={isDark}
            accentColor={accentColor}
            isDragging={draggingPieceId === piece.id}
            onSelect={onSelectPiece}
            onRotate={onRotatePiece}
            onDragStart={onDragStart}
            onDragMove={onDragMove}
            onDragEnd={onDragEnd}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function createPillStyles(theme: Theme, accentColor: string) {
  return StyleSheet.create({
    actionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.s3,
    },
    secondaryPill: {
      height: 36,
      paddingHorizontal: SPACING.s4,
      borderRadius: RADIUS.full,
      backgroundColor: theme.surface,
      borderWidth: BORDER_WIDTH.thin,
      borderColor: blendHex(theme.borderDefault, accentColor, 0.35),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryPillPressed: {
      opacity: 0.78,
    },
    secondaryPillText: {
      fontSize: TYPOGRAPHY.caption.fontSize,
      lineHeight: TYPOGRAPHY.caption.lineHeight,
      fontWeight: '700',
      color: theme.textPrimary,
      letterSpacing: LETTER_SPACING.wide,
    },
    pillDisabled: {
      opacity: 0.4,
      borderColor: theme.borderDefault,
    },
    pillTextDisabled: {
      color: theme.textSecondary,
    },
  });
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignItems: 'center',
    gap: SPACING.s3,
  },
  scrollView: {
    width: '100%',
  },
  piecesRow: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.s3,
    paddingHorizontal: SPACING.s1,
    paddingVertical: SPACING.s1,
  },
  slotWrapper: {
    width: TRAY_SLOT_WIDTH,
    height: TRAY_SLOT_HEIGHT,
  },
  slot: {
    width: TRAY_SLOT_WIDTH,
    height: TRAY_SLOT_HEIGHT,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  slotContent: {
    width: '100%',
    height: '100%',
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
