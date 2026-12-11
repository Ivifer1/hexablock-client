import { fireEvent, render } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import { InMemoryThemePreference, ThemeController } from '../../src/adapters/presentation';
import type { SortPlayViewDTO } from '../../src/application/dtos';
import type {
  ISortMoveActionsController,
  ISortSessionController,
} from '../../src/application/ports';
import { HexaSortPlayScreen } from '../../src/infrastructure/HexaSortPlayScreen';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';

const SAMPLE_SORT_VIEW: SortPlayViewDTO = {
  gameId: 'sort',
  titleKey: 'game.sort.name',
  accentColor: 'emerald',
  levelNumber: 5,
  totalLevels: 10,
  goalsCompleted: 2,
  goalTarget: 6,
  clearThreshold: 10,
  score: 320,
  bestScore: 500,
  moveCount: 4,
  isPaused: false,
  isWon: false,
  isLost: false,
  canUndo: true,
  isAnimating: false,
  cells: [
    { key: '0,0', q: 0, r: 0, tiles: ['emerald', 'emerald', 'rose'], previewState: 'NONE', justCleared: false },
    { key: '1,0', q: 1, r: 0, tiles: [], previewState: 'NONE', justCleared: false },
  ],
  nextStack: {
    tiles: ['emerald', 'emerald', 'rose', 'rose'],
    topColor: 'rose',
    height: 4,
  },
  activePlacement: null,
  activeTransfer: null,
  activeClear: null,
  lastPointsEarned: 25,
  lastStacksCleared: 0,
  lastCascadeDepth: 1,
};

function createStubControllers(): {
  readonly session: ISortSessionController;
  readonly actions: ISortMoveActionsController;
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
      previewCell: jest.fn(),
      clearPreview: jest.fn(),
      placeAt: jest.fn().mockResolvedValue(true),
      undo: jest.fn().mockResolvedValue(true),
    },
  };
}

describe('HexaSortPlayScreen', () => {
  it('should_render_level_header_goal_hud_board_stacks_tray_and_trigger_undo', async () => {
    const { session, actions } = createStubControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'dark');

    const onBack = jest.fn();
    const { getByLabelText, getByTestId } = await render(
      <HexaSortPlayScreen
        view={SAMPLE_SORT_VIEW}
        sessionController={session}
        moveActions={actions}
        textCatalog={catalog}
        themeController={themeController}
        locale="es"
        onBack={onBack}
      />,
    );

    expect(getByTestId('sort-level-value').props.children).toBe('NIVEL 5 / 10');
    expect(getByLabelText('sort-goal-progress').props.children).toBe('2 / 6');
    expect(getByLabelText('sort-score-value').props.children).toBe('320');
    expect(getByTestId('sort-combo-banner')).toBeTruthy();
    expect(getByLabelText('sort-game-board')).toBeTruthy();
    expect(getByLabelText('sort-next-stack-tray')).toBeTruthy();

    await fireEvent.press(getByTestId('sort-undo-button'));
    expect(actions.undo).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByTestId('sort-back-button'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('should_not_render_static_rule_hint_badge_when_turn_has_no_points', async () => {
    const { session, actions } = createStubControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'dark');

    const { queryByTestId } = await render(
      <HexaSortPlayScreen
        view={{ ...SAMPLE_SORT_VIEW, moveCount: 0, lastPointsEarned: null, lastCascadeDepth: 0 }}
        sessionController={session}
        moveActions={actions}
        textCatalog={catalog}
        themeController={themeController}
        locale="es"
      />,
    );

    expect(queryByTestId('game-feedback-badge')).toBeNull();
    expect(queryByTestId('sort-combo-banner')).toBeNull();
  });
});
