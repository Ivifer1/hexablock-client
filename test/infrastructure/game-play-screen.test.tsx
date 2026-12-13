import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import { InMemoryThemePreference, ThemeController } from '../../src/adapters/presentation';
import type { GamePlayViewDTO } from '../../src/application/dtos';
import type {
  IGamePieceActionsController,
  IGamePlayController,
} from '../../src/application/ports';
import App from '../../src/infrastructure/App';
import { GamePlayScreen } from '../../src/infrastructure/GamePlayScreen';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';

function buildSampleLinesView(
  overrides: Partial<GamePlayViewDTO> = {},
): GamePlayViewDTO {
  return {
    gameId: 'lines',
    titleKey: 'game.lines.name',
    accentColor: 'cyan',
    score: 240,
    bestScore: 500,
    streak: 0,
    moveCount: 5,
    isPaused: false,
    isGameOver: false,
    isNewBest: false,
    lastPointsEarned: null,
    lastLinesCleared: 0,
    selectedTrayIndex: 0,
    cells: [
      { key: '0,0', q: 0, r: 0, color: 'cyan', previewState: 'NONE', justCleared: false },
      { key: '1,0', q: 1, r: 0, color: null, previewState: 'NONE', justCleared: false },
      { key: '-1,0', q: -1, r: 0, color: null, previewState: 'NONE', justCleared: false },
    ],
    tray: [
      {
        trayIndex: 0,
        id: 'lines-p1',
        color: 'cyan',
        cells: [
          { q: 0, r: 0 },
          { q: 1, r: 0 },
        ],
        isSelected: true,
      },
      {
        trayIndex: 1,
        id: 'lines-p2',
        color: 'cyan',
        cells: [{ q: 0, r: 0 }],
        isSelected: false,
      },
      {
        trayIndex: 2,
        id: 'lines-p3',
        color: 'cyan',
        cells: [
          { q: 0, r: 0 },
          { q: 0, r: 1 },
        ],
        isSelected: false,
      },
    ],
    ...overrides,
  };
}

function createStubLinesControllers(): {
  readonly controller: IGamePlayController;
  readonly pieceActions: IGamePieceActionsController;
} {
  return {
    controller: {
      start: jest.fn().mockResolvedValue(undefined),
      selectTrayPiece: jest.fn(),
      placeAtCell: jest.fn().mockResolvedValue(undefined),
      togglePause: jest.fn(),
      restart: jest.fn().mockResolvedValue(undefined),
      exitToHome: jest.fn(),
    },
    pieceActions: {
      rotateTrayPiece: jest.fn(),
      previewPlacement: jest.fn(),
      clearPreview: jest.fn(),
      placePieceAt: jest.fn().mockResolvedValue(undefined),
    },
  };
}

describe('GamePlayScreen (Hexa Lines UI)', () => {
  it('should_render_board_three_piece_tray_score_and_best_hud_when_lines_session_is_active', async () => {
    // Arrange
    const { controller, pieceActions } = createStubLinesControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'light');
    const view = buildSampleLinesView();

    // Act
    const screen = await render(
      <GamePlayScreen
        view={view}
        controller={controller}
        pieceActions={pieceActions}
        textCatalog={catalog}
        themeController={themeController}
        locale="es"
      />,
    );

    // Assert
    expect(screen.getByLabelText('game-board')).toBeTruthy();
    expect(screen.getByLabelText('piece-tray')).toBeTruthy();
    expect(screen.getByTestId('tray-piece-0')).toBeTruthy();
    expect(screen.getByTestId('tray-piece-1')).toBeTruthy();
    expect(screen.getByTestId('tray-piece-2')).toBeTruthy();
    expect(screen.getByText('240')).toBeTruthy();
    expect(screen.getByText('500')).toBeTruthy();
    expect(screen.getByTestId('game-moves-value').props.children).toBe('5');
    expect(screen.getByTestId('game-time-value')).toBeTruthy();
    expect(screen.getByTestId('game-pause-button')).toBeTruthy();
    expect(screen.getByTestId('game-back-button')).toBeTruthy();
  });

  it('should_trigger_pause_back_and_rotate_callbacks_when_controls_are_pressed', async () => {
    // Arrange
    const { controller, pieceActions } = createStubLinesControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'dark');
    const onPause = jest.fn();
    const onBack = jest.fn();
    const screen = await render(
      <GamePlayScreen
        view={buildSampleLinesView()}
        controller={controller}
        pieceActions={pieceActions}
        textCatalog={catalog}
        themeController={themeController}
        locale="es"
        onPause={onPause}
        onBack={onBack}
      />,
    );

    // Act
    await fireEvent.press(screen.getByTestId('game-pause-button'));
    await fireEvent.press(screen.getByTestId('game-back-button'));
    await fireEvent.press(screen.getByTestId('rotate-piece-0'));

    // Assert
    expect(onPause).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(pieceActions.rotateTrayPiece).toHaveBeenCalledWith(0);
  });

  it('should_render_record_indicator_and_combo_banner_when_line_clear_breaks_best_score', async () => {
    // Arrange
    const { controller, pieceActions } = createStubLinesControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'light');
    const view = buildSampleLinesView({
      score: 640,
      bestScore: 640,
      isNewBest: true,
      lastLinesCleared: 2,
      lastPointsEarned: 180,
      streak: 2,
      moveCount: 6,
    });

    // Act
    const screen = await render(
      <GamePlayScreen
        view={view}
        controller={controller}
        pieceActions={pieceActions}
        textCatalog={catalog}
        themeController={themeController}
        locale="es"
      />,
    );

    // Assert
    expect(screen.getByTestId('new-best-badge')).toBeTruthy();
    expect(screen.getAllByText('640').length).toBeGreaterThanOrEqual(2);
  });
});

describe('App navigation smoke flow', () => {
  it('should_navigate_from_home_to_levels_to_play_and_open_pause_when_interacting_with_app', async () => {
    // Arrange
    jest.useFakeTimers();
    try {
      const screen = await render(<App />);

      // Act: finish boot splash -> Home
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      expect(screen.getByTestId('home-play-button')).toBeTruthy();

      // Act: Home -> Levels (Hexa Sort)
      await fireEvent.press(screen.getByTestId('mode-tile-sort'));
      await fireEvent.press(screen.getByTestId('home-play-button'));
      await waitFor(() => {
        expect(screen.getByTestId('level-selection-grid')).toBeTruthy();
      });

      // Act: Levels -> Active Sort Match -> Pause Overlay
      await fireEvent.press(screen.getByTestId('level-cell-1'));
      await waitFor(() => {
        expect(screen.getByTestId('sort-level-value')).toBeTruthy();
      });
      await fireEvent.press(screen.getByTestId('sort-back-button'));

      // Assert
      await waitFor(() => {
        expect(screen.getByTestId('pause-overlay-backdrop')).toBeTruthy();
      });
    } finally {
      jest.useRealTimers();
    }
  });
});
