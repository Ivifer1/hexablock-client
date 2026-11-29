import type { ICellVisualMapper } from '../../../src/adapters/board';
import type { CellHighlightState } from '../../../src/application/value-objects/board-view.dto';
import {
  BoardPresenterTestAPI,
  BoardRendererMother,
} from '../../_support/board/board-renderer-test-api';

describe('BoardPresenter & BoardOutputStore (Bridge Abstraction — UC-001 / UC-002)', () => {
  it('should_publish_mapped_visuals_cell_states_and_highlights_when_presenting_hex_board', () => {
    // Given (Arrange)
    const board = BoardRendererMother.hexBoardRadius(2, [
      [0, 0, 'cyan'],
      [1, 0, 'blocked-wall'],
    ]);
    const highlights = new Map<string, CellHighlightState>([
      ['0,0', 'selected'],
      ['-1,0', 'preview-valid'],
    ]);
    const customMapper: ICellVisualMapper<string, { readonly label: string }> = {
      mapCell: (content) => {
        if (content === 'blocked-wall') {
          return { cellState: 'blocked', visual: undefined, interactive: false };
        }
        return {
          cellState: content ? 'occupied' : 'empty',
          visual: content ? { label: content } : undefined,
        };
      },
    };
    const api = new BoardPresenterTestAPI<{ readonly label: string }>();

    // When (Act)
    api.whenPresentingHexBoard(board, { mapper: customMapper, highlights });

    // Then (Assert)
    expect(api.publishedCount).toBe(1);
    expect(api.currentView?.geometryId).toBe('hex-pointy');
    expect(api.currentView?.cellCount).toBe(19);
    expect(api.currentView?.occupiedCount).toBe(2);

    const centerCell = api.currentView?.cells.find((c) => c.coordKey === '0,0');
    const blockedCell = api.currentView?.cells.find((c) => c.coordKey === '1,0');
    const previewCell = api.currentView?.cells.find((c) => c.coordKey === '-1,0');

    expect(centerCell?.occupied).toBe(true);
    expect(centerCell?.cellState).toBe('occupied');
    expect(centerCell?.highlight).toBe('selected');
    expect(centerCell?.visual).toEqual({ label: 'cyan' });
    expect(centerCell?.vertices).toHaveLength(6);

    expect(blockedCell?.cellState).toBe('blocked');
    expect(blockedCell?.interactive).toBe(false);

    expect(previewCell?.occupied).toBe(false);
    expect(previewCell?.cellState).toBe('empty');
    expect(previewCell?.highlight).toBe('preview-valid');
  });

  it('should_project_triangular_board_without_hex_assumptions_when_using_custom_grid_layout', () => {
    // Given (Arrange)
    const triangleBoard = BoardRendererMother.triangleBoard();
    const api = new BoardPresenterTestAPI<string>();

    // When (Act)
    api.whenPresentingTriangleBoard(triangleBoard);

    // Then (Assert)
    expect(api.currentView?.geometryId).toBe('triangle-fake');
    expect(api.currentView?.cellCount).toBe(triangleBoard.cellCount);
    expect(api.currentView?.occupiedCount).toBe(1);
    for (const cell of api.currentView?.cells ?? []) {
      expect(cell.vertices).toHaveLength(3);
    }
  });

  it('should_resolve_board_point_through_injected_layout_when_querying_triangular_board', () => {
    // Given (Arrange)
    const triangleBoard = BoardRendererMother.triangleBoard();
    const api = new BoardPresenterTestAPI<string>();

    // When (Act)
    api.whenResolvingPointOnTriangleBoard(triangleBoard, { x: 2, y: -2 });

    // Then (Assert)
    expect(api.resolvedCoordKey).toBe('T:0,0');
  });
});
