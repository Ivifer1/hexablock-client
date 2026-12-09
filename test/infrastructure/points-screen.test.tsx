import { createElement } from 'react';
import { View as mockRNView } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import { InMemoryThemePreference, ThemeController } from '../../src/adapters/presentation';
import type { LeaderboardViewDTO } from '../../src/application/dtos';
import type { ILeaderboardController } from '../../src/application/ports';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';
import { PointsScreen, type PointsEntryView } from '../../src/infrastructure/PointsScreen';

const mockCreateElement = createElement;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({ children, testID }: { readonly children?: unknown; readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID: testID ?? 'svg' }, children as never),
  Circle: () => mockCreateElement(mockRNView, { testID: 'svg-circle' }),
  Defs: ({ children }: { readonly children?: unknown }) =>
    mockCreateElement(mockRNView, { testID: 'svg-defs' }, children as never),
  LinearGradient: ({ children }: { readonly children?: unknown }) =>
    mockCreateElement(mockRNView, { testID: 'svg-linear-gradient' }, children as never),
  Path: () => mockCreateElement(mockRNView, { testID: 'svg-path' }),
  Polygon: () => mockCreateElement(mockRNView, { testID: 'svg-polygon' }),
  Rect: () => mockCreateElement(mockRNView, { testID: 'svg-rect' }),
  Stop: () => mockCreateElement(mockRNView, { testID: 'svg-stop' }),
  SvgXml: ({ xml, testID }: { readonly xml: string; readonly testID?: string }) =>
    mockCreateElement(mockRNView, {
      testID: testID ?? 'svg-xml',
      accessibilityLabel: xml,
    }),
}));

function buildEntries(): readonly PointsEntryView[] {
  return [
    {
      gameId: 'lines',
      nameKey: 'game.lines.name',
      iconKey: 'lines',
      accentColor: 'cyan',
      bestScore: 1850,
      completedLevels: 0,
      totalLevels: null,
      history: [
        {
          gameId: 'lines',
          score: 1850,
          moves: 42,
          linesCleared: 11,
          maxStreak: 3,
          finishedAtIso: '2026-12-08T15:30:00.000Z',
        },
      ],
    },
  ];
}

function buildLeaderboardView(overrides: Partial<LeaderboardViewDTO> = {}): LeaderboardViewDTO {
  return {
    status: 'READY',
    modes: [
      {
        gameId: 'lines',
        nameKey: 'game.lines.name',
        shortNameKey: 'game.lines.short_name',
        iconKey: 'lines',
        accentColor: 'cyan',
        rankingKind: 'GAME',
      },
      {
        gameId: 'sort',
        nameKey: 'game.sort.name',
        shortNameKey: 'game.sort.short_name',
        iconKey: 'sort',
        accentColor: 'cyan',
        rankingKind: 'LEVEL',
      },
    ],
    selectedGameId: 'lines',
    levels: [],
    selectedLevelNumber: null,
    entries: [
      {
        rank: 1,
        username: 'maria',
        score: 3200,
        achievedAtIso: '2026-12-07T18:00:00.000Z',
      },
      {
        rank: 2,
        username: 'leo',
        score: 1850,
        achievedAtIso: '2026-12-08T15:30:00.000Z',
      },
    ],
    currentUsername: 'leo',
    errorKey: null,
    ...overrides,
  };
}

function createController(): jest.Mocked<ILeaderboardController> {
  return {
    load: jest.fn().mockResolvedValue(undefined),
    selectGame: jest.fn().mockResolvedValue(undefined),
    selectLevel: jest.fn().mockResolvedValue(undefined),
    refresh: jest.fn().mockResolvedValue(undefined),
  };
}

describe('PointsScreen tabs and Leaderboard module', () => {
  const textCatalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
  const themeController = new ThemeController(new InMemoryThemePreference(), 'light');

  it('should_render_global_leaderboard_tab_and_switch_to_my_score_tab', async () => {
    const controller = createController();
    const screen = await render(
      <PointsScreen
        displayName="leo"
        isAuthenticated
        entries={buildEntries()}
        leaderboardView={buildLeaderboardView()}
        leaderboardController={controller}
        textCatalog={textCatalog}
        themeController={themeController}
        locale="es"
        onBackHome={jest.fn()}
        onOpenSettings={jest.fn()}
        onOpenAuth={jest.fn()}
      />,
    );

    expect(screen.getByTestId('points-tab-global')).toBeTruthy();
    expect(screen.getByTestId('points-tab-mine')).toBeTruthy();
    expect(screen.getByTestId('points-leaderboard-view')).toBeTruthy();
    expect(screen.getByText('maria')).toBeTruthy();
    expect(screen.getByTestId('leaderboard-self-badge')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('points-tab-mine'));

    expect(screen.queryByTestId('points-leaderboard-view')).toBeNull();
    expect(screen.getByTestId('points-profile-card')).toBeTruthy();
    expect(screen.getByText('1850')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('points-tab-global'));

    expect(controller.load).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('points-leaderboard-view')).toBeTruthy();
  });

  it('should_delegate_mode_and_level_selection_to_leaderboard_controller', async () => {
    const controller = createController();
    const screen = await render(
      <PointsScreen
        displayName="leo"
        isAuthenticated
        entries={buildEntries()}
        leaderboardView={buildLeaderboardView({
          selectedGameId: 'sort',
          levels: [{ levelNumber: 1 }, { levelNumber: 2 }],
          selectedLevelNumber: 1,
        })}
        leaderboardController={controller}
        textCatalog={textCatalog}
        themeController={themeController}
        locale="es"
        onBackHome={jest.fn()}
        onOpenSettings={jest.fn()}
        onOpenAuth={jest.fn()}
      />,
    );

    await fireEvent.press(screen.getByTestId('leaderboard-mode-chip-lines'));
    expect(controller.selectGame).toHaveBeenCalledWith('lines');

    await fireEvent.press(screen.getByTestId('leaderboard-level-chip-2'));
    expect(controller.selectLevel).toHaveBeenCalledWith(2);
  });

  it('should_show_sign_in_cta_when_unauthenticated_and_retry_on_error', async () => {
    const controller = createController();
    const onOpenAuth = jest.fn();

    const unauth = await render(
      <PointsScreen
        displayName={null}
        isAuthenticated={false}
        entries={buildEntries()}
        leaderboardView={buildLeaderboardView({ status: 'UNAUTHENTICATED', entries: [] })}
        leaderboardController={controller}
        textCatalog={textCatalog}
        themeController={themeController}
        locale="es"
        onBackHome={jest.fn()}
        onOpenSettings={jest.fn()}
        onOpenAuth={onOpenAuth}
      />,
    );

    await fireEvent.press(unauth.getByTestId('leaderboard-sign-in-button'));
    expect(onOpenAuth).toHaveBeenCalledTimes(1);
    await unauth.unmount();

    const errored = await render(
      <PointsScreen
        displayName="leo"
        isAuthenticated
        entries={buildEntries()}
        leaderboardView={buildLeaderboardView({ status: 'ERROR', entries: [] })}
        leaderboardController={controller}
        textCatalog={textCatalog}
        themeController={themeController}
        locale="es"
        onBackHome={jest.fn()}
        onOpenSettings={jest.fn()}
        onOpenAuth={onOpenAuth}
      />,
    );

    await fireEvent.press(errored.getByTestId('leaderboard-retry-button'));
    expect(controller.refresh).toHaveBeenCalledTimes(1);
  });
});
