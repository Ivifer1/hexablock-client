import { createElement } from 'react';
import { BackHandler, View as mockRNView } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import type {
  IDefeatNavigationPort,
  LocaleCode,
} from '../../src/application/ports';
import { CompositionRoot } from '../../src/infrastructure/CompositionRoot';
import { DefeatScreen } from '../../src/infrastructure/DefeatScreen';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from '../../src/infrastructure/homeModeRegistrations';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';
import { DEFAULT_OUTCOME_FIXTURES } from '../../src/infrastructure/outcomeFixtures';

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

describe('DefeatScreen UI (07 · Derrota)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderDefeat(gameId: string, locale: LocaleCode = 'es') {
    const events: string[] = [];
    const defeatNavigator: IDefeatNavigationPort = {
      retry: (id) => events.push(`retry:${id}`),
      goToLevels: (id) => events.push(`goToLevels:${id}`),
      goHome: () => events.push('goHome'),
    };
    const root = new CompositionRoot(
      DEFAULT_HOME_MODE_REGISTRATIONS,
      undefined,
      new StaticTextCatalog(APP_TEXT_CATALOG, locale),
      {
        defeatNavigator,
        outcomeFixtures: DEFAULT_OUTCOME_FIXTURES,
      },
    );
    root.previewDefeatSample(gameId);

    const screen = await render(
      <DefeatScreen
        view={root.defeatOutput.current!}
        controller={root.defeatController}
        textCatalog={root.textCatalog}
        themeController={root.themeController}
        locale={locale}
      />,
    );

    return { screen, events };
  }

  it('should_render_lines_game_over_with_score_best_stats_tip_and_no_levels_button', async () => {
    // Given & When
    const { screen, events } = await renderDefeat('lines');

    // Then
    expect(screen.getByText('Hexa Lines')).toBeTruthy();
    expect(screen.getByText('Partida terminada')).toBeTruthy();
    expect(screen.getByText('Ninguna pieza cabe en el tablero')).toBeTruthy();
    expect(screen.getByText('980')).toBeTruthy();
    expect(screen.getByText('Récord: 1.240')).toBeTruthy();
    expect(screen.getByText('6')).toBeTruthy();
    expect(screen.getByText('4m 12s')).toBeTruthy();
    expect(screen.getByText('Volver a jugar')).toBeTruthy();
    expect(screen.queryByTestId('defeat-tip-box')).toBeNull();
    expect(screen.queryByTestId('menu-screen-scroll')).toBeNull();
    expect(screen.getByTestId('menu-screen-body')).toBeTruthy();
    expect(screen.queryByTestId('defeat-new-best-badge')).toBeNull();
    expect(screen.queryByTestId('defeat-goals-row')).toBeNull();
    expect(screen.queryByTestId('defeat-action-levels')).toBeNull();

    await fireEvent.press(screen.getByTestId('defeat-action-retry'));
    await fireEvent.press(screen.getByTestId('defeat-action-home'));
    expect(events).toEqual(['retry:lines', 'goHome']);
  });

  it('should_render_sort_defeat_with_goals_bar_personal_best_tip_grid_summary_and_levels_button', async () => {
    // Given & When
    const { screen, events } = await renderDefeat('sort');

    // Then
    expect(screen.getByText('Hexa Sort · Nivel 3')).toBeTruthy();
    expect(screen.getByText('Tablero lleno')).toBeTruthy();
    expect(screen.getByText('No quedan movimientos posibles')).toBeTruthy();
    expect(screen.getByText('3 de 5')).toBeTruthy();
    expect(screen.getByText('60%')).toBeTruthy();
    expect(screen.getByText('Faltaron 2 pilas por ordenar')).toBeTruthy();
    expect(screen.getByText('410')).toBeTruthy();
    expect(screen.getByText('Récord personal: 520')).toBeTruthy();
    expect(screen.getByText('Reintentar')).toBeTruthy();
    expect(screen.queryByTestId('defeat-tip-box')).toBeNull();
    expect(screen.getByTestId('defeat-grid-summary')).toBeTruthy();
    expect(screen.getByTestId('defeat-grid-dot-5')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('defeat-action-levels'));
    expect(events).toEqual(['goToLevels:sort']);
  });

  it('should_render_merge_defeat_with_new_best_badge_and_localized_score', async () => {
    // Given & When
    const { screen } = await renderDefeat('merge', 'en');

    // Then
    expect(screen.getByText('No moves left')).toBeTruthy();
    expect(screen.getByText('No direction changes the board')).toBeTruthy();
    expect(screen.getByText('12,600')).toBeTruthy();
    expect(screen.queryByTestId('defeat-best-row')).toBeNull();
    expect(screen.getByTestId('defeat-new-best-badge')).toBeTruthy();
    expect(screen.getByText('New best!')).toBeTruthy();
    expect(screen.getByText('Play again')).toBeTruthy();
  });

  it('should_navigate_back_on_hardware_back_press', async () => {
    // Given
    let backCallback: (() => boolean | null | undefined) | undefined;
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      backCallback = () => handler({} as never);
      return { remove: jest.fn() };
    });
    const { events } = await renderDefeat('lines');

    // When
    const handled = backCallback?.();

    // Then
    expect(handled).toBe(true);
    expect(events).toEqual(['goHome']);
  });
});
