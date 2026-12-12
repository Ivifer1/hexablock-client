import { createElement } from 'react';
import { AccessibilityInfo, View as mockRNView } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import { InMemoryHomeSessionReader } from '../../src/adapters/presentation';
import type {
  HomeDestination,
  IBackendStatusPort,
  SupportedLocale,
} from '../../src/application/ports';
import { CompositionRoot } from '../../src/infrastructure/CompositionRoot';
import { HomeScreen } from '../../src/infrastructure/HomeScreen';
import {
  DEFAULT_HOME_MODE_REGISTRATIONS,
  type GameModeRegistration,
} from '../../src/infrastructure/homeModeRegistrations';
import { HOME_TEXT_CATALOG } from '../../src/infrastructure/i18n/homeTranslations';
import { SvgHomePreview } from '../../src/infrastructure/home-previews';
import { BlockIcon } from '../../src/infrastructure/mode-icons';
import { BUTTON_SIZES, DARK_THEME, LIGHT_THEME } from '../../src/infrastructure/theme';

const mockCreateElement = createElement;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({ children, testID }: { readonly children?: unknown; readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID: testID ?? 'svg-root' }, children as never),
  Path: () => mockCreateElement(mockRNView, {}),
  SvgXml: ({ xml, testID }: { readonly xml: string; readonly testID?: string }) =>
    mockCreateElement(mockRNView, {
      testID: testID ?? 'svg-xml',
      accessibilityLabel: xml,
    }),
}));

describe('HomeScreen UI (UC-005 & UC-006)', () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({
      remove: jest.fn(),
    } as unknown as ReturnType<typeof AccessibilityInfo.addEventListener>);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderHome(options: {
    readonly registrations?: readonly GameModeRegistration[];
    readonly locale?: SupportedLocale;
    readonly state?: 'LOADING' | 'NORMAL' | 'EMPTY' | 'ERROR';
    readonly isPointsAvailable?: boolean;
    readonly isAuthenticated?: boolean;
    readonly displayName?: string | null;
    readonly backendStatusPort?: IBackendStatusPort;
  } = {}) {
    const navigated: HomeDestination[] = [];
    const sessionReader = new InMemoryHomeSessionReader({
      isAuthenticated: options.isAuthenticated ?? false,
      displayName: options.displayName ?? null,
    });
    const root = new CompositionRoot(
      options.registrations ?? DEFAULT_HOME_MODE_REGISTRATIONS,
      { navigate: (destination) => navigated.push(destination) },
      new StaticTextCatalog(HOME_TEXT_CATALOG, options.locale ?? 'es'),
      { sessionReader, backendStatusPort: options.backendStatusPort },
    );
    root.initializeHome(options.state ?? 'NORMAL', options.isPointsAvailable ?? true);

    const view = root.homeOutput.current!;
    const rendered = await render(
      <HomeScreen
        view={view}
        controller={root.homeController}
        textCatalog={root.textCatalog}
        themeController={root.themeController}
        locale={options.locale ?? 'es'}
        modeIconResolver={root.modeIconResolver}
        previewResolver={root.previewAssetResolver}
      />,
    );

    const rerenderLatest = async (nextLocale?: SupportedLocale) => {
      const latestView = root.homeOutput.current!;
      await rendered.rerender(
        <HomeScreen
          view={latestView}
          controller={root.homeController}
          textCatalog={root.textCatalog}
          themeController={root.themeController}
          locale={nextLocale ?? options.locale ?? 'es'}
          modeIconResolver={root.modeIconResolver}
          previewResolver={root.previewAssetResolver}
        />,
      );
    };

    return { ...rendered, root, navigated, rerenderLatest };
  }

  it('should_render_all_registered_modes_when_home_loads', async () => {
    // Arrange & Act
    const { getByLabelText, getByTestId, getByText } = await renderHome();

    // Assert
    await waitFor(() => {
      expect(getByTestId('menu-background')).toBeTruthy();
      expect(getByTestId('menu-background-hex-pattern')).toBeTruthy();
      expect(getByTestId('menu-screen-header-slot')).toBeTruthy();
      expect(getByText('HexaBlock Suite')).toBeTruthy();
      expect(getByLabelText('Hexa Lines')).toBeTruthy();
      expect(getByLabelText('Hexa Merge')).toBeTruthy();
      expect(getByLabelText('Hexa Fit')).toBeTruthy();
      expect(getByLabelText('Hexa Sort')).toBeTruthy();
    });
  });

  it('should_render_added_fifth_mode_when_descriptor_is_registered', async () => {
    // Arrange
    const fifthRegistration: GameModeRegistration = {
      descriptor: {
        id: 'fill',
        nameKey: 'game.fill.name',
        descriptionKey: 'game.fill.desc',
        entryKind: 'DIRECT',
        progressDescriptor: 'best',
        previewKey: 'fill',
        iconKey: 'fill',
        accentColor: '#E11D48',
        hudComponents: ['score'],
        controls: ['pause'],
      },
      icon: BlockIcon,
      preview: new SvgHomePreview('<svg data-preview="fill" />'),
    };
    const catalog = new StaticTextCatalog(
      {
        ...HOME_TEXT_CATALOG,
        'game.fill.name': { es: 'Hexa Fill', en: 'Hexa Fill' },
        'game.fill.desc': { es: 'Rellena cada hexágono del tablero.', en: 'Fill every hex on the board.' },
      },
      'es',
    );
    const root = new CompositionRoot(
      [...DEFAULT_HOME_MODE_REGISTRATIONS, fifthRegistration],
      { navigate: () => undefined },
      catalog,
    );
    root.initializeHome();

    // Act
    const { getByLabelText } = await render(
      <HomeScreen
        view={root.homeOutput.current!}
        controller={root.homeController}
        textCatalog={root.textCatalog}
        locale="es"
        modeIconResolver={root.modeIconResolver}
        previewResolver={root.previewAssetResolver}
      />,
    );

    // Assert
    await waitFor(() => {
      expect(getByLabelText('Hexa Fill')).toBeTruthy();
      expect(getByLabelText('Hexa Lines')).toBeTruthy();
      expect(getByLabelText('Hexa Sort')).toBeTruthy();
    });
  });

  it('should_render_progress_indicator_and_update_preview_when_mode_is_tapped', async () => {
    // Arrange
    const { getByLabelText, getByText, getByTestId, queryByTestId, rerenderLatest } =
      await renderHome();

    // Assert initial
    expect(getByText('Sin récord aún')).toBeTruthy();
    expect(queryByTestId('home-entry-kind-badge')).toBeNull();
    const initialPreviewLabel = getByTestId('home-center-preview').props.accessibilityLabel;

    // Act
    await fireEvent.press(getByLabelText('Hexa Fit'));
    await rerenderLatest();

    // Assert updated
    await waitFor(() => {
      expect(getByText('0/15')).toBeTruthy();
      expect(getByText('niveles')).toBeTruthy();
      expect(getByTestId('home-progress-indicator').props.accessibilityLabel).toBe(
        'Por niveles, Niveles: 0 de 15',
      );
      const updatedPreviewLabel = getByTestId('home-center-preview').props.accessibilityLabel;
      expect(updatedPreviewLabel).not.toBe(initialPreviewLabel);
    });
  });

  it('should_render_progress_placeholder_when_progress_is_loading', async () => {
    // Arrange & Act
    const { getByLabelText, getByTestId, getByText } = await renderHome({ state: 'LOADING' });

    // Assert
    await waitFor(() => {
      expect(getByTestId('home-progress-skeleton')).toBeTruthy();
      expect(getByText('Jugar')).toBeTruthy();
      expect(getByLabelText('Jugar Hexa Lines')).toBeTruthy();
    });
  });

  it('should_render_error_message_once_without_progress_indicator_when_progress_read_fails', async () => {
    // Arrange & Act
    const { getAllByText, queryByTestId } = await renderHome({ state: 'ERROR' });

    // Assert
    await waitFor(() => {
      expect(getAllByText('No se pudo cargar tu progreso')).toHaveLength(1);
      expect(queryByTestId('home-progress-indicator')).toBeNull();
    });
  });

  it('should_render_empty_state_when_no_modes_are_registered', async () => {
    // Arrange & Act
    const { getByText } = await renderHome({ registrations: [] });

    // Assert
    await waitFor(() => {
      expect(getByText('No hay juegos disponibles')).toBeTruthy();
    });
  });

  it('should_open_login_when_session_indicator_is_tapped_without_session', async () => {
    // Arrange
    const { getByLabelText, getByTestId, getByText, navigated } = await renderHome({
      isAuthenticated: false,
    });

    // Assert & Act
    expect(getByText('Iniciar sesión')).toBeTruthy();
    expect(getByLabelText('Iniciar sesión')).toBeTruthy();
    expect(getByTestId('home-session-active-dot')).toBeTruthy();
    await fireEvent.press(getByTestId('home-session-button'));

    // Assert
    await waitFor(() => {
      expect(navigated).toEqual(['LOGIN']);
    });
  });

  it('should_show_yellow_dot_while_connecting_and_green_when_remote_backend_responds', async () => {
    // Arrange
    let resolveHealth!: (status: 'ONLINE') => void;
    let currentStatus: 'CONNECTING' | 'ONLINE' = 'CONNECTING';
    const backendStatusPort: IBackendStatusPort = {
      getStatus: () => currentStatus,
      checkHealth: () =>
        new Promise((resolve) => {
          resolveHealth = (status) => {
            currentStatus = status;
            resolve(status);
          };
        }),
    };
    const { getByTestId, rerenderLatest } = await renderHome({
      isAuthenticated: false,
      backendStatusPort,
    });

    // Assert connecting state (yellow)
    const connectingDot = getByTestId('home-session-active-dot');
    expect(connectingDot.props.accessibilityLabel).toBe('backend-status-connecting');
    expect(connectingDot.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ backgroundColor: LIGHT_THEME.warning })]),
    );

    // Act: backend wakes up and responds OK
    await act(async () => {
      resolveHealth('ONLINE');
      await Promise.resolve();
    });
    await rerenderLatest();

    // Assert online state (green)
    const onlineDot = getByTestId('home-session-active-dot');
    expect(onlineDot.props.accessibilityLabel).toBe('backend-status-online');
    expect(onlineDot.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ backgroundColor: LIGHT_THEME.success })]),
    );
  });

  it('should_show_gray_dot_when_backend_is_local_or_offline', async () => {
    // Arrange
    const localPort: IBackendStatusPort = {
      getStatus: () => 'LOCAL',
      checkHealth: () => Promise.resolve('LOCAL'),
    };
    const { getByTestId } = await renderHome({
      isAuthenticated: true,
      displayName: 'Leonardo',
      backendStatusPort: localPort,
    });

    // Assert
    const dot = getByTestId('home-session-active-dot');
    expect(dot.props.accessibilityLabel).toBe('backend-status-local');
    expect(dot.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: LIGHT_THEME.textTertiary }),
      ]),
    );
  });

  it('should_display_hydrated_best_score_for_lines_and_merge_on_home', async () => {
    // Arrange
    const sessionReader = new InMemoryHomeSessionReader({
      isAuthenticated: true,
      displayName: 'Leonardo',
    });
    const fetchFn = jest.fn(async (url: string) => {
      if (url.includes('/api/v1/progress/hexa-lines')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ gameId: 'hexa-lines', bestScore: 1250, levels: {} }),
        } as unknown as Response;
      }
      if (url.includes('/api/v1/progress/hexa-merge')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ gameId: 'hexa-merge', bestScore: 2048, levels: {} }),
        } as unknown as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ status: 'ok' }),
      } as unknown as Response;
    });
    const root = new CompositionRoot(
      DEFAULT_HOME_MODE_REGISTRATIONS,
      { navigate: () => undefined },
      new StaticTextCatalog(HOME_TEXT_CATALOG, 'es'),
      {
        sessionReader,
        apiBaseUrl: 'https://hexablock-backend.onrender.com',
        fetchFn,
      },
    );

    // Act
    root.initializeHome('NORMAL', true);

    // Assert
    await waitFor(() => {
      const linesMode = root.homeOutput.current?.modes.find((m) => m.id === 'lines');
      const mergeMode = root.homeOutput.current?.modes.find((m) => m.id === 'merge');
      expect(linesMode?.progress).toEqual({ kind: 'BEST', value: 1250 });
      expect(mergeMode?.progress).toEqual({ kind: 'BEST', value: 2048 });
    });
  });

  it('should_open_ranking_when_session_indicator_is_tapped_with_session', async () => {
    // Arrange
    const { getByLabelText, getByTestId, getByText, navigated } = await renderHome({
      isAuthenticated: true,
      displayName: 'Leonardo',
    });

    // Assert label & Act
    expect(getByText('Hola, Leonardo')).toBeTruthy();
    expect(getByLabelText('Hola, Leonardo')).toBeTruthy();
    expect(getByTestId('home-session-active-dot')).toBeTruthy();
    await fireEvent.press(getByTestId('home-session-button'));

    await waitFor(() => {
      expect(navigated).toEqual(['RANKING']);
    });
  });

  it('should_render_home_without_scroll_view_when_home_loads', async () => {
    // Arrange
    const hasScrollViewNode = (node: unknown): boolean => {
      if (!node || typeof node !== 'object') return false;
      if (Array.isArray(node)) return node.some((child) => hasScrollViewNode(child));
      const element = node as { readonly type?: unknown; readonly children?: unknown };
      if (element.type === 'RCTScrollView' || element.type === 'ScrollView') return true;
      return Array.isArray(element.children)
        ? element.children.some((child) => hasScrollViewNode(child))
        : false;
    };

    // Act
    const { toJSON } = await renderHome();

    // Assert
    expect(hasScrollViewNode(toJSON())).toBe(false);
  });

  it('should_render_lateral_peeks_without_side_labels_and_mini_icon_constellation_when_home_loads', async () => {
    // Arrange & Act
    const { getByTestId, queryByTestId } = await renderHome();

    // Assert: lateral peeks are interactive without side text labels
    expect(getByTestId('home-prev-mode-button')).toBeTruthy();
    expect(getByTestId('home-next-mode-button')).toBeTruthy();
    expect(queryByTestId('home-prev-peek-label')).toBeNull();
    expect(queryByTestId('home-next-peek-label')).toBeNull();

    // Assert: mini-icon constellation renders all 5 modes with default (Lines) selected
    expect(getByTestId('mode-tile-lines').props.accessibilityState).toEqual({ selected: true });
    expect(getByTestId('mode-tile-merge')).toBeTruthy();
    expect(getByTestId('mode-tile-sort')).toBeTruthy();
    expect(getByTestId('mode-tile-fit')).toBeTruthy();
    expect(getByTestId('mode-tile-relic')).toBeTruthy();
  });

  it('should_cycle_modes_when_previous_and_next_arrows_are_pressed', async () => {
    // Arrange
    const { getByTestId, getByLabelText, getByText, rerenderLatest } = await renderHome();
    const initialPreview = getByTestId('home-center-preview').props.accessibilityLabel;
    expect(getByText('Sin récord aún')).toBeTruthy();

    // Act: advance to Merge
    await fireEvent.press(getByTestId('home-next-mode-button'));
    await rerenderLatest();

    // Assert Merge selected
    await waitFor(() => {
      expect(getByLabelText('Jugar Hexa Merge')).toBeTruthy();
      expect(getByTestId('home-center-preview').props.accessibilityLabel).not.toBe(initialPreview);
    });

    // Act: step back to Lines, wrap to Relic, then step back to Fit
    await fireEvent.press(getByTestId('home-prev-mode-button'));
    await rerenderLatest();
    await fireEvent.press(getByTestId('home-prev-mode-button'));
    await rerenderLatest();
    await fireEvent.press(getByTestId('home-prev-mode-button'));
    await rerenderLatest();

    // Assert Fit selected with levels progress bar metadata
    await waitFor(() => {
      expect(getByLabelText('Jugar Hexa Fit')).toBeTruthy();
      expect(getByText('0/15')).toBeTruthy();
      expect(getByText('niveles')).toBeTruthy();
    });
  });

  it('should_render_points_play_settings_and_block_unavailable_points_when_menu_is_used', async () => {
    // Arrange
    const { getByLabelText, getByTestId, navigated } = await renderHome({ isPointsAvailable: false });

    // Act
    await fireEvent.press(getByLabelText('Puntos'));
    await fireEvent.press(getByTestId('home-play-button'));
    await fireEvent.press(getByLabelText('Ajustes'));

    // Assert
    await waitFor(() => {
      expect(navigated).toEqual(['DIRECT', 'SETTINGS']);
      expect(getByLabelText('Puntos').props.accessibilityState).toEqual({
        selected: false,
        disabled: true,
      });
    });
  });

  it('should_switch_all_visible_texts_when_locale_changes_between_spanish_and_english', async () => {
    // Arrange
    const { getByLabelText, getByText, rerenderLatest } = await renderHome({ locale: 'es' });
    expect(getByText('Cinco juegos. Una aventura mental.')).toBeTruthy();
    expect(getByText('Sin récord aún')).toBeTruthy();
    expect(getByText('Jugar')).toBeTruthy();

    // Act
    await rerenderLatest('en');

    // Assert
    await waitFor(() => {
      expect(getByText('Five games. One mental adventure.')).toBeTruthy();
      expect(getByText('No best score yet')).toBeTruthy();
      expect(getByText('Play')).toBeTruthy();
      expect(getByLabelText('Play Hexa Lines')).toBeTruthy();
      expect(getByText('Sign in')).toBeTruthy();
      expect(getByText('Settings')).toBeTruthy();
      expect(getByText('Points')).toBeTruthy();
    });
  });

  it('should_not_render_theme_toggle_and_sync_external_theme_changes_when_home_is_rendered', async () => {
    // Arrange
    const { queryByLabelText, root, toJSON } = await renderHome({ locale: 'es' });
    const rootBg = () =>
      (toJSON() as { readonly props?: { readonly style?: { readonly backgroundColor?: string } } })
        ?.props?.style?.backgroundColor;

    expect(queryByLabelText('Cambiar a modo oscuro')).toBeNull();
    expect(queryByLabelText('Cambiar a modo claro')).toBeNull();
    expect(rootBg()).toBe(LIGHT_THEME.bg);

    // Act: external controller (e.g. Settings) changes theme to dark
    await act(async () => {
      root.themeController.setMode('dark');
    });

    // Assert Home stays synchronized
    await waitFor(() => {
      expect(root.themeController.getMode()).toBe('dark');
      expect(rootBg()).toBe(DARK_THEME.bg);
    });
  });

  it('should_render_session_button_with_small_size_token_when_home_loads', async () => {
    // Arrange & Act
    const { getByTestId, getByText } = await renderHome({ isAuthenticated: false });
    const sessionButton = getByTestId('home-session-button');
    const sessionText = getByText('Iniciar sesión');
    const flattenStyle = (style: unknown): Record<string, unknown> => {
      if (!style) return {};
      if (Array.isArray(style)) {
        return style.reduce<Record<string, unknown>>(
          (acc, entry) => ({ ...acc, ...flattenStyle(entry) }),
          {},
        );
      }
      return typeof style === 'object' ? (style as Record<string, unknown>) : {};
    };

    const buttonStyle = flattenStyle(sessionButton.props.style);
    const labelStyle = flattenStyle(sessionText.props.style);

    // Assert
    expect(Number(buttonStyle.minHeight)).toBeLessThan(BUTTON_SIZES.m.minHeight);
    expect(Number(labelStyle.fontSize)).toBeLessThan(BUTTON_SIZES.m.fontSize);
  });

  it('should_enter_selected_mode_when_center_preview_is_pressed', async () => {
    // Arrange
    const { getByTestId, navigated } = await renderHome();

    // Act
    await fireEvent.press(getByTestId('home-preview-button'));

    // Assert
    await waitFor(() => {
      expect(navigated).toEqual(['DIRECT']);
    });
  });
});
