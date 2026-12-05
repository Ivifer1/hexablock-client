import { StaticAssetResolver } from '../adapters/assets';
import { GameModeRegistry } from '../adapters/GameModeRegistry';
import {
  HttpAuthGateway,
  HttpClient,
  HttpLevelCatalogProvider,
  HttpProgressRepository,
  InMemoryTokenStore,
  type HttpFetch,
} from '../adapters/http';
import { StaticLocaleCatalog, StaticTextCatalog } from '../adapters/i18n';
import {
  AuthOutputStore,
  DefeatOutputStore,
  GameControlsOutputStore,
  GameHudOutputStore,
  GamePlayOutputStore,
  HomeOutputStore,
  LevelSelectionOutputStore,
  PauseOutputStore,
  RoguelikeOutputStore,
  SettingsOutputStore,
  VictoryOutputStore,
} from '../adapters/state';
import {
  AuthActionController,
  AuthFormController,
  AuthMockModeController,
  AuthPresenter,
  AuthStateHolder,
  DefaultAuthValidationPolicy,
  DefaultHomeProgressProvider,
  DefaultLevelCatalogProvider,
  DefaultOutcomeFixtureProvider,
  DefaultOutcomeMetricsPolicy,
  DefeatController,
  DefeatPresenter,
  HexaLinesGameController,
  HexaRelicGameController,
  HomeController,
  type MatchCompletedSummary,
  HomePresenter,
  HomeSelectionPreference,
  InMemoryAudioSettingsPreference,
  InMemoryHomeSessionReader,
  InMemoryLocalePreference,
  InMemorySessionActions,
  InMemoryThemePreference,
  LevelSelectionController,
  LevelSelectionPresenter,
  LevelSelectionStateHolder,
  LevelStarsMetricsPolicy,
  LocaleController,
  MockAuthGateway,
  NoopAudioEngine,
  NoopAuthGateway,
  ObjectivesProgressMetricsPolicy,
  OutcomeMetricsPolicyRegistry,
  PauseController,
  PausePresenter,
  PauseStateHolder,
  ScoreGapMetricsPolicy,
  SettingsAccountController,
  SettingsPreferencesController,
  SettingsPresenter,
  SettingsStateHolder,
  ThemeController,
  ToggleableAuthGateway,
  VictoryController,
  VictoryPresenter,
  type IAuthPresenter,
  type IDefeatPresenter,
  type IHomePresenter,
  type ILevelSelectionPresenter,
  type IPausePresenter,
  type ISettingsPresenter,
  type IVictoryPresenter,
  type OutcomeFixtureCatalog,
} from '../adapters/presentation';
import type { GameModeDescriptor } from '../application/modes';
import type {
  IAssetResolver,
  IAuthActionController,
  IAuthFormController,
  IAuthGatewayPort,
  IAuthMockModeController,
  IAuthNavigationPort,
  IAuthValidationPolicy,
  IAudioEnginePort,
  IAudioSettingsPreference,
  IDefeatController,
  IDefeatNavigationPort,
  IGameModeRegistry,
  IGamePieceActionsController,
  IGamePlayController,
  IHomeController,
  IHomeNavigationPort,
  IHomeProgressProvider,
  IHomeSelectionPreference,
  IHomeSessionReader,
  ILevelCatalogProvider,
  ILevelSelectionController,
  ILevelSelectionNavigationPort,
  ILocaleCatalog,
  ILocaleController,
  ILocalePreference,
  IOutcomeFixtureProvider,
  IOutcomeMetricsPolicy,
  IOutcomeMetricsPolicyRegistry,
  IPauseController,
  IPauseNavigationPort,
  IRoguelikeActionsController,
  IRoguelikeController,
  IRoguelikeShopController,
  ISessionActionsPort,
  ISettingsAccountController,
  ISettingsNavigationPort,
  ISettingsPreferencesController,
  ITextCatalog,
  IThemeController,
  IThemePreference,
  IVictoryController,
  IVictoryNavigationPort,
  LocaleCode,
  ThemeMode,
} from '../application/ports';
import type {
  AuthEntryOrigin,
  AuthScreenMode,
  GameId,
  LevelSelectionItemDTO,
  ScreenLoadState,
  SettingsEntryOrigin,
} from '../application/dtos';
import type { IHomePreview } from './home-previews';
import type { GameModeRegistration } from './homeModeRegistrations';
import { APP_TEXT_CATALOG, DEFAULT_LOCALES } from './i18n/settingsTranslations';
import type { ModeIconComponent } from './mode-icons';

const NOOP_NAVIGATOR: IHomeNavigationPort = {
  navigate: () => undefined,
};

const NOOP_SETTINGS_NAVIGATOR: ISettingsNavigationPort = {
  goBack: () => undefined,
  openLogin: () => undefined,
};

const NOOP_AUTH_NAVIGATOR: IAuthNavigationPort = {
  returnToOrigin: () => undefined,
  continueAsGuest: () => undefined,
};

const NOOP_LEVEL_SELECTION_NAVIGATOR: ILevelSelectionNavigationPort = {
  openLevel: () => undefined,
  goBack: () => undefined,
};

const NOOP_VICTORY_NAVIGATOR: IVictoryNavigationPort = {
  nextLevel: () => undefined,
  replayLevel: () => undefined,
  newGame: () => undefined,
  keepPlaying: () => undefined,
  goToLevels: () => undefined,
  goHome: () => undefined,
};

const NOOP_DEFEAT_NAVIGATOR: IDefeatNavigationPort = {
  retry: () => undefined,
  goToLevels: () => undefined,
  goHome: () => undefined,
};

const NOOP_PAUSE_NAVIGATOR: IPauseNavigationPort = {
  resume: () => undefined,
  restart: () => undefined,
  openSettings: () => undefined,
  exitToHome: () => undefined,
};

export interface CompositionRootOptions {
  readonly progressProvider?: IHomeProgressProvider;
  readonly sessionReader?: IHomeSessionReader;
  readonly sessionActions?: ISessionActionsPort;
  readonly themePreference?: IThemePreference;
  readonly initialThemeMode?: ThemeMode;
  readonly themeController?: IThemeController;
  readonly settingsNavigator?: ISettingsNavigationPort;
  readonly authNavigator?: IAuthNavigationPort;
  readonly authGateway?: IAuthGatewayPort;
  readonly authValidationPolicy?: IAuthValidationPolicy;
  readonly levelCatalogProvider?: ILevelCatalogProvider;
  readonly levelSelectionFixtures?: Readonly<Record<string, readonly LevelSelectionItemDTO[]>>;
  readonly levelSelectionNavigator?: ILevelSelectionNavigationPort;
  readonly victoryNavigator?: IVictoryNavigationPort;
  readonly defeatNavigator?: IDefeatNavigationPort;
  readonly pauseNavigator?: IPauseNavigationPort;
  readonly canOpenSettingsFromPause?: boolean;
  readonly outcomeFixtureProvider?: IOutcomeFixtureProvider;
  readonly outcomeFixtures?: OutcomeFixtureCatalog;
  readonly outcomeMetricsPolicies?: Readonly<Record<string, IOutcomeMetricsPolicy>>;
  readonly outcomeMetricsPolicyRegistry?: IOutcomeMetricsPolicyRegistry;
  readonly audioSettingsPreference?: IAudioSettingsPreference;
  readonly audioEngine?: IAudioEnginePort;
  readonly localeCatalog?: ILocaleCatalog;
  readonly localePreference?: ILocalePreference;
  readonly localeController?: ILocaleController;
  readonly initialLocale?: LocaleCode;
  readonly appVersion?: string | null;
  readonly isAccountSectionEnabled?: boolean;
  readonly apiBaseUrl?: string;
  readonly fetchFn?: HttpFetch;
  readonly onExitGameToHome?: () => void;
}

const DEFAULT_METRICS_POLICY_FACTORIES: Readonly<
  Record<string, () => IOutcomeMetricsPolicy>
> = {
  level_stars: () => new LevelStarsMetricsPolicy(),
  objectives: () => new ObjectivesProgressMetricsPolicy(),
  score_gap: () => new ScoreGapMetricsPolicy(),
  default: () => new DefaultOutcomeMetricsPolicy(),
};

function isMutableSessionReader(
  reader: IHomeSessionReader,
): reader is InMemoryHomeSessionReader {
  return (
    'setSnapshot' in reader &&
    typeof (reader as { setSnapshot?: unknown }).setSnapshot === 'function'
  );
}

function isModeRegistration(
  entry: GameModeDescriptor | GameModeRegistration,
): entry is GameModeRegistration {
  return 'descriptor' in entry;
}

export class CompositionRoot {
  public readonly modeRegistry: IGameModeRegistry;
  public readonly modeIconResolver: IAssetResolver<ModeIconComponent>;
  public readonly previewAssetResolver: IAssetResolver<IHomePreview>;
  public readonly homeOutput: HomeOutputStore;
  public readonly settingsOutput: SettingsOutputStore;
  public readonly authOutput: AuthOutputStore;
  public readonly hudOutput: GameHudOutputStore;
  public readonly controlsOutput: GameControlsOutputStore;
  public readonly gamePlayOutput: GamePlayOutputStore;
  public readonly roguelikeOutput: RoguelikeOutputStore;
  public readonly levelSelectionOutput: LevelSelectionOutputStore;
  public readonly victoryOutput: VictoryOutputStore;
  public readonly defeatOutput: DefeatOutputStore;
  public readonly pauseOutput: PauseOutputStore;
  public readonly homeSelectionPreference: IHomeSelectionPreference;
  public readonly progressProvider: IHomeProgressProvider;
  public readonly sessionReader: IHomeSessionReader;
  public readonly sessionActions: ISessionActionsPort;
  public readonly themePreference: IThemePreference;
  public readonly themeController: IThemeController;
  public readonly audioSettingsPreference: IAudioSettingsPreference;
  public readonly audioEngine: IAudioEnginePort;
  public readonly localeCatalog: ILocaleCatalog;
  public readonly localePreference: ILocalePreference;
  public readonly localeController: ILocaleController;
  public readonly homePresenter: IHomePresenter;
  public readonly homeController: IHomeController;
  public readonly settingsNavigator: ISettingsNavigationPort;
  public readonly settingsPresenter: ISettingsPresenter;
  public readonly settingsPreferencesController: ISettingsPreferencesController;
  public readonly settingsAccountController: ISettingsAccountController;
  public readonly authGateway: IAuthGatewayPort;
  public readonly authMockModeController: IAuthMockModeController;
  public readonly authValidationPolicy: IAuthValidationPolicy;
  public readonly authNavigator: IAuthNavigationPort;
  public readonly authPresenter: IAuthPresenter;
  public readonly authFormController: IAuthFormController;
  public readonly authActionController: IAuthActionController;
  public readonly levelCatalogProvider: ILevelCatalogProvider;
  public readonly levelSelectionNavigator: ILevelSelectionNavigationPort;
  public readonly levelSelectionPresenter: ILevelSelectionPresenter;
  public readonly levelSelectionController: ILevelSelectionController;
  public readonly outcomeFixtureProvider: IOutcomeFixtureProvider;
  public readonly outcomeMetricsPolicyRegistry: IOutcomeMetricsPolicyRegistry;
  public readonly victoryNavigator: IVictoryNavigationPort;
  public readonly victoryPresenter: IVictoryPresenter;
  public readonly victoryController: IVictoryController;
  public readonly defeatNavigator: IDefeatNavigationPort;
  public readonly defeatPresenter: IDefeatPresenter;
  public readonly defeatController: IDefeatController;
  public readonly gamePlayController: IGamePlayController;
  public readonly gamePieceActions: IGamePieceActionsController;
  public readonly roguelikeController: IRoguelikeController;
  public readonly roguelikeActionsController: IRoguelikeActionsController;
  public readonly roguelikeShopController: IRoguelikeShopController;
  public readonly pauseNavigator: IPauseNavigationPort;
  public readonly pausePresenter: IPausePresenter;
  public readonly pauseController: IPauseController;
  public readonly textCatalog: ITextCatalog;

  private readonly settingsState: SettingsStateHolder;
  private readonly authState: AuthStateHolder;
  private readonly levelSelectionState: LevelSelectionStateHolder;
  private readonly sessionBestScores = new Map<GameId, number>();
  private readonly matchHistoryByGameId = new Map<GameId, MatchCompletedSummary[]>();
  private readonly progressRepository?: HttpProgressRepository;
  private readonly pauseState: PauseStateHolder;

  public constructor(
    modes: readonly (GameModeDescriptor | GameModeRegistration)[] = [],
    navigator: IHomeNavigationPort = NOOP_NAVIGATOR,
    textCatalog: ITextCatalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es'),
    options: CompositionRootOptions = {},
  ) {
    const descriptors: GameModeDescriptor[] = [];
    const iconEntries: Record<string, ModeIconComponent> = {};
    const previewEntries: Record<string, IHomePreview> = {};
    const registeredPolicies: Record<string, IOutcomeMetricsPolicy> = {};

    for (const entry of modes) {
      if (isModeRegistration(entry)) {
        descriptors.push(entry.descriptor);
        iconEntries[entry.descriptor.iconKey] = entry.icon;
        previewEntries[entry.descriptor.previewKey] = entry.preview;
        if (entry.metricsPolicy) {
          registeredPolicies[entry.descriptor.id] = entry.metricsPolicy;
        } else if (
          entry.metricsPolicyKey &&
          Object.prototype.hasOwnProperty.call(
            DEFAULT_METRICS_POLICY_FACTORIES,
            entry.metricsPolicyKey,
          )
        ) {
          registeredPolicies[entry.descriptor.id] =
            DEFAULT_METRICS_POLICY_FACTORIES[entry.metricsPolicyKey]();
        }
      } else {
        descriptors.push(entry);
      }
    }

    this.modeRegistry = new GameModeRegistry(descriptors);
    this.modeIconResolver = new StaticAssetResolver(iconEntries);
    this.previewAssetResolver = new StaticAssetResolver(previewEntries);
    this.homeOutput = new HomeOutputStore();
    this.settingsOutput = new SettingsOutputStore();
    this.authOutput = new AuthOutputStore();
    this.hudOutput = new GameHudOutputStore();
    this.controlsOutput = new GameControlsOutputStore();
    this.gamePlayOutput = new GamePlayOutputStore();
    this.roguelikeOutput = new RoguelikeOutputStore();
    this.levelSelectionOutput = new LevelSelectionOutputStore();
    this.victoryOutput = new VictoryOutputStore();
    this.defeatOutput = new DefeatOutputStore();
    this.pauseOutput = new PauseOutputStore();
    this.homeSelectionPreference = new HomeSelectionPreference();
    this.progressProvider = options.progressProvider ?? new DefaultHomeProgressProvider();
    const defaultSessionReader = new InMemoryHomeSessionReader();
    const tokenStore = new InMemoryTokenStore();
    const resolvedApiBaseUrl = (
      options.apiBaseUrl ??
      process.env.EXPO_PUBLIC_API_URL ??
      ''
    ).trim();
    const httpClient =
      resolvedApiBaseUrl.length > 0
        ? new HttpClient({
            baseUrl: resolvedApiBaseUrl,
            getToken: () => tokenStore.getToken(),
            fetchFn: options.fetchFn,
          })
        : undefined;
    this.sessionReader = options.sessionReader ?? defaultSessionReader;
    const mutableSession = isMutableSessionReader(this.sessionReader)
      ? this.sessionReader
      : undefined;
    const mutableSessionReader =
      this.sessionReader instanceof InMemoryHomeSessionReader ? this.sessionReader : undefined;
    this.sessionActions =
      options.sessionActions ??
      new InMemorySessionActions(mutableSession, () => tokenStore.clear());
    this.themePreference = options.themePreference ?? new InMemoryThemePreference();
    this.themeController =
      options.themeController ??
      new ThemeController(this.themePreference, options.initialThemeMode ?? 'light');
    this.audioSettingsPreference =
      options.audioSettingsPreference ?? new InMemoryAudioSettingsPreference();
    this.audioEngine = options.audioEngine ?? new NoopAudioEngine();
    this.localeCatalog = options.localeCatalog ?? new StaticLocaleCatalog(DEFAULT_LOCALES);
    this.localePreference = options.localePreference ?? new InMemoryLocalePreference();
    this.localeController =
      options.localeController ??
      new LocaleController(
        this.localeCatalog,
        this.localePreference,
        options.initialLocale ?? 'es',
      );
    this.homePresenter = new HomePresenter(
      this.homeOutput,
      this.modeRegistry,
      this.progressProvider,
      this.sessionReader,
    );
    this.homeController = new HomeController(
      this.modeRegistry,
      navigator,
      this.homeSelectionPreference,
      this.homePresenter,
    );

    const initialAudio = this.audioSettingsPreference.load();
    this.audioEngine.setMusicEnabled(initialAudio.musicEnabled);
    this.audioEngine.setSfxEnabled(initialAudio.sfxEnabled);

    this.settingsState = new SettingsStateHolder({
      origin: 'HOME',
      musicEnabled: initialAudio.musicEnabled,
      sfxEnabled: initialAudio.sfxEnabled,
      isDarkMode: this.themeController.getMode() === 'dark',
      activeLocale: this.localeController.getLocale(),
      isLogoutConfirmOpen: false,
      errorKey: null,
    });
    this.settingsNavigator = options.settingsNavigator ?? NOOP_SETTINGS_NAVIGATOR;
    this.settingsPresenter = new SettingsPresenter(
      this.settingsOutput,
      this.localeCatalog,
      this.sessionReader,
      {
        appVersion: options.appVersion === undefined ? '1.0.0' : options.appVersion,
        isAccountSectionEnabled: options.isAccountSectionEnabled ?? true,
      },
    );
    this.settingsPreferencesController = new SettingsPreferencesController({
      state: this.settingsState,
      audioPreference: this.audioSettingsPreference,
      audioEngine: this.audioEngine,
      localeController: this.localeController,
      themeController: this.themeController,
      presenter: this.settingsPresenter,
    });
    this.settingsAccountController = new SettingsAccountController(
      this.settingsState,
      this.sessionActions,
      this.settingsNavigator,
      this.settingsPresenter,
    );
    this.authState = new AuthStateHolder();
    this.authMockModeController = new AuthMockModeController(false);
    const defaultMockGateway = new MockAuthGateway(mutableSession);
    const liveAuthGateway: IAuthGatewayPort = httpClient
      ? new HttpAuthGateway({
          httpClient,
          tokenStore,
          sessionReader: mutableSessionReader,
        })
      : new NoopAuthGateway();
    this.authGateway =
      options.authGateway ??
      new ToggleableAuthGateway(
        this.authMockModeController,
        defaultMockGateway,
        liveAuthGateway,
      );
    this.authValidationPolicy =
      options.authValidationPolicy ?? new DefaultAuthValidationPolicy();
    this.authNavigator = options.authNavigator ?? NOOP_AUTH_NAVIGATOR;
    this.authPresenter = new AuthPresenter(this.authOutput);
    this.authFormController = new AuthFormController(
      this.authState,
      this.authValidationPolicy,
      this.authPresenter,
    );
    this.authActionController = new AuthActionController({
      state: this.authState,
      validationPolicy: this.authValidationPolicy,
      gateway: this.authGateway,
      navigation: this.authNavigator,
      presenter: this.authPresenter,
    });
    this.levelSelectionState = new LevelSelectionStateHolder();
    const fallbackLevelCatalog = new DefaultLevelCatalogProvider(options.levelSelectionFixtures);
    this.levelCatalogProvider =
      options.levelCatalogProvider ??
      (httpClient
        ? new HttpLevelCatalogProvider({ httpClient, fallback: fallbackLevelCatalog })
        : fallbackLevelCatalog);
    this.levelSelectionNavigator =
      options.levelSelectionNavigator ?? NOOP_LEVEL_SELECTION_NAVIGATOR;
    this.levelSelectionPresenter = new LevelSelectionPresenter(
      this.levelSelectionOutput,
      this.modeRegistry,
    );
    this.levelSelectionController = new LevelSelectionController({
      catalog: this.modeRegistry,
      provider: this.levelCatalogProvider,
      navigation: this.levelSelectionNavigator,
      state: this.levelSelectionState,
      presenter: this.levelSelectionPresenter,
    });
    this.outcomeFixtureProvider =
      options.outcomeFixtureProvider ??
      new DefaultOutcomeFixtureProvider(options.outcomeFixtures);
    this.outcomeMetricsPolicyRegistry =
      options.outcomeMetricsPolicyRegistry ??
      new OutcomeMetricsPolicyRegistry({
        ...registeredPolicies,
        ...options.outcomeMetricsPolicies,
      });
    this.victoryNavigator = options.victoryNavigator ?? NOOP_VICTORY_NAVIGATOR;
    this.victoryPresenter = new VictoryPresenter(
      this.victoryOutput,
      this.modeRegistry,
      this.outcomeMetricsPolicyRegistry,
    );
    this.victoryController = new VictoryController(
      () => this.victoryOutput.current,
      this.victoryNavigator,
    );
    this.defeatNavigator = options.defeatNavigator ?? NOOP_DEFEAT_NAVIGATOR;
    this.defeatPresenter = new DefeatPresenter(
      this.defeatOutput,
      this.modeRegistry,
      this.outcomeMetricsPolicyRegistry,
    );
    this.defeatController = new DefeatController(
      () => this.defeatOutput.current,
      this.defeatNavigator,
    );
    const remoteGameIdMap: Record<string, string> = {};
    for (const desc of descriptors) {
      if (desc.remoteGameId) {
        remoteGameIdMap[desc.id] = desc.remoteGameId;
      }
    }
    const progressRepository = httpClient
      ? new HttpProgressRepository({ httpClient, remoteGameIdMap })
      : undefined;
    this.progressRepository = progressRepository;
    const linesController = new HexaLinesGameController({
      output: this.gamePlayOutput,
      catalog: this.modeRegistry,
      progressRepository,
      onExitHome: () => options.onExitGameToHome?.(),
      onBestScoreUpdated: (gameId, bestScore) => {
        const prev = this.sessionBestScores.get(gameId) ?? 0;
        if (bestScore > prev) {
          this.sessionBestScores.set(gameId, bestScore);
        }
      },
      onMatchCompleted: (summary) => {
        const list = this.matchHistoryByGameId.get(summary.gameId) ?? [];
        this.matchHistoryByGameId.set(summary.gameId, [summary, ...list].slice(0, 20));
      },
    });
    this.gamePlayController = linesController;
    this.gamePieceActions = linesController;
    const relicController = new HexaRelicGameController({
      output: this.roguelikeOutput,
      catalog: this.modeRegistry,
      onExitHome: () => options.onExitGameToHome?.(),
      onBestScoreUpdated: (gameId, bestScore) => {
        const prev = this.sessionBestScores.get(gameId) ?? 0;
        if (bestScore > prev) {
          this.sessionBestScores.set(gameId, bestScore);
        }
      },
    });
    this.roguelikeController = relicController;
    this.roguelikeActionsController = relicController;
    this.roguelikeShopController = relicController;
    this.pauseState = new PauseStateHolder({
      isOpen: false,
      gameId: descriptors[0]?.id ?? 'lines',
      levelNumber: null,
      canOpenSettings: options.canOpenSettingsFromPause ?? true,
      pendingConfirmation: null,
    });
    this.pauseNavigator = options.pauseNavigator ?? NOOP_PAUSE_NAVIGATOR;
    this.pausePresenter = new PausePresenter(this.pauseOutput, this.modeRegistry);
    this.pauseController = new PauseController(
      this.pauseState,
      this.pausePresenter,
      this.pauseNavigator,
    );
    this.textCatalog = textCatalog;
  }

  public initializeHome(
    state: ScreenLoadState = 'NORMAL',
    isPointsAvailable = true,
  ): void {
    this.homePresenter.present({
      selectedModeId: this.homeSelectionPreference.load(),
      state,
      isPointsAvailable,
    });
  }

  public initializeSettings(origin: SettingsEntryOrigin = 'HOME'): void {
    const audio = this.audioSettingsPreference.load();
    this.settingsState.update({
      origin,
      musicEnabled: audio.musicEnabled,
      sfxEnabled: audio.sfxEnabled,
      isDarkMode: this.themeController.getMode() === 'dark',
      activeLocale: this.localeController.getLocale(),
      isLogoutConfirmOpen: false,
      errorKey: null,
    });
    this.settingsPresenter.present(this.settingsState.getSnapshot());
  }

  public initializeAuth(
    mode: AuthScreenMode = 'LOGIN',
    origin: AuthEntryOrigin = 'HOME',
  ): void {
    this.authPresenter.present(this.authState.reset(mode, origin));
  }

  public initializeLevelSelection(gameId: GameId): void {
    this.levelSelectionController.load(gameId);
  }

  public previewVictorySample(gameId: GameId): boolean {
    const sample = this.outcomeFixtureProvider.getVictorySample(gameId);
    if (!sample) return false;
    this.victoryPresenter.present(sample);
    return true;
  }

  public previewDefeatSample(gameId: GameId): boolean {
    const sample = this.outcomeFixtureProvider.getDefeatSample(gameId);
    if (!sample) return false;
    this.defeatPresenter.present(sample);
    return true;
  }

  public initializeGame(gameId: GameId): void {
    void this.gamePlayController.start(gameId);
  }

  public initializeRoguelike(gameId: GameId): void {
    this.roguelikeController.startRun(gameId);
  }

  public async loadPointsSummary(): Promise<
    readonly {
      readonly gameId: GameId;
      readonly nameKey: string;
      readonly accentColor: string;
      readonly bestScore: number;
      readonly completedLevels: number;
      readonly totalLevels: number | null;
      readonly history: readonly MatchCompletedSummary[];
    }[]
  > {
    const modes = this.modeRegistry.findAll();
    const results = await Promise.all(
      modes.map(async (mode) => {
        let bestScore = this.sessionBestScores.get(mode.id) ?? 0;
        let completedLevels = 0;
        if (this.progressRepository && this.sessionReader.getSnapshot().isAuthenticated) {
          try {
            const remote = await this.progressRepository.findByVariant(mode.id);
            if (remote) {
              bestScore = Math.max(bestScore, remote.bestScore);
              completedLevels = remote.completedCount;
            }
          } catch {
            // Keep local session best score on network error.
          }
        }
        return {
          gameId: mode.id,
          nameKey: mode.nameKey,
          accentColor: mode.accentColor,
          bestScore,
          completedLevels,
          totalLevels: mode.totalLevels ?? null,
          history: this.matchHistoryByGameId.get(mode.id) ?? [],
        };
      }),
    );
    return results;
  }
}
