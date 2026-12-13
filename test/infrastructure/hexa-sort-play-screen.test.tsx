import { fireEvent, render } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import { InMemoryThemePreference, ThemeController } from '../../src/adapters/presentation';
import type { SortPlayViewDTO } from '../../src/application/dtos';
import type {
  ISortMoveActionsController,
  ISortSessionController,
} from '../../src/application/ports';
import { HexaSortPlayScreen } from '../../src/infrastructure/HexaSortPlayScreen';
import { LINES_CLEAR_GOLD_FILL } from '../../src/infrastructure/game/HexTileSvg';
import { MiniStackSvg } from '../../src/infrastructure/game/SortStackTray';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';
import { DARK_THEME } from '../../src/infrastructure/theme';

interface JsonTreeNode {
  readonly type?: string;
  readonly props?: Readonly<Record<string, unknown>>;
  readonly children?: readonly (JsonTreeNode | string)[] | null;
}

function collectNodes(
  node: JsonTreeNode | string | null | undefined,
  predicate: (n: JsonTreeNode) => boolean,
  acc: JsonTreeNode[] = [],
): JsonTreeNode[] {
  if (!node || typeof node === 'string') return acc;
  if (predicate(node)) {
    acc.push(node);
  }
  if (node.children) {
    for (const child of node.children) {
      collectNodes(child, predicate, acc);
    }
  }
  return acc;
}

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
  it('should_render_level_header_goal_hud_board_stacks_tray_and_trigger_undo_when_rendered', async () => {
    // Arrange
    const { session, actions } = createStubControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'dark');
    const onBack = jest.fn();

    // Act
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
    await fireEvent.press(getByTestId('sort-undo-button'));
    await fireEvent.press(getByTestId('sort-back-button'));

    // Assert
    expect(getByTestId('sort-level-value').props.children).toBe('NIVEL 5 / 10');
    expect(getByLabelText('sort-goal-progress').props.children).toBe('2 / 6');
    expect(getByTestId('sort-stack-threshold').props.children).toBe('Pila de 10');
    expect(getByLabelText('sort-score-value').props.children).toBe('320');
    expect(getByTestId('sort-combo-banner')).toBeTruthy();
    expect(getByLabelText('sort-game-board')).toBeTruthy();
    expect(getByLabelText('sort-next-stack-tray')).toBeTruthy();
    expect(actions.undo).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('should_not_render_static_rule_hint_badge_when_turn_has_no_points', async () => {
    // Arrange
    const { session, actions } = createStubControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'dark');

    // Act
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

    // Assert
    expect(queryByTestId('game-feedback-badge')).toBeNull();
    expect(queryByTestId('sort-combo-banner')).toBeNull();
  });

  it('should_display_top_color_count_instead_of_total_height_when_rendering_tray_stack', async () => {
    // Arrange & Act
    const { toJSON } = await render(
      <MiniStackSvg
        stack={{
          tiles: ['emerald', 'emerald', 'rose', 'rose'],
          topColor: 'rose',
          height: 4,
        }}
        isDark
        theme={DARK_THEME}
      />,
    );
    const tspans = collectNodes(
      toJSON() as JsonTreeNode,
      (n) => n.type === 'RNSVGTSpan',
    );

    // Assert
    expect(tspans.map((n) => n.props?.content)).toEqual(['2']);
  });

  it('should_not_flash_remaining_tiles_gold_when_cells_are_marked_justCleared', async () => {
    // Arrange
    const { session, actions } = createStubControllers();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'dark');

    // Act
    const { toJSON } = await render(
      <HexaSortPlayScreen
        view={{
          ...SAMPLE_SORT_VIEW,
          cells: [
            {
              key: '0,0',
              q: 0,
              r: 0,
              tiles: ['emerald', 'rose'],
              previewState: 'NONE',
              justCleared: true,
            },
            { key: '1,0', q: 1, r: 0, tiles: [], previewState: 'NONE', justCleared: false },
          ],
        }}
        sessionController={session}
        moveActions={actions}
        textCatalog={catalog}
        themeController={themeController}
        locale="es"
      />,
    );

    // Assert

    const boardNode = collectNodes(
      toJSON() as JsonTreeNode,
      (n) => n.props?.accessibilityLabel === 'sort-game-board',
    )[0];
    expect(boardNode).toBeDefined();

    const goldPaths = collectNodes(
      boardNode,
      (n) => n.type === 'RNSVGPath' && n.props?.fill === LINES_CLEAR_GOLD_FILL,
    );
    expect(goldPaths).toHaveLength(0);
  });
});
