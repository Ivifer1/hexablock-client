import { createElement } from 'react';
import { BackHandler, View as mockRNView } from 'react-native';
import { fireEvent, render, within } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import type {
  ILevelCatalogProvider,
  ILevelSelectionNavigationPort,
  LocaleCode,
} from '../../src/application/ports';
import type { LevelSelectionItemDTO } from '../../src/application/value-objects';
import { CompositionRoot } from '../../src/infrastructure/CompositionRoot';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from '../../src/infrastructure/homeModeRegistrations';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';
import { DEFAULT_LEVEL_SELECTION_FIXTURES } from '../../src/infrastructure/levelSelectionFixtures';
import { LevelSelectionScreen } from '../../src/infrastructure/LevelSelectionScreen';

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

describe('LevelSelectionScreen UI (05 · Selección de niveles)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderLevelSelection(options: {
    readonly gameId: string;
    readonly locale?: LocaleCode;
    readonly levelCatalogProvider?: ILevelCatalogProvider;
    readonly fixtures?: Readonly<Record<string, readonly LevelSelectionItemDTO[]>>;
  }) {
    const opened: { gameId: string; levelNumber: number }[] = [];
    let backCount = 0;
    const levelSelectionNavigator: ILevelSelectionNavigationPort = {
      openLevel: (gameId, levelNumber) => opened.push({ gameId, levelNumber }),
      goBack: () => {
        backCount += 1;
      },
    };
    const root = new CompositionRoot(
      DEFAULT_HOME_MODE_REGISTRATIONS,
      undefined,
      new StaticTextCatalog(APP_TEXT_CATALOG, options.locale ?? 'es'),
      {
        levelSelectionNavigator,
        levelCatalogProvider: options.levelCatalogProvider,
        levelSelectionFixtures: options.fixtures ?? DEFAULT_LEVEL_SELECTION_FIXTURES,
      },
    );
    root.initializeLevelSelection(options.gameId);

    const buildElement = (localeOverride?: LocaleCode) => (
      <LevelSelectionScreen
        view={root.levelSelectionOutput.current!}
        controller={root.levelSelectionController}
        textCatalog={root.textCatalog}
        themeController={root.themeController}
        locale={localeOverride ?? options.locale ?? 'es'}
      />
    );

    const screen = await render(buildElement());
    const rerenderCurrent = async (localeOverride?: LocaleCode) => {
      await screen.rerender(buildElement(localeOverride));
    };

    return {
      screen,
      root,
      opened,
      getBackCount: () => backCount,
      rerenderCurrent,
    };
  }

  it('should_render_15_fit_levels_with_progress_and_stars_when_fit_is_loaded', async () => {
    // Arrange & Act
    const { screen } = await renderLevelSelection({ gameId: 'fit' });

    // Assert
    expect(screen.getByText('Hexa Fit')).toBeTruthy();
    expect(screen.getByText('Niveles: 4 de 15')).toBeTruthy();
    expect(screen.getByTestId('level-cell-1')).toBeTruthy();
    expect(screen.getByTestId('level-cell-15')).toBeTruthy();
    expect(screen.getByTestId('level-cell-stars-1')).toBeTruthy();
    expect(screen.getByTestId('level-cell-available-5')).toBeTruthy();
    expect(screen.getByTestId('level-cell-lock-6')).toBeTruthy();
  });

  it('should_render_10_sort_levels_without_stars_when_sort_is_loaded', async () => {
    // Arrange & Act
    const { screen } = await renderLevelSelection({ gameId: 'sort' });

    // Assert
    expect(screen.getByText('Hexa Sort')).toBeTruthy();
    expect(screen.getByText('Niveles: 2 de 10')).toBeTruthy();
    expect(screen.getByTestId('level-cell-1')).toBeTruthy();
    expect(screen.getByTestId('level-cell-10')).toBeTruthy();
    expect(screen.getByTestId('level-grid-filler-3-0')).toBeTruthy();
    expect(screen.getByTestId('level-grid-filler-3-1')).toBeTruthy();
    expect(screen.queryByTestId('level-cell-stars-1')).toBeNull();
    expect(within(screen.getByTestId('level-cell-1')).getByText('Completado')).toBeTruthy();
  });

  it('should_show_locked_hint_and_block_navigation_when_tapping_locked_level', async () => {
    // Arrange
    const { screen, opened, rerenderCurrent } = await renderLevelSelection({ gameId: 'fit' });

    // Act
    await fireEvent.press(screen.getByTestId('level-cell-6'));
    await rerenderCurrent();

    // Assert
    expect(opened).toEqual([]);
    expect(screen.getByTestId('level-selection-locked-hint')).toBeTruthy();
    expect(screen.getByText('Completa el nivel 5 para desbloquearlo')).toBeTruthy();
  });

  it('should_open_level_when_tapping_available_or_completed_level', async () => {
    // Arrange
    const { screen, opened } = await renderLevelSelection({ gameId: 'fit' });

    // Act
    await fireEvent.press(screen.getByTestId('level-cell-5'));
    await fireEvent.press(screen.getByTestId('level-cell-2'));

    // Assert
    expect(opened).toEqual([
      { gameId: 'fit', levelNumber: 5 },
      { gameId: 'fit', levelNumber: 2 },
    ]);
  });

  it('should_render_additional_cells_dynamically_when_more_levels_are_provided', async () => {
    // Arrange
    const expandedLevels: LevelSelectionItemDTO[] = Array.from({ length: 20 }, (_, i) => ({
      levelNumber: i + 1,
      status: i === 0 ? 'AVAILABLE' : 'LOCKED',
      stars: 0,
      bestScore: null,
    }));

    // Act
    const { screen } = await renderLevelSelection({
      gameId: 'fit',
      fixtures: { fit: expandedLevels },
    });

    // Assert
    expect(screen.getByText('Niveles: 0 de 20')).toBeTruthy();
    expect(screen.getByTestId('level-cell-20')).toBeTruthy();
  });

  it('should_render_error_state_and_retry_when_catalog_fails', async () => {
    // Arrange
    let attempts = 0;
    const provider: ILevelCatalogProvider = {
      loadLevels: () => {
        attempts += 1;
        if (attempts === 1) return { ok: false };
        return {
          ok: true,
          levels: [{ levelNumber: 1, status: 'AVAILABLE', stars: 0, bestScore: null }],
          isOffline: true,
        };
      },
    };
    const { screen, rerenderCurrent } = await renderLevelSelection({
      gameId: 'fit',
      levelCatalogProvider: provider,
    });

    // Assert error state
    expect(screen.getByTestId('level-selection-state-error')).toBeTruthy();
    expect(screen.getByText('No se pudieron cargar los niveles')).toBeTruthy();

    // Act retry
    await fireEvent.press(screen.getByTestId('level-selection-retry-button'));
    await rerenderCurrent();

    // Assert recovered normal + offline banner
    expect(screen.getByTestId('level-selection-grid')).toBeTruthy();
    expect(screen.getByTestId('level-selection-offline-banner')).toBeTruthy();
    expect(screen.getByText('Mostrando los niveles incluidos en la app')).toBeTruthy();
  });

  it('should_render_empty_state_and_english_copy_when_empty_and_en_locale', async () => {
    // Arrange & Act
    const { screen } = await renderLevelSelection({
      gameId: 'sort',
      locale: 'en',
      levelCatalogProvider: {
        loadLevels: () => ({ ok: true, levels: [], isOffline: false }),
      },
    });

    // Assert
    expect(screen.getByTestId('level-selection-state-empty')).toBeTruthy();
    expect(screen.getByText('No levels available')).toBeTruthy();
  });

  it('should_go_back_when_pressing_header_back_or_hardware_back', async () => {
    // Arrange
    let hardwareBackCallback: (() => boolean) | undefined;
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      hardwareBackCallback = handler as () => boolean;
      return { remove: jest.fn() };
    });
    const { screen, getBackCount } = await renderLevelSelection({ gameId: 'fit' });

    // Act
    await fireEvent.press(screen.getByTestId('level-selection-back-button'));
    hardwareBackCallback?.();

    // Assert
    expect(getBackCount()).toBe(2);
  });
});
