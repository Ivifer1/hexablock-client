import { fireEvent, render } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import { InMemoryThemePreference, ThemeController } from '../../src/adapters/presentation';
import type { FitPlayViewDTO } from '../../src/application/dtos';
import type {
  IFitHistoryController,
  IFitMoveActionsController,
  IFitSessionController,
} from '../../src/application/ports';
import { HexaFitPlayScreen } from '../../src/infrastructure/HexaFitPlayScreen';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';

const SAMPLE_FIT_VIEW: FitPlayViewDTO = {
  gameId: 'fit',
  accentColor: 'cyan',
  levelNumber: 3,
  totalLevels: 15,
  levelNameEs: 'La corona',
  levelNameEn: 'The Crown',
  score: 120,
  moveCount: 4,
  coveredCells: 3,
  totalCells: 12,
  cells: [
    { key: '0,0', q: 0, r: 0, pieceId: 'p1', color: 'cyan', preview: 'NONE' },
    { key: '1,0', q: 1, r: 0, pieceId: null, color: null, preview: 'NONE' },
  ],
  trayPieces: [
    {
      id: 'p2',
      color: 'emerald',
      rotationSteps: 0,
      cells: [
        { q: 0, r: 0 },
        { q: 1, r: 0 },
      ],
      isSelected: true,
    },
  ],
  selectedPieceId: 'p2',
  starThresholds: [
    { stars: 3, maxMoves: 13, maxSeconds: 55 },
    { stars: 2, maxMoves: 20, maxSeconds: 110 },
  ],
  canUndo: true,
  canRedo: true,
  isPaused: false,
  isWon: false,
  feedbackBadgeText: 'HALFWAY!',
  feedbackTier: 'combo',
  feedbackNonce: 1,
};

function createStubControllers(): {
  readonly session: IFitSessionController;
  readonly actions: IFitMoveActionsController;
  readonly history: IFitHistoryController;
} {
  return {
    session: {
      startLevel: jest.fn(),
      togglePause: jest.fn(),
      restartLevel: jest.fn(),
      nextLevel: jest.fn(),
      exitToHome: jest.fn(),
    },
    actions: {
      selectPiece: jest.fn(),
      rotatePiece: jest.fn().mockResolvedValue(true),
      previewPlacement: jest.fn(),
      clearPreview: jest.fn(),
      placePiece: jest.fn().mockResolvedValue(true),
      removePlacedPiece: jest.fn().mockResolvedValue(true),
    },
    history: {
      undo: jest.fn().mockResolvedValue(true),
      redo: jest.fn().mockResolvedValue(true),
    },
  };
}

describe('HexaFitPlayScreen', () => {
  it('should_render_figure_board_piece_tray_rotate_and_undo_redo_controls', async () => {
    // Given (Arrange)
    const { session, actions, history } = createStubControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'dark');

    // When (Act)
    const { getByTestId, getByText } = await render(
      <HexaFitPlayScreen
        view={SAMPLE_FIT_VIEW}
        sessionController={session}
        moveActions={actions}
        historyController={history}
        textCatalog={catalog}
        themeController={themeController}
        locale="es"
      />,
    );

    // Then (Assert)
    expect(getByText('Hexa Fit')).toBeTruthy();
    expect(getByText('Nivel 3 · La corona')).toBeTruthy();
    expect(getByTestId('fit-board-svg')).toBeTruthy();
    expect(getByTestId('fit-piece-tray')).toBeTruthy();
    expect(getByTestId('fit-feedback-banner')).toBeTruthy();
    expect(getByText('¡A MITAD!')).toBeTruthy();
    expect(getByTestId('fit-hud-moves').props.children).toBe(4);
    expect(getByTestId('fit-hud-star-goal').props.children).toBe('≤ 13');
    expect(getByTestId('fit-hud-time').props.children).toBe('00:00 / 00:55');
    expect(getByTestId('fit-hud-pieces').props.children).toBe(1);

    await fireEvent.press(getByTestId('fit-rotate-piece-p2'));
    expect(actions.rotatePiece).toHaveBeenCalledWith('p2', 1);

    await fireEvent.press(getByTestId('fit-undo-button'));
    expect(history.undo).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByTestId('fit-redo-button'));
    expect(history.redo).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByTestId('fit-cell-0-0'));
    expect(actions.removePlacedPiece).toHaveBeenCalledWith('p1');

    await fireEvent.press(getByTestId('fit-cell-1-0'));
    expect(actions.placePiece).toHaveBeenCalledWith('p2', 1, 0);
  });

  it('should_show_preview_shadow_immediately_on_empty_cell_press_in_without_dragging', async () => {
    // Given (Arrange)
    const { session, actions, history } = createStubControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'dark');

    const { getByTestId, queryByTestId } = await render(
      <HexaFitPlayScreen
        view={SAMPLE_FIT_VIEW}
        sessionController={session}
        moveActions={actions}
        historyController={history}
        textCatalog={catalog}
        themeController={themeController}
        locale="es"
      />,
    );

    expect(queryByTestId('board-preview-overlay')).toBeNull();

    // When (Act): finger touches down on an empty cell without dragging
    await fireEvent(getByTestId('fit-cell-1-0'), 'pressIn');

    // Then (Assert): placement shadow appears immediately
    expect(getByTestId('board-preview-overlay')).toBeTruthy();

    // When (Act): touch is released without firing press (cancelled)
    await fireEvent(getByTestId('fit-cell-1-0'), 'pressOut');
    await Promise.resolve();

    // Then (Assert): preview shadow is cleared cleanly
    expect(queryByTestId('board-preview-overlay')).toBeNull();
  });

  it('should_not_show_selected_piece_shadow_when_pressing_down_on_a_placed_piece_cell', async () => {
    // Given (Arrange)
    const { session, actions, history } = createStubControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'dark');

    const { getByTestId, queryByTestId } = await render(
      <HexaFitPlayScreen
        view={SAMPLE_FIT_VIEW}
        sessionController={session}
        moveActions={actions}
        historyController={history}
        textCatalog={catalog}
        themeController={themeController}
        locale="es"
      />,
    );

    // When (Act): finger touches down on a cell occupied by an already-placed piece
    await fireEvent(getByTestId('fit-cell-0-0'), 'pressIn');

    // Then (Assert): no tray-piece shadow is shown over the placed piece
    expect(queryByTestId('board-preview-overlay')).toBeNull();
  });
});
