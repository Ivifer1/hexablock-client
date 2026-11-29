import { createElement } from 'react';
import { BackHandler, View as mockRNView } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import type {
  IVictoryNavigationPort,
  LocaleCode,
} from '../../src/application/ports';
import type { VictoryViewDTO } from '../../src/application/value-objects';
import { CompositionRoot } from '../../src/infrastructure/CompositionRoot';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from '../../src/infrastructure/homeModeRegistrations';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';
import { DEFAULT_OUTCOME_FIXTURES } from '../../src/infrastructure/outcomeFixtures';
import { VictoryScreen } from '../../src/infrastructure/VictoryScreen';

const mockCreateElement = createElement;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({ children, testID }: { readonly children?: unknown; readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID: testID ?? 'svg' }, children as never),
  Circle: () => mockCreateElement(mockRNView, { testID: 'svg-circle' }),
  Path: () => mockCreateElement(mockRNView, { testID: 'svg-path' }),
  Polygon: () => mockCreateElement(mockRNView, { testID: 'svg-polygon' }),
  Rect: () => mockCreateElement(mockRNView, { testID: 'svg-rect' }),
  SvgXml: ({ xml, testID }: { readonly xml: string; readonly testID?: string }) =>
    mockCreateElement(mockRNView, {
      testID: testID ?? 'svg-xml',
      accessibilityLabel: xml,
    }),
}));

describe('VictoryScreen UI (06 · Victoria)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderVictory(options: {
    readonly gameId?: string;
    readonly customView?: VictoryViewDTO;
    readonly locale?: LocaleCode;
  }) {
    const events: string[] = [];
    const victoryNavigator: IVictoryNavigationPort = {
      nextLevel: (id) => events.push(`nextLevel:${id}`),
      replayLevel: (id) => events.push(`replayLevel:${id}`),
      newGame: (id) => events.push(`newGame:${id}`),
      keepPlaying: (id) => events.push(`keepPlaying:${id}`),
      goToLevels: (id) => events.push(`goToLevels:${id}`),
      goHome: () => events.push('goHome'),
    };
    const locale = options.locale ?? 'es';
    const root = new CompositionRoot(
      DEFAULT_HOME_MODE_REGISTRATIONS,
      undefined,
      new StaticTextCatalog(APP_TEXT_CATALOG, locale),
      {
        victoryNavigator,
        outcomeFixtures: DEFAULT_OUTCOME_FIXTURES,
      },
    );

    if (options.customView) {
      root.victoryPresenter.present(options.customView);
    } else if (options.gameId) {
      root.previewVictorySample(options.gameId);
    }

    const screen = await render(
      <VictoryScreen
        view={root.victoryOutput.current!}
        controller={root.victoryController}
        textCatalog={root.textCatalog}
        themeController={root.themeController}
        locale={locale}
      />,
    );

    return { screen, events };
  }

  it('should_render_stars_score_delta_metrics_and_level_actions_when_fit_victory_is_shown', async () => {
    // Given & When
    const { screen, events } = await renderVictory({ gameId: 'fit' });

    // Then
    expect(screen.getByText('¡Nivel completado!')).toBeTruthy();
    expect(screen.getByText('Hexa Fit · Nivel 4')).toBeTruthy();
    expect(screen.getByText('1 450')).toBeTruthy();
    expect(screen.getByText('+250 pts nuevo récord personal')).toBeTruthy();
    expect(screen.getByTestId('victory-result-level-stars')).toBeTruthy();
    expect(screen.getByText('18')).toBeTruthy();
    expect(screen.getByText('Meta: ≤ 20')).toBeTruthy();
    expect(screen.getByText('1 min 32 s')).toBeTruthy();
    expect(screen.getByText('Ritmo óptimo')).toBeTruthy();
    expect(screen.queryByTestId('menu-screen-scroll')).toBeNull();
    expect(screen.getByTestId('menu-screen-body')).toBeTruthy();
    expect(screen.queryByTestId('victory-all-done-notice')).toBeNull();
    expect(screen.queryByTestId('victory-action-levels')).toBeNull();

    await fireEvent.press(screen.getByTestId('victory-action-next-level'));
    await fireEvent.press(screen.getByTestId('victory-action-replay-level'));
    await fireEvent.press(screen.getByTestId('victory-action-home'));
    expect(events).toEqual(['nextLevel:fit', 'replayLevel:fit', 'goHome']);
  });

  it('should_render_next_level_and_replay_without_levels_button_when_sort_victory_is_shown', async () => {
    // Given & When
    const { screen, events } = await renderVictory({ gameId: 'sort' });

    // Then
    expect(screen.getByText('¡Nivel completado!')).toBeTruthy();
    expect(screen.getByText('Metas: 5 de 5')).toBeTruthy();
    expect(screen.getByText('840')).toBeTruthy();
    expect(screen.getByTestId('victory-action-next-level')).toBeTruthy();
    expect(screen.getByTestId('victory-action-replay-level')).toBeTruthy();
    expect(screen.queryByTestId('victory-action-levels')).toBeNull();

    await fireEvent.press(screen.getByTestId('victory-action-next-level'));
    await fireEvent.press(screen.getByTestId('victory-action-replay-level'));
    expect(events).toEqual(['nextLevel:sort', 'replayLevel:sort']);
  });

  it('should_render_all_done_notice_instead_of_next_level_when_last_level_is_won', async () => {
    // Given & When
    const { screen } = await renderVictory({
      customView: {
        gameId: 'sort',
        levelNumber: 10,
        title: { key: 'victory.title_level' },
        score: 840,
        result: {
          kind: 'OBJECTIVES',
          goalsCompleted: 5,
          goalsTotal: 5,
          score: 840,
        },
        isNewBest: false,
        hasNextLevel: false,
        canKeepPlaying: false,
        availableActions: ['NEXT_LEVEL', 'REPLAY_LEVEL', 'GO_HOME'],
      },
    });

    // Then
    expect(screen.getByTestId('victory-all-done-notice')).toBeTruthy();
    expect(screen.getByText('Has completado todos los niveles disponibles')).toBeTruthy();
    expect(screen.queryByTestId('victory-action-next-level')).toBeNull();
    expect(screen.getByTestId('victory-action-replay-level')).toBeTruthy();
    expect(screen.queryByTestId('victory-action-levels')).toBeNull();
  });

  it('should_render_target_tile_new_best_secondary_stats_and_merge_actions_when_merge_victory_is_shown', async () => {
    // Given & When
    const { screen, events } = await renderVictory({ gameId: 'merge', locale: 'en' });

    // Then
    expect(screen.getByText('You did it!')).toBeTruthy();
    expect(screen.getByText('31,420')).toBeTruthy();
    expect(screen.getByText('Tile reached: 2,048')).toBeTruthy();
    expect(screen.getByTestId('victory-new-best-badge')).toBeTruthy();
    expect(screen.getByText('New best!')).toBeTruthy();
    expect(screen.getByText('142')).toBeTruthy();
    expect(screen.getByText('12m 40s')).toBeTruthy();
    expect(screen.queryByTestId('victory-action-levels')).toBeNull();

    await fireEvent.press(screen.getByTestId('victory-action-new-game'));
    await fireEvent.press(screen.getByTestId('victory-action-keep-playing'));
    expect(events).toEqual(['newGame:merge', 'keepPlaying:merge']);
  });

  it('should_render_custom_metrics_for_a_fifth_variant_without_modifying_victory_screen', async () => {
    // Given
    const fifthVariantVictory: VictoryViewDTO = {
      gameId: 'hexa-fill',
      title: { key: 'victory.title_level' },
      score: 500,
      result: {
        kind: 'CUSTOM',
        metrics: [{ key: 'moves', label: { key: 'common.moves' }, value: 12 }],
      },
      isNewBest: false,
      hasNextLevel: false,
      canKeepPlaying: false,
      availableActions: ['NEW_GAME', 'GO_HOME'],
    };

    // When
    const { screen } = await renderVictory({ customView: fifthVariantVictory });

    // Then
    expect(screen.getByTestId('victory-result-custom')).toBeTruthy();
    expect(screen.getByTestId('victory-custom-metric-moves')).toBeTruthy();
  });

  it('should_invoke_go_back_when_hardware_back_is_pressed', async () => {
    // Given
    let backCallback: (() => boolean | null | undefined) | undefined;
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      backCallback = () => handler({} as never);
      return { remove: jest.fn() };
    });
    const { events } = await renderVictory({ gameId: 'fit' });

    // When
    const handled = backCallback?.();

    // Then
    expect(handled).toBe(true);
    expect(events).toEqual(['goHome']);
  });
});
