import { StaticLocaleCatalog } from '../../src/adapters/i18n';
import { CompositionRoot } from '../../src/infrastructure/CompositionRoot';
import type { GameModeDescriptor } from '../../src/application/modes';
import type { HomeDestination, ThemeMode } from '../../src/application/ports';
import { DEFAULT_HOME_MODE_REGISTRATIONS, type GameModeRegistration } from '../../src/infrastructure/homeModeRegistrations';
import { SvgHomePreview } from '../../src/infrastructure/home-previews';
import { BlockIcon } from '../../src/infrastructure/mode-icons';

const descriptor: GameModeDescriptor = {
  id: 'hexa-fit',
  nameKey: 'games.fit.name',
  descriptionKey: 'games.fit.description',
  entryKind: 'DIRECT',
  progressDescriptor: 'best-score',
  previewKey: 'hexa-fit',
  iconKey: 'hexa-fit',
  accentColor: '#D97706',
  hudComponents: ['score', 'moves'],
  controls: ['pause', 'undo'],
};

describe('CompositionRoot', () => {
  it('should_expose_registered_modes_when_composition_root_is_created', () => {
    // Arrange
    const root = new CompositionRoot([descriptor]);

    // Act
    const modes = root.modeRegistry.findAll();

    // Assert
    expect(modes).toEqual([descriptor]);
  });

  it('should_expose_empty_output_stores_when_composition_root_is_created', () => {
    // Arrange
    const root = new CompositionRoot();

    // Act & Assert
    expect(root.homeOutput.current).toBeUndefined();
    expect(root.hudOutput.current).toBeUndefined();
    expect(root.controlsOutput.current).toBeUndefined();
    expect(root.levelSelectionOutput.current).toBeUndefined();
    expect(root.victoryOutput.current).toBeUndefined();
    expect(root.defeatOutput.current).toBeUndefined();
  });

  it('should_forward_navigation_and_selection_updates_when_home_controller_is_used', () => {
    // Arrange
    let navigatedTo: HomeDestination | null = null;
    const secondDescriptor: GameModeDescriptor = {
      ...descriptor,
      id: 'hexa-levels',
      entryKind: 'LEVELS',
    };
    const root = new CompositionRoot([descriptor, secondDescriptor], {
      navigate: (destination) => {
        navigatedTo = destination;
      },
    });
    root.initializeHome();

    // Act
    root.homeController.selectMode('hexa-levels');
    root.homeController.play('hexa-levels');

    // Assert
    expect(root.homeSelectionPreference.load()).toBe('hexa-levels');
    expect(root.homeOutput.current?.selectedModeId).toBe('hexa-levels');
    expect(navigatedTo).toBe('LEVELS');
  });

  it('should_wire_unified_mode_registrations_including_fifth_variant_without_modifying_composition_root', () => {
    // Arrange
    const fifthRegistration: GameModeRegistration = {
      descriptor: {
        ...descriptor,
        id: 'hexa-fill',
        previewKey: 'hexa-fill-preview',
        iconKey: 'hexa-fill-icon',
      },
      icon: BlockIcon,
      preview: new SvgHomePreview('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" /></svg>'),
    };

    // Act
    const root = new CompositionRoot([...DEFAULT_HOME_MODE_REGISTRATIONS, fifthRegistration]);
    root.initializeHome();

    // Assert
    expect(root.modeRegistry.findAll()).toHaveLength(DEFAULT_HOME_MODE_REGISTRATIONS.length + 1);
    expect(root.modeIconResolver.resolve('hexa-fill-icon')).toBe(BlockIcon);
    expect(root.previewAssetResolver.resolve('hexa-fill-preview')).toEqual(fifthRegistration.preview);
    expect(root.modeIconResolver.resolve('lines')).toBeTruthy();
    expect(root.previewAssetResolver.resolve('lines')).toBeTruthy();
  });

  it('should_expose_shared_theme_controller_when_composition_root_is_created', () => {
    // Arrange
    const root = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      initialThemeMode: 'light',
    });
    const observed: ThemeMode[] = [];
    const unsubscribe = root.themeController.subscribe((mode) => observed.push(mode));

    // Act
    const nextMode = root.themeController.toggleTheme();
    unsubscribe();

    // Assert
    expect(nextMode).toBe('dark');
    expect(root.themeController.getMode()).toBe('dark');
    expect(root.themePreference.load()).toBe('dark');
    expect(observed).toEqual(['dark']);
  });

  it('should_wire_settings_controllers_locale_controller_and_third_locale_when_created', () => {
    // Arrange
    const root = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      initialLocale: 'es',
      appVersion: '2.0.0',
      localeCatalog: new StaticLocaleCatalog([
        { code: 'es', nativeName: 'Español' },
        { code: 'en', nativeName: 'English' },
        { code: 'fr', nativeName: 'Français' },
      ]),
    });

    // Act
    root.initializeSettings('HOME');
    root.settingsPreferencesController.selectLocale('fr');
    root.settingsPreferencesController.setDarkMode(true);

    // Assert
    expect(root.settingsOutput.current?.activeLocale).toBe('fr');
    expect(root.localeController.getLocale()).toBe('fr');
    expect(root.themeController.getMode()).toBe('dark');
    expect(root.settingsOutput.current?.versionLabel).toEqual({
      key: 'settings.version',
      parameters: { version: '2.0.0' },
    });
    expect(root.settingsOutput.current?.locales).toHaveLength(3);
  });

  it('should_wire_auth_controllers_with_toggleable_mock_gateway_defaulting_off', async () => {
    // Arrange
    const defaultRoot = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      apiBaseUrl: '',
    });
    defaultRoot.initializeAuth('LOGIN', 'HOME');
    defaultRoot.authFormController.setIdentifier('leo@hexablock.app');
    defaultRoot.authFormController.setPassword('password123');

    // Act 1: mock OFF by default -> shows network error
    await defaultRoot.authActionController.submit();
    expect(defaultRoot.authMockModeController.isMockEnabled()).toBe(false);
    expect(defaultRoot.authOutput.current?.formError?.key).toBe('login.error_network');
    expect(defaultRoot.sessionReader.getSnapshot().isAuthenticated).toBe(false);

    // Act 2: toggle mock ON -> authenticates against mock and updates session
    defaultRoot.authMockModeController.toggleMock();
    await defaultRoot.authActionController.submit();

    // Assert
    expect(defaultRoot.authMockModeController.isMockEnabled()).toBe(true);
    expect(defaultRoot.sessionReader.getSnapshot()).toEqual({
      isAuthenticated: true,
      displayName: 'leo',
    });

    // Arrange (swappable custom gateway via DIP)
    const returnedOrigins: string[] = [];
    const customRoot = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      authGateway: {
        login: async () => ({ ok: true, displayName: 'custom' }),
        register: async () => ({ ok: true, displayName: 'custom' }),
      },
      authNavigator: {
        returnToOrigin: (origin) => returnedOrigins.push(origin),
        continueAsGuest: () => undefined,
      },
    });
    customRoot.initializeAuth('LOGIN', 'SETTINGS');
    customRoot.authFormController.setIdentifier('player');
    customRoot.authFormController.setPassword('password123');

    // Act
    await customRoot.authActionController.submit();

    // Assert
    expect(returnedOrigins).toEqual(['SETTINGS']);
  });

  it('should_wire_level_selection_controller_and_allow_custom_provider_injection', () => {
    // Arrange
    const opened: { gameId: string; levelNumber: number }[] = [];
    const root = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      levelSelectionNavigator: {
        openLevel: (gameId, levelNumber) => opened.push({ gameId, levelNumber }),
        goBack: () => undefined,
      },
      levelCatalogProvider: {
        loadLevels: () => ({
          ok: true,
          levels: [
            { levelNumber: 1, status: 'COMPLETED', stars: 3, bestScore: 100 },
            { levelNumber: 2, status: 'AVAILABLE', stars: 0, bestScore: null },
          ],
          isOffline: false,
        }),
      },
    });

    // Act
    root.initializeLevelSelection('fit');
    root.levelSelectionController.selectLevel(2);

    // Assert
    expect(root.levelSelectionOutput.current?.showsStars).toBe(true);
    expect(root.levelSelectionOutput.current?.completedCount).toBe(1);
    expect(root.levelSelectionOutput.current?.totalCount).toBe(2);
    expect(opened).toEqual([{ gameId: 'fit', levelNumber: 2 }]);
  });
});
