import {
  PanResponder,
  type GestureResponderEvent,
  type PanResponderCallbacks,
  type PanResponderGestureState,
  type PanResponderInstance,
} from 'react-native';
import { renderHook } from '@testing-library/react-native';
import type { FitPieceViewDTO } from '../../../src/application/dtos';
import { useBoardTouchPreview } from '../../../src/infrastructure/game/dragInteraction';
import { createStableFitDragController } from '../../../src/infrastructure/game/FitPieceTray';
import {
  projectBoardPreviewCells,
  resolveBoardAxialFromPage,
  type BoardGridLayout,
} from '../../../src/infrastructure/game/useHexDragAndDrop';

const SAMPLE_PIECE: FitPieceViewDTO = {
  id: 'p1',
  color: 'cyan',
  rotationSteps: 0,
  cells: [
    { q: 0, r: 0 },
    { q: 1, r: 0 },
  ],
  isSelected: true,
};

function createResponderEvent(pageX: number, pageY: number): GestureResponderEvent {
  return {
    nativeEvent: { pageX, pageY },
  } as unknown as GestureResponderEvent;
}

function createGestureState(
  dx: number,
  dy: number,
  moveX: number,
  moveY: number,
): PanResponderGestureState {
  return {
    dx,
    dy,
    moveX,
    moveY,
  } as unknown as PanResponderGestureState;
}

function capturePanResponderCallbacks(factory: () => void): PanResponderCallbacks {
  let captured: PanResponderCallbacks | null = null;
  const spy = jest.spyOn(PanResponder, 'create').mockImplementation((config) => {
    captured = config;
    return {
      panHandlers: {},
      getInteractionHandle: () => undefined,
    } as unknown as PanResponderInstance;
  });
  try {
    factory();
  } finally {
    spy.mockRestore();
  }
  if (!captured) {
    throw new Error('PanResponder.create was not called');
  }
  return captured;
}

describe('FitPieceTray drag vs scroll gesture', () => {
  it('should_activate_drag_and_refuse_scroll_termination_when_pulling_upward', () => {
    // Arrange
    const onDragStart = jest.fn();
    const onDragMove = jest.fn();
    const onDragEnd = jest.fn();

    const handlers = capturePanResponderCallbacks(() => {
      createStableFitDragController({
        piece: SAMPLE_PIECE,
        canScrollTray: true,
        onSelect: jest.fn(),
        onRotate: jest.fn(),
        onDragStart,
        onDragMove,
        onDragEnd,
      });
    });

    // Act
    handlers.onPanResponderGrant?.(
      createResponderEvent(120, 500),
      createGestureState(0, 0, 120, 500),
    );
    handlers.onPanResponderMove?.(
      createResponderEvent(120, 494),
      createGestureState(0, -6, 120, 494),
    );

    // Assert

    expect(onDragStart).toHaveBeenCalledWith(SAMPLE_PIECE, 120, 494);
    expect(onDragMove).toHaveBeenCalledWith(SAMPLE_PIECE, 120, 494);
    expect(
      handlers.onPanResponderTerminationRequest?.(
        createResponderEvent(120, 494),
        createGestureState(10, -6, 130, 494),
      ),
    ).toBe(false);
  });

  it('should_allow_horizontal_tray_scroll_termination_when_tray_is_scrollable_and_swiping_sideways', () => {
    // Arrange
    const handlers = capturePanResponderCallbacks(() => {
      createStableFitDragController({
        piece: SAMPLE_PIECE,
        canScrollTray: true,
        onSelect: jest.fn(),
        onRotate: jest.fn(),
        onDragStart: jest.fn(),
        onDragMove: jest.fn(),
        onDragEnd: jest.fn(),
      });
    });

    // Act
    handlers.onPanResponderGrant?.(
      createResponderEvent(120, 500),
      createGestureState(0, 0, 120, 500),
    );

    // Assert

    expect(
      handlers.onPanResponderTerminationRequest?.(
        createResponderEvent(126, 500),
        createGestureState(6, 0, 126, 500),
      ),
    ).toBe(true);
  });

  it('should_never_yield_to_scroll_view_when_all_pieces_fit_without_scrolling', () => {
    // Arrange
    const handlers = capturePanResponderCallbacks(() => {
      createStableFitDragController({
        piece: SAMPLE_PIECE,
        canScrollTray: false,
        onSelect: jest.fn(),
        onRotate: jest.fn(),
        onDragStart: jest.fn(),
        onDragMove: jest.fn(),
        onDragEnd: jest.fn(),
      });
    });

    // Act
    const shouldYield = handlers.onPanResponderTerminationRequest?.(
      createResponderEvent(126, 500),
      createGestureState(6, 0, 126, 500),
    );

    // Assert
    expect(shouldYield).toBe(false);
  });
});

async function capturePanResponderCallbacksAsync(
  factory: () => Promise<unknown>,
): Promise<PanResponderCallbacks> {
  let captured: PanResponderCallbacks | null = null;
  const spy = jest.spyOn(PanResponder, 'create').mockImplementation((config) => {
    captured = config;
    return {
      panHandlers: {},
      getInteractionHandle: () => undefined,
    } as unknown as PanResponderInstance;
  });
  try {
    await factory();
  } finally {
    spy.mockRestore();
  }
  if (!captured) {
    throw new Error('PanResponder.create was not called');
  }
  return captured;
}

describe('useBoardTouchPreview deduplication', () => {
  it('should_emit_on_preview_only_when_hovered_hex_cell_changes', async () => {
    // Arrange
    const onPreview = jest.fn();
    const onClearPreview = jest.fn();
    const onCommit = jest.fn();
    const resolveCoord = jest.fn((x: number) =>
      x < 200 ? { q: 0, r: 0 } : { q: 1, r: 0 },
    );

    const handlers = await capturePanResponderCallbacksAsync(() =>
      renderHook(() =>
        useBoardTouchPreview({
          enabled: true,
          onMeasureBoard: jest.fn(),
          resolveCoord,
          onPreview,
          onClearPreview,
          onCommit,
        }),
      ),
    );

    // Act
    handlers.onPanResponderGrant?.(
      createResponderEvent(150, 300),
      createGestureState(0, 0, 150, 300),
    );
    handlers.onPanResponderMove?.(
      createResponderEvent(160, 300),
      createGestureState(10, 0, 160, 300),
    );
    handlers.onPanResponderMove?.(
      createResponderEvent(170, 300),
      createGestureState(20, 0, 170, 300),
    );
    handlers.onPanResponderMove?.(
      createResponderEvent(220, 300),
      createGestureState(70, 0, 220, 300),
    );

    // Assert

    expect(resolveCoord).toHaveBeenNthCalledWith(1, 150, 300);
    expect(onPreview).toHaveBeenCalledTimes(2);
    expect(onPreview).toHaveBeenNthCalledWith(1, 0, 0);
    expect(onPreview).toHaveBeenNthCalledWith(2, 1, 0);
    expect(
      handlers.onPanResponderTerminationRequest?.(
        createResponderEvent(220, 300),
        createGestureState(70, 0, 220, 300),
      ),
    ).toBe(false);
  });
});

describe('shared hex drag projection (useHexDragAndDrop)', () => {
  const layout: BoardGridLayout = {
    viewWidth: 360,
    viewHeight: 360,
    hexSize: 22,
    offsetX: 180,
    offsetY: 180,
    edgeMarginPx: 16,
  };

  it('should_include_overhanging_cells_as_invalid_when_piece_partially_touches_board', () => {
    // Arrange
    const boardKeys = new Set(['0,0', '1,0']);

    // Act
    const cells = projectBoardPreviewCells({
      anchorQ: 1,
      anchorR: 0,
      pieceCells: [
        { q: 0, r: 0 },
        { q: 1, r: 0 },
      ],
      layout,
      isCellOnBoard: (q, r) => boardKeys.has(`${q},${r}`),
      isCellAvailable: (q, r) => boardKeys.has(`${q},${r}`),
    });

    // Assert
    expect(cells).toHaveLength(2);
    expect(cells.every((c) => c.isValid === false)).toBe(true);
  });

  it('should_return_empty_preview_when_no_piece_cell_touches_board', () => {
    // Arrange
    const boardKeys = new Set(['0,0']);

    // Act
    const cells = projectBoardPreviewCells({
      anchorQ: 5,
      anchorR: 5,
      pieceCells: [{ q: 0, r: 0 }],
      layout,
      isCellOnBoard: (q, r) => boardKeys.has(`${q},${r}`),
      isCellAvailable: (q, r) => boardKeys.has(`${q},${r}`),
    });

    // Assert
    expect(cells).toEqual([]);
  });

  it('should_resolve_board_center_to_origin_axial_when_projecting_page_coordinates', () => {
    // Arrange
    const rect = { x: 20, y: 120, width: 360, height: 360 };

    // Act
    const axial = resolveBoardAxialFromPage(200, 300, rect, layout);

    // Assert
    expect(axial).toEqual({ q: 0, r: 0 });
  });
});
