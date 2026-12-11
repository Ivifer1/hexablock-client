import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg from 'react-native-svg';
import type { FitPieceViewDTO } from '../../application/dtos';
import {
  BORDER_WIDTH,
  LIGHT_THEME,
  RADIUS,
  SPACING,
  TINT_RATIO,
  TYPOGRAPHY,
  blendHex,
  type Theme,
} from '../theme';
import { createStablePieceDragController } from './dragInteraction';
import { HexFilledTileSvg, axialToPixel } from './HexTileSvg';

const MINI_PIECE_VIEW_SIZE = 74;
const MINI_PIECE_PADDING = 10;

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
            radius={hexSize * 0.92}
            colorKey={piece.color}
            theme={theme}
            isDark={isDark}
          />
        );
      })}
    </Svg>
  );
}

interface FitPieceCardProps {
  readonly piece: FitPieceViewDTO;
  readonly isDragging: boolean;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly accentColor: string;
  readonly onSelect: (pieceId: string) => void;
  readonly onRotate: (pieceId: string) => void;
  readonly onDragStart: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
  readonly onDragMove: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
  readonly onDragEnd: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
}

function FitPieceCard({
  piece,
  isDragging,
  theme,
  isDark,
  accentColor,
  onSelect,
  onRotate,
  onDragStart,
  onDragMove,
  onDragEnd,
}: FitPieceCardProps) {
  const [dragController] = useState(() =>
    createStablePieceDragController<FitPieceViewDTO>({
      slotIndex: piece,
      isSelected: piece.isSelected,
      onSelectPiece: (target) => onSelect(target.id),
      onRotatePiece: (target) => onRotate(target.id),
      onDragStart,
      onDragMove,
      onDragEnd,
    }),
  );

  useEffect(() => {
    dragController.setCallbacks({
      slotIndex: piece,
      isSelected: piece.isSelected,
      onSelectPiece: (target) => onSelect(target.id),
      onRotatePiece: (target) => onRotate(target.id),
      onDragStart,
      onDragMove,
      onDragEnd,
    });
  }, [dragController, piece, onSelect, onRotate, onDragStart, onDragMove, onDragEnd]);

  const bgColor = piece.isSelected
    ? blendHex(theme.surface, accentColor, isDark ? TINT_RATIO.medium : TINT_RATIO.subtle)
    : theme.surface;

  return (
    <View
      testID={`fit-tray-piece-${piece.id}`}
      accessibilityRole="button"
      accessibilityLabel={`Piece ${piece.id}`}
      {...dragController.panHandlers}
      style={[
        styles.pieceCard,
        Platform.OS === 'web' ? styles.webDragArea : null,
        {
          backgroundColor: bgColor,
          borderColor: piece.isSelected ? accentColor : theme.borderDefault,
          borderWidth: piece.isSelected ? BORDER_WIDTH.thick : BORDER_WIDTH.thin,
          opacity: isDragging ? 0.35 : 1,
        },
      ]}
    >
      <MiniFitPieceSvg piece={piece} isDark={isDark} theme={theme} />
    </View>
  );
}

interface FitPieceTrayProps {
  readonly pieces: readonly FitPieceViewDTO[];
  readonly selectedPieceId: string | null;
  readonly draggingPieceId?: string | null;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly rotateLabel: string;
  readonly undoLabel: string;
  readonly redoLabel: string;
  readonly trayTitle: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly accentColor: string;
  readonly onSelectPiece: (pieceId: string) => void;
  readonly onRotatePiece?: (pieceId: string) => void;
  readonly onRotateSelected: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onDragStart: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
  readonly onDragMove: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
  readonly onDragEnd: (piece: FitPieceViewDTO, pageX: number, pageY: number) => void;
}

export function FitPieceTray({
  pieces,
  selectedPieceId,
  draggingPieceId = null,
  canUndo,
  canRedo,
  rotateLabel,
  undoLabel,
  redoLabel,
  trayTitle,
  theme,
  isDark,
  accentColor,
  onSelectPiece,
  onRotatePiece,
  onRotateSelected,
  onUndo,
  onRedo,
  onDragStart,
  onDragMove,
  onDragEnd,
}: FitPieceTrayProps) {
  const handleRotate = (pieceId: string) => {
    if (onRotatePiece) {
      onRotatePiece(pieceId);
    } else {
      onRotateSelected();
    }
  };

  return (
    <View style={styles.wrapper} testID="fit-piece-tray">
      <View style={styles.headerRow}>
        <Text style={[styles.trayTitle, { color: theme.textSecondary }]}>{trayTitle}</Text>
        <View style={styles.actionsRow}>
          <Pressable
            testID="fit-rotate-button"
            disabled={!selectedPieceId}
            onPress={onRotateSelected}
            style={[
              styles.actionButton,
              {
                backgroundColor: selectedPieceId ? accentColor : theme.surface,
                borderColor: selectedPieceId ? accentColor : theme.borderDefault,
                opacity: selectedPieceId ? 1 : 0.45,
              },
            ]}
          >
            <Text
              style={[
                styles.actionLabel,
                { color: selectedPieceId ? '#FFFFFF' : theme.textSecondary },
              ]}
            >
              ↻ {rotateLabel}
            </Text>
          </Pressable>

          <Pressable
            testID="fit-undo-button"
            disabled={!canUndo}
            onPress={onUndo}
            style={[
              styles.actionButton,
              {
                backgroundColor: theme.surface,
                borderColor: theme.borderDefault,
                opacity: canUndo ? 1 : 0.45,
              },
            ]}
          >
            <Text style={[styles.actionLabel, { color: theme.textPrimary }]}>↶ {undoLabel}</Text>
          </Pressable>

          <Pressable
            testID="fit-redo-button"
            disabled={!canRedo}
            onPress={onRedo}
            style={[
              styles.actionButton,
              {
                backgroundColor: theme.surface,
                borderColor: theme.borderDefault,
                opacity: canRedo ? 1 : 0.45,
              },
            ]}
          >
            <Text style={[styles.actionLabel, { color: theme.textPrimary }]}>↷ {redoLabel}</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        horizontal
        scrollEnabled={draggingPieceId === null}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.piecesRow}
      >
        {pieces.map((piece) => (
          <FitPieceCard
            key={piece.id}
            piece={piece}
            isDragging={draggingPieceId === piece.id}
            theme={theme}
            isDark={isDark}
            accentColor={accentColor}
            onSelect={onSelectPiece}
            onRotate={handleRotate}
            onDragStart={onDragStart}
            onDragMove={onDragMove}
            onDragEnd={onDragEnd}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: SPACING.s2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.s2,
  },
  trayTitle: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s1,
  },
  actionButton: {
    paddingHorizontal: SPACING.s2,
    paddingVertical: SPACING.s1,
    borderRadius: RADIUS.md,
    borderWidth: BORDER_WIDTH.thin,
  },
  actionLabel: {
    fontSize: TYPOGRAPHY.caption.fontSize,
    fontWeight: '700',
  },
  piecesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.s2,
    paddingVertical: SPACING.s1,
  },
  pieceCard: {
    width: MINI_PIECE_VIEW_SIZE + 8,
    height: MINI_PIECE_VIEW_SIZE + 8,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webDragArea: {
    userSelect: 'none',
    cursor: 'pointer',
  },
});
