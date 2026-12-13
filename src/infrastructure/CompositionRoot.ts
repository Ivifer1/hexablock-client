import { HttpOnlineMatchGateway } from '../adapters/http/HttpOnlineMatchGateway';
import { OnlineReplayStore } from '../adapters/persistence/online/OnlineReplayStore';
import { OnlineSortMatchController } from '../adapters/presentation/OnlineSortMatchController';
import type { IOnlineMatchController } from '../application/ports/online/match';
import backendConfig from './config/backend.json';
import { StaticAssetResolver } from '../adapters/assets';
import {
  AudioCatalog,
  AudioManager,
  CompositeGameEventSoundPolicy,
  FitEventSoundPolicy,
  GameAudioEventListener,
  GameEventSoundMapPolicy,
  MapScreenMusicPolicy,
  MergeEventSoundPolicy,
  MusicChannel,
  RelicEventSoundPolicy,
  SilentAudioOutputDriver,
  SortEventSoundPolicy,
  SoundEffectChannel,
  TieredLineClearSoundPolicy,
  type IScreenMusicPolicy,
} from '../adapters/audio';
import {
  DEFAULT_NATIVE_MUSIC_CATALOG,
  DEFAULT_NATIVE_SFX_CATALOG,
  DEFAULT_SYNTH_MUSIC_CATALOG,
  DEFAULT_SYNTH_SFX_CATALOG,
  EXTENDED_MUSIC_TRACKS,
  ExpoAudioOutputDriver,
  UI_SOUND_EFFECTS,
  WebAudioSynthDriver,
  hasWebAudioSupport,
  isTestRuntime,
} from './audio';
import { GameModeRegistry } from '../adapters/GameModeRegistry';
import {
  HttpAuthGateway,
  HttpBackendStatusAdapter,
  HttpClient,
  HttpFriendsGateway,
  HttpLeaderboardGateway,
  HttpProgressRepository,
  HttpVariantLevelSource,
  InMemoryLevelIdRegistry,
  InMemoryTokenStore,
  LocalFitLevelSource,
  LocalSortLevelSource,
  PersistentTokenStore,
  mapRemoteFitLevel,
  mapRemoteSortLevel,
  type HttpFetch,
  type ITokenStore,
} from '../adapters/http';
import { LoadLeaderboardUseCase } from '../application/use-cases/load-leaderboard.use-case';
import { ManageFriendsUseCase } from '../application/use-cases/manage-friends.use-case';
import { SubmitGameScoreUseCase } from '../application/use-cases/submit-game-score.use-case';
import { StaticLocaleCatalog, StaticTextCatalog } from '../adapters/i18n';
import {
  HybridProgressRepository,
  InMemoryKeyValueStorage,
  LocalProgressRepository,
  SessionScopedKeyValueStorage,
  PersistentAudioSettingsPreference,
  PersistentHomeSelectionPreference,
  PersistentLocalePreference,
  PersistentMatchHistoryStore,
  PersistentThemePreference,
  resolveSessionScope,
} from '../adapters/persistence';
import {
  LoggerErrorReporterAdapter,
  StructuredLoggerAdapter,
  SystemClockAdapter,
} from '../adapters/system';
import {
  AuthOutputStore,
  DefeatOutputStore,
  FitPlayOutputStore,
  GameControlsOutputStore,
  GameHudOutputStore,
  GamePlayOutputStore,
  HomeOutputStore,
  LevelSelectionOutputStore,
  MergePlayOutputStore,
  PauseOutputStore,
  RoguelikeOutputStore,
  SettingsOutputStore,
  SortPlayOutputStore,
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
  HexaFitGameController,
  HexaLinesGameController,
  HexaRelicGameController,
  HexaMergeGameController,
  HexaSortGameController,
  HomeController,
  type MatchCompletedSummary,
  HomePresenter,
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
import {
  StandardUseCaseAspectPipeline,
  type IUseCaseAspectPipeline,
} from '../application/aspects';
import type { GameModeDescriptor } from '../application/modes';
import {
  STANDARD_MUSIC_TRACKS,
  STANDARD_SOUND_EFFECTS,
  type IAssetResolver,
  type IAudioAssetCatalog,
  type IAudioEnginePort,
  type IAudioOutputDriver,
  type IAudioSettingsPreference,
  type IAuthActionController,
  type IAuthFormController,
  type IAuthGatewayPort,
  type IAuthMockModeController,
  type IAuthNavigationPort,
  type IAuthValidationPolicy,
  type IBackendStatusPort,
  type IClockPort,
  type IDefeatController,
  type IDefeatNavigationPort,
  type IErrorReporterPort,
  type IFitHistoryController,
  type IFitMoveActionsController,
  type IFitSessionController,
  type IGameAudioEventListener,
  type IGameEventSoundPolicy,
  type IGameModeRegistry,
  type IGamePieceActionsController,
  type IGamePlayController,
  type IHomeController,
  type IMergeGamePlayController,
  type IHomeNavigationPort,
  type IHomeProgressProvider,
  type IHomeSelectionPreference,
  type HomeSessionSnapshot,
  type IHomeSessionReader,
  type IKeyValueStoragePort,
  type ILevelCatalogProvider,
  type ILevelSelectionController,
  type ILevelSelectionNavigationPort,
  type ILocaleCatalog,
  type ILocaleController,
  type ILocalePreference,
  type ILoggerPort,
  type IMusicPlayer,
  type IOutcomeFixtureProvider,
  type IOutcomeMetricsPolicy,
  type IOutcomeMetricsPolicyRegistry,
  type IPauseController,
  type IPauseNavigationPort,
  type IProgressRepository,
  type IRoguelikeActionsController,
  type IRoguelikeController,
  type IRoguelikePackController,
  type IRoguelikeShopController,
  type ISessionActionsPort,
  type ISessionResettable,
  type ISettingsAccountController,
  type ISettingsNavigationPort,
  type ISettingsPreferencesController,
  type ISoundEffectPlayer,
  type ISortMoveActionsController,
  type ISortSessionController,
  type ITextCatalog,
  type IThemeController,
  type IThemePreference,
  type ITokenStoragePort,
  type IFriendsGateway,
  type ILeaderboardGateway,
  type IUseCase,
  type IVictoryController,
  type IVictoryNavigationPort,
  type LocaleCode,
  type ThemeMode,
} from '../application/ports';
import { LINES_EVENT_TYPES } from '../domain/variants/hexa-lines';
import type {
  AuthEntryOrigin,
  AuthScreenMode,
  FitPlayViewDTO,
  GameId,
  LeaderboardQueryInput,
  LeaderboardViewDTO,
  LevelSelectionItemDTO,
  ScoreSubmissionInput,
  ScreenLoadState,
  SettingsEntryOrigin,
  SortPlayViewDTO,
} from '../application/dtos';
import {
  HexCellShapeStrategy,
  type ICellGeometryShapeStrategy,
} from './board';
import type { IHomePreview } from './home-previews';
import type { GameModeRegistration } from './homeModeRegistrations';
import { APP_TEXT_CATALOG, DEFAULT_LOCALES } from './i18n/settingsTranslations';
import type { ModeIconComponent } from './mode-icons';
import { AsyncStorageKeyValueStore, ExpoTokenStorage } from './storage';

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
  readonly audioOutputDriver?: IAudioOutputDriver;
  readonly audioCatalog?: IAudioAssetCatalog;
  readonly screenMusicPolicy?: IScreenMusicPolicy;
  readonly gameEventSoundPolicies?: readonly IGameEventSoundPolicy[];
  readonly audioEngine?: IAudioEnginePort;
  readonly localeCatalog?: ILocaleCatalog;
  readonly localePreference?: ILocalePreference;
  readonly localeController?: ILocaleController;
  readonly initialLocale?: LocaleCode;
  readonly appVersion?: string | null;
  readonly isAccountSectionEnabled?: boolean;
  readonly apiBaseUrl?: string;
  readonly fetchFn?: HttpFetch;
  readonly backendStatusPort?: IBackendStatusPort;
  readonly tokenStorage?: ITokenStoragePort;
  readonly keyValueStorage?: IKeyValueStoragePort;
  readonly logger?: ILoggerPort;
  readonly clock?: IClockPort;
  readonly errorReporter?: IErrorReporterPort;
  readonly aspectPipeline?: IUseCaseAspectPipeline;
  readonly leaderboardGateway?: ILeaderboardGateway;
  readonly friendsGateway?: IFriendsGateway;
  readonly cellShapeStrategy?: ICellGeometryShapeStrategy;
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
  public readonly cellShapeStrategy: ICellGeometryShapeStrategy;
  public readonly createOnlineSort?: () => IOnlineMatchController;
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
  public readonly mergePlayOutput: MergePlayOutputStore;
  public readonly sortPlayOutput: SortPlayOutputStore;
  public readonly fitPlayOutput: FitPlayOutputStore;
  public readonly levelSelectionOutput: LevelSelectionOutputStore;
  public readonly victoryOutput: VictoryOutputStore;
  public readonly defeatOutput: DefeatOutputStore;
  public readonly pauseOutput: PauseOutputStore;
  public readonly homeSelectionPreference: IHomeSelectionPreference;
  public readonly progressProvider: IHomeProgressProvider;
  public readonly sessionReader: IHomeSessionReader;
  public readonly sessionActions: ISessionActionsPort;
  public readonly backendStatusPort: IBackendStatusPort;
  public readonly themePreference: IThemePreference;
  public readonly themeController: IThemeController;
  public readonly audioSettingsPreference: IAudioSettingsPreference;
  public readonly audioCatalog: IAudioAssetCatalog;
  public readonly soundEffectPlayer: ISoundEffectPlayer;
  public readonly musicPlayer: IMusicPlayer;
  public readonly screenMusicPolicy: IScreenMusicPolicy;
  public readonly gameAudioListener: IGameAudioEventListener;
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
  public readonly roguelikePackController: IRoguelikePackController;
  public readonly mergeGamePlayController: IMergeGamePlayController;
  public readonly sortSessionController: ISortSessionController;
  public readonly sortMoveActions: ISortMoveActionsController;
  public readonly fitSessionController: IFitSessionController;
  public readonly fitMoveActions: IFitMoveActionsController;
  public readonly fitHistoryController: IFitHistoryController;
  public readonly pauseNavigator: IPauseNavigationPort;
  public readonly pausePresenter: IPausePresenter;
  public readonly pauseController: IPauseController;
  public readonly textCatalog: ITextCatalog;
  public readonly logger: ILoggerPort;
  public readonly clock: IClockPort;
  public readonly errorReporter: IErrorReporterPort;
  public readonly aspectPipeline: IUseCaseAspectPipeline;
  public readonly loadLeaderboardUseCase: IUseCase<LeaderboardQueryInput, LeaderboardViewDTO>;
  public readonly submitGameScoreUseCase: IUseCase<ScoreSubmissionInput, void>;
  public readonly manageFriendsUseCase: ManageFriendsUseCase;

  private readonly settingsState: SettingsStateHolder;
  private readonly authState: AuthStateHolder;
  private readonly levelSelectionState: LevelSelectionStateHolder;
  private readonly sessionBestScores = new Map<GameId, number>();
  private readonly sessionCompletedLevels = new Map<GameId, number>();
  private readonly matchHistoryStore: PersistentMatchHistoryStore;
  private readonly localProgressRepository: LocalProgressRepository;
  private readonly progressRepository: IProgressRepository;
  private readonly sessionProgressStorage: SessionScopedKeyValueStorage;
  private readonly keyValueStorage: IKeyValueStoragePort;
  private readonly persistentAudioPreference?: PersistentAudioSettingsPreference;
  private readonly persistentLocalePreference?: PersistentLocalePreference;
  private readonly persistentThemePreference?: PersistentThemePreference;
  private readonly persistentHomeSelectionPreference?: PersistentHomeSelectionPreference;
  private readonly liveAuthGateway?: HttpAuthGateway;
  private readonly pauseState: PauseStateHolder;
  private readonly sessionResettables: readonly ISessionResettable[];
  private sessionEpoch = 0;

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
    // Single configuration point to swap board cell geometry (Hex <-> Circle) across all 5 games.
    this.cellShapeStrategy = options.cellShapeStrategy ?? new HexCellShapeStrategy();
    this.logger = options.logger ?? new StructuredLoggerAdapter();
    this.clock = options.clock ?? new SystemClockAdapter();
    this.errorReporter =
      options.errorReporter ?? new LoggerErrorReporterAdapter(this.logger);
    this.aspectPipeline =
      options.aspectPipeline ??
      new StandardUseCaseAspectPipeline({
        logger: this.logger,
        clock: this.clock,
        errorReporter: this.errorReporter,
      });
    this.modeIconResolver = new StaticAssetResolver(iconEntries);
    this.previewAssetResolver = new StaticAssetResolver(previewEntries);
    this.homeOutput = new HomeOutputStore();
    this.settingsOutput = new SettingsOutputStore();
    this.authOutput = new AuthOutputStore();
    this.hudOutput = new GameHudOutputStore();
    this.controlsOutput = new GameControlsOutputStore();
    this.gamePlayOutput = new GamePlayOutputStore();
    this.roguelikeOutput = new RoguelikeOutputStore();
    this.mergePlayOutput = new MergePlayOutputStore();
    this.sortPlayOutput = new SortPlayOutputStore();
    this.fitPlayOutput = new FitPlayOutputStore();
    this.levelSelectionOutput = new LevelSelectionOutputStore();
    this.victoryOutput = new VictoryOutputStore();
    this.defeatOutput = new DefeatOutputStore();
    this.pauseOutput = new PauseOutputStore();
    const defaultSessionReader = new InMemoryHomeSessionReader();
    this.sessionReader = options.sessionReader ?? defaultSessionReader;
    const resolveCurrentSessionScope = () =>
      resolveSessionScope(this.sessionReader.getSnapshot());
    this.keyValueStorage =
      options.keyValueStorage ??
      (isTestRuntime() ? new InMemoryKeyValueStorage() : new AsyncStorageKeyValueStore());
    this.sessionProgressStorage = new SessionScopedKeyValueStorage(
      this.keyValueStorage,
      () => true,
    );
    this.matchHistoryStore = new PersistentMatchHistoryStore(
      this.sessionProgressStorage,
      undefined,
      resolveCurrentSessionScope,
    );
    this.persistentHomeSelectionPreference = new PersistentHomeSelectionPreference(
      this.keyValueStorage,
    );
    this.homeSelectionPreference = this.persistentHomeSelectionPreference;
    this.progressProvider =
      options.progressProvider ??
      new DefaultHomeProgressProvider({
        best: (descriptor) => {
          const best = this.sessionBestScores.get(descriptor.id) ?? 0;
          return best > 0 ? { kind: 'BEST', value: best } : { kind: 'NONE' };
        },
        levels: (descriptor) => ({
          kind: 'LEVELS',
          completed: this.sessionCompletedLevels.get(descriptor.id) ?? 0,
          total: descriptor.totalLevels ?? 0,
        }),
      });
    const tokenStorage = options.tokenStorage ?? (isTestRuntime() ? undefined : new ExpoTokenStorage());
    const tokenStore: ITokenStore = tokenStorage
      ? new PersistentTokenStore(tokenStorage)
      : new InMemoryTokenStore();
    const resolvedApiBaseUrl = (
      options.apiBaseUrl ??
      process.env.EXPO_PUBLIC_API_URL ??
      backendConfig.apiBaseUrl
    ).trim();
    const httpClient =
      resolvedApiBaseUrl.length > 0
        ? new HttpClient({
            baseUrl: resolvedApiBaseUrl,
            getToken: () => tokenStore.getToken(),
            fetchFn: options.fetchFn,
          })
        : undefined;
    const allowLiveStatusCheck = !isTestRuntime() || options.fetchFn !== undefined;
    this.backendStatusPort =
      options.backendStatusPort ??
      new HttpBackendStatusAdapter({
        baseUrl: allowLiveStatusCheck ? resolvedApiBaseUrl : '',
        httpClient: allowLiveStatusCheck ? httpClient : undefined,
      });
    const mutableSession = isMutableSessionReader(this.sessionReader)
      ? this.sessionReader
      : undefined;
    const mutableSessionReader =
      this.sessionReader instanceof InMemoryHomeSessionReader ? this.sessionReader : undefined;
    this.sessionActions =
      options.sessionActions ??
      new InMemorySessionActions(mutableSession, () => tokenStore.clear());
    this.persistentThemePreference = options.themePreference
      ? undefined
      : new PersistentThemePreference(this.keyValueStorage);
    this.themePreference =
      options.themePreference ?? this.persistentThemePreference ?? new InMemoryThemePreference();
    this.themeController =
      options.themeController ??
      new ThemeController(this.themePreference, options.initialThemeMode ?? 'light');
    this.persistentAudioPreference = options.audioSettingsPreference
      ? undefined
      : new PersistentAudioSettingsPreference(this.keyValueStorage);
    this.audioSettingsPreference =
      options.audioSettingsPreference ??
      this.persistentAudioPreference ??
      new InMemoryAudioSettingsPreference();
    const useWebAudio = hasWebAudioSupport();
    const useNativeAudio = !useWebAudio && !isTestRuntime();
    const nativeDriver = useNativeAudio ? new ExpoAudioOutputDriver() : null;
    if (nativeDriver) {
      nativeDriver.preloadEffects(Object.values(DEFAULT_NATIVE_SFX_CATALOG));
    }
    const audioDriver =
      options.audioOutputDriver ??
      (useWebAudio
        ? new WebAudioSynthDriver()
        : nativeDriver ?? new SilentAudioOutputDriver());
    this.audioCatalog =
      options.audioCatalog ??
      new AudioCatalog({
        sfx: useNativeAudio ? DEFAULT_NATIVE_SFX_CATALOG : DEFAULT_SYNTH_SFX_CATALOG,
        music: useNativeAudio ? DEFAULT_NATIVE_MUSIC_CATALOG : DEFAULT_SYNTH_MUSIC_CATALOG,
      });
    this.screenMusicPolicy =
      options.screenMusicPolicy ??
      new MapScreenMusicPolicy({
        routes: {
          HOME: STANDARD_MUSIC_TRACKS.MENU,
          SETTINGS: STANDARD_MUSIC_TRACKS.MENU,
          AUTH: STANDARD_MUSIC_TRACKS.MENU,
          LEVELS: STANDARD_MUSIC_TRACKS.MENU,
          POINTS: STANDARD_MUSIC_TRACKS.MENU,
          VICTORY: STANDARD_MUSIC_TRACKS.MENU,
          DEFEAT: STANDARD_MUSIC_TRACKS.MENU,
          GAME: STANDARD_MUSIC_TRACKS.GAMEPLAY,
          MERGE_GAME: STANDARD_MUSIC_TRACKS.GAMEPLAY,
          SORT_GAME: STANDARD_MUSIC_TRACKS.GAMEPLAY,
          FIT_GAME: STANDARD_MUSIC_TRACKS.GAMEPLAY,
          TEMP_MATCH: STANDARD_MUSIC_TRACKS.GAMEPLAY,
          ROGUELIKE: EXTENDED_MUSIC_TRACKS.RELIC,
        },
        fallbackTrackId: STANDARD_MUSIC_TRACKS.MENU,
      });
    const initialAudioSettings = this.audioSettingsPreference.load();
    const sfxChannel = new SoundEffectChannel({
      driver: audioDriver,
      catalog: this.audioCatalog,
      initialEnabled: initialAudioSettings.sfxEnabled,
    });
    const musicChannel = new MusicChannel({
      driver: audioDriver,
      catalog: this.audioCatalog,
      initialEnabled: initialAudioSettings.musicEnabled,
    });
    const audioManager = new AudioManager({ sfxChannel, musicChannel });
    this.soundEffectPlayer = audioManager;
    this.musicPlayer = audioManager;
    this.audioEngine = options.audioEngine ?? audioManager;

    const tieredLinesClearSoundPolicy = new TieredLineClearSoundPolicy({
      eventType: LINES_EVENT_TYPES.LINES_CLEARED,
      singleClearSoundId: STANDARD_SOUND_EFFECTS.CLEAR,
      comboSoundId: STANDARD_SOUND_EFFECTS.COMBO,
      superComboSoundId: UI_SOUND_EFFECTS.COMBO_SUPER,
      megaComboSoundId: UI_SOUND_EFFECTS.COMBO_MEGA,
    });
    const defaultLinesSoundPolicy = new GameEventSoundMapPolicy({
      [LINES_EVENT_TYPES.TRAY_REFILLED]: STANDARD_SOUND_EFFECTS.TRAY_REFILL,
    });
    const mergeSoundPolicy = new MergeEventSoundPolicy({
      singleMergeSoundId: STANDARD_SOUND_EFFECTS.CLEAR,
      comboSoundId: STANDARD_SOUND_EFFECTS.COMBO,
      superComboSoundId: UI_SOUND_EFFECTS.COMBO_SUPER,
      megaComboSoundId: UI_SOUND_EFFECTS.COMBO_MEGA,
      milestoneSoundId: STANDARD_SOUND_EFFECTS.VICTORY,
    });
    const sortSoundPolicy = new SortEventSoundPolicy({
      transferSoundId: STANDARD_SOUND_EFFECTS.PIECE_ROTATE,
      comboSoundId: STANDARD_SOUND_EFFECTS.COMBO,
      superComboSoundId: UI_SOUND_EFFECTS.COMBO_SUPER,
      megaComboSoundId: UI_SOUND_EFFECTS.COMBO_MEGA,
      clearSoundId: STANDARD_SOUND_EFFECTS.CLEAR,
    });
    const relicSoundPolicy = new RelicEventSoundPolicy({
      singleHandSoundId: STANDARD_SOUND_EFFECTS.CLEAR,
      comboHandSoundId: STANDARD_SOUND_EFFECTS.COMBO,
      roundClearedSoundId: STANDARD_SOUND_EFFECTS.VICTORY,
      powerUpSoundId: STANDARD_SOUND_EFFECTS.UI_CONFIRM,
      relicActionSoundId: STANDARD_SOUND_EFFECTS.UI_CONFIRM,
    });
    const fitSoundPolicy = new FitEventSoundPolicy({
      placeSoundId: STANDARD_SOUND_EFFECTS.PIECE_PLACE,
      rotateSoundId: STANDARD_SOUND_EFFECTS.PIECE_ROTATE,
      removeSoundId: UI_SOUND_EFFECTS.UI_TOGGLE,
      seamFitSoundId: STANDARD_SOUND_EFFECTS.CLEAR,
      halfMilestoneSoundId: STANDARD_SOUND_EFFECTS.COMBO,
      nearCompleteSoundId: UI_SOUND_EFFECTS.COMBO_SUPER,
      completeSoundId: STANDARD_SOUND_EFFECTS.VICTORY,
    });
    const compositeEventSoundPolicy = new CompositeGameEventSoundPolicy([
      tieredLinesClearSoundPolicy,
      defaultLinesSoundPolicy,
      mergeSoundPolicy,
      sortSoundPolicy,
      relicSoundPolicy,
      fitSoundPolicy,
      ...(options.gameEventSoundPolicies ?? []),
    ]);
    this.gameAudioListener = new GameAudioEventListener({
      sfxPlayer: this.soundEffectPlayer,
      eventSoundPolicy: compositeEventSoundPolicy,
    });
    this.localeCatalog = options.localeCatalog ?? new StaticLocaleCatalog(DEFAULT_LOCALES);
    this.persistentLocalePreference = options.localePreference
      ? undefined
      : new PersistentLocalePreference(this.keyValueStorage);
    this.localePreference =
      options.localePreference ??
      this.persistentLocalePreference ??
      new InMemoryLocalePreference();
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
      { backendStatusReader: this.backendStatusPort },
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
    const httpAuthGateway = httpClient
      ? new HttpAuthGateway({
          httpClient,
          tokenStore,
          sessionReader: mutableSessionReader,
        })
      : undefined;
    this.liveAuthGateway = httpAuthGateway;
    const liveAuthGateway: IAuthGatewayPort = httpAuthGateway ?? new NoopAuthGateway();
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
      this.authGateway,
    );
    this.authActionController = new AuthActionController({
      state: this.authState,
      validationPolicy: this.authValidationPolicy,
      gateway: this.authGateway,
      navigation: this.authNavigator,
      presenter: this.authPresenter,
    });
    this.levelSelectionState = new LevelSelectionStateHolder();
    const levelIdRegistry = new InMemoryLevelIdRegistry();
    const remoteGameIdMap: Record<string, string> = {};
    const levelBasedVariants = new Set<string>();
    const maxStarsByVariant: Record<string, number> = {};
    for (const desc of descriptors) {
      if (desc.remoteGameId) {
        remoteGameIdMap[desc.id] = desc.remoteGameId;
      }
      if (desc.entryKind === 'LEVELS') {
        levelBasedVariants.add(desc.id);
        maxStarsByVariant[desc.id] = desc.showsStars === false ? 0 : 3;
      }
    }
    const localProgressRepository = new LocalProgressRepository(
      this.sessionProgressStorage,
      undefined,
      resolveCurrentSessionScope,
    );
    this.localProgressRepository = localProgressRepository;
    const remoteProgressRepository = httpClient
      ? new HttpProgressRepository({
          httpClient,
          remoteGameIdMap,
          levelBasedVariants,
          maxStarsByVariant,
          levelIdRegistry,
        })
      : undefined;
    const progressRepository: IProgressRepository = new HybridProgressRepository(
      localProgressRepository,
      remoteProgressRepository,
      {
        canSyncRemote: () => this.sessionReader.getSnapshot().isAuthenticated,
        getScope: resolveCurrentSessionScope,
      },
    );
    this.progressRepository = progressRepository;
    const leaderboardGateway: ILeaderboardGateway =
      options.leaderboardGateway ??
      (httpClient
        ? new HttpLeaderboardGateway(httpClient)
        : {
            fetchLeaderboard: async () => [],
            submitScore: async () => undefined,
          });
    const friendsGateway: IFriendsGateway =
      options.friendsGateway ??
      (httpClient
        ? new HttpFriendsGateway(httpClient)
        : {
            listFriends: async () => ({
              ok: true,
              data: { friends: [], incomingRequests: [], outgoingRequests: [] },
            }),
            sendInvitation: async () => ({
              ok: false,
              code: 'NETWORK_ERROR',
              message: 'Offline mode',
            }),
            acceptInvitation: async () => ({
              ok: false,
              code: 'NETWORK_ERROR',
              message: 'Offline mode',
            }),
            declineInvitation: async () => ({
              ok: false,
              code: 'NETWORK_ERROR',
              message: 'Offline mode',
            }),
            removeFriend: async () => ({
              ok: false,
              code: 'NETWORK_ERROR',
              message: 'Offline mode',
            }),
          });
    this.loadLeaderboardUseCase = this.aspectPipeline.decorate(
      new LoadLeaderboardUseCase(this.modeRegistry, leaderboardGateway),
      'LoadLeaderboard',
    );
    this.submitGameScoreUseCase = this.aspectPipeline.decorate(
      new SubmitGameScoreUseCase(this.modeRegistry, leaderboardGateway),
      'SubmitGameScore',
    );
    this.manageFriendsUseCase = new ManageFriendsUseCase(friendsGateway);
    const submitScoreIfSignedIn = (
      gameId: GameId,
      score: number,
      levelId?: string,
    ) => {
      if (!this.sessionReader.getSnapshot().isAuthenticated || score <= 0) {
        return;
      }
      void this.submitGameScoreUseCase
        .execute({ gameId, score, ...(levelId ? { levelId } : {}) })
        .catch(() => undefined);
    };
    this.levelCatalogProvider =
      options.levelCatalogProvider ??
      new DefaultLevelCatalogProvider(
        options.levelSelectionFixtures,
        false,
        progressRepository,
      );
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
    const linesController = new HexaLinesGameController({
      output: this.gamePlayOutput,
      catalog: this.modeRegistry,
      progressRepository,
      audioListener: this.gameAudioListener,
      sfxPlayer: this.soundEffectPlayer,
      aspectPipeline: this.aspectPipeline,
      clock: this.clock,
      onExitHome: () => options.onExitGameToHome?.(),
      onBestScoreUpdated: (gameId, bestScore) => {
        const prev = this.sessionBestScores.get(gameId) ?? 0;
        if (bestScore > prev) {
          this.sessionBestScores.set(gameId, bestScore);
        }
        submitScoreIfSignedIn(gameId, bestScore);
      },
      onMatchCompleted: (summary) => {
        this.matchHistoryStore.record(summary);
        submitScoreIfSignedIn(summary.gameId, summary.score);
      },
    });
    this.gamePlayController = linesController;
    this.gamePieceActions = linesController;
    const relicController = new HexaRelicGameController({
      output: this.roguelikeOutput,
      catalog: this.modeRegistry,
      progressRepository,
      audioListener: this.gameAudioListener,
      sfxPlayer: this.soundEffectPlayer,
      aspectPipeline: this.aspectPipeline,
      onExitHome: () => options.onExitGameToHome?.(),
      onBestScoreUpdated: (gameId, bestScore) => {
        const prev = this.sessionBestScores.get(gameId) ?? 0;
        if (bestScore > prev) {
          this.sessionBestScores.set(gameId, bestScore);
        }
        submitScoreIfSignedIn(gameId, bestScore);
      },
    });
    this.roguelikeController = relicController;
    this.roguelikeActionsController = relicController;
    this.roguelikeShopController = relicController;
    this.roguelikePackController = relicController;
    const mergeController = new HexaMergeGameController({
      output: this.mergePlayOutput,
      catalog: this.modeRegistry,
      progressRepository,
      audioListener: this.gameAudioListener,
      sfxPlayer: this.soundEffectPlayer,
      aspectPipeline: this.aspectPipeline,
      clock: this.clock,
      onExitHome: () => options.onExitGameToHome?.(),
      onBestScoreUpdated: (gameId, bestScore) => {
        const prev = this.sessionBestScores.get(gameId) ?? 0;
        if (bestScore > prev) {
          this.sessionBestScores.set(gameId, bestScore);
        }
        submitScoreIfSignedIn(gameId, bestScore);
      },
      onMatchCompleted: (summary) => {
        this.matchHistoryStore.record(summary);
        submitScoreIfSignedIn(summary.gameId, summary.score);
      },
    });
    this.mergeGamePlayController = mergeController;
    const localSortLevelSource = new LocalSortLevelSource();
    const sortRemoteGameId = remoteGameIdMap.sort ?? 'hexa-sort';
    const sortLevelSource = httpClient
      ? new HttpVariantLevelSource({
          httpClient,
          variantId: 'sort',
          remoteGameId: sortRemoteGameId,
          mapRemoteLevel: mapRemoteSortLevel,
          fallback: localSortLevelSource,
          levelIdRegistry,
        })
      : localSortLevelSource;
    if (httpClient) {
      // Reopening a result creates a new controller, but not a new player session.
      const rankedMatches = new WeakMap<HomeSessionSnapshot, Set<string>>();
      this.createOnlineSort = () => {
        const token = tokenStore.getToken();
        const session = this.sessionReader.getSnapshot();
        const submitted = rankedMatches.get(session) ?? new Set<string>();
        rankedMatches.set(session, submitted);
        return new OnlineSortMatchController({
          gateway: new HttpOnlineMatchGateway(httpClient, sortRemoteGameId),
          checkpoint: new OnlineReplayStore(this.keyValueStorage),
          clock: this.clock,
          audioListener: this.gameAudioListener,
          sfxPlayer: this.soundEffectPlayer,
          animationStepDelayMs: 165,
          isCurrent: () => !!token && tokenStore.getToken() === token &&
            session.isAuthenticated && this.sessionReader.getSnapshot() === session,
          newId: newMatchId,
          onMatchCompleted: (matchId, score) => {
            if (submitted.has(matchId)) return;
            submitted.add(matchId);
            submitScoreIfSignedIn('sort', score);
          },
        });
      };
    }
    const sortController = new HexaSortGameController({
      output: this.sortPlayOutput,
      catalog: this.modeRegistry,
      levelSource: sortLevelSource,
      progressRepository,
      audioListener: this.gameAudioListener,
      sfxPlayer: this.soundEffectPlayer,
      aspectPipeline: this.aspectPipeline,
      clock: this.clock,
      onExitHome: () => options.onExitGameToHome?.(),
      onLevelCompleted: (summary) => {
        const prev = this.sessionBestScores.get(summary.gameId) ?? 0;
        if (summary.score > prev) {
          this.sessionBestScores.set(summary.gameId, summary.score);
        }
        const prevCompleted = this.sessionCompletedLevels.get(summary.gameId) ?? 0;
        if (summary.levelNumber > prevCompleted) {
          this.sessionCompletedLevels.set(summary.gameId, summary.levelNumber);
        }
        const remoteId = levelIdRegistry.resolveRemoteId(summary.gameId, summary.levelNumber);
        submitScoreIfSignedIn(summary.gameId, summary.score, remoteId);
        this.matchHistoryStore.record({
          gameId: summary.gameId,
          score: summary.score,
          moves: summary.moves,
          linesCleared: summary.goalsCompleted,
          maxStreak: 0,
          finishedAtIso: summary.finishedAtIso,
        });
      },
    });
    this.sortSessionController = sortController;
    this.sortMoveActions = sortController;
    const localFitLevelSource = new LocalFitLevelSource();
    const fitRemoteGameId = remoteGameIdMap.fit ?? 'hexa-fit';
    const fitLevelSource = httpClient
      ? new HttpVariantLevelSource({
          httpClient,
          variantId: 'fit',
          remoteGameId: fitRemoteGameId,
          mapRemoteLevel: mapRemoteFitLevel,
          fallback: localFitLevelSource,
          levelIdRegistry,
        })
      : localFitLevelSource;
    const fitController = new HexaFitGameController({
      output: this.fitPlayOutput,
      catalog: this.modeRegistry,
      levelSource: fitLevelSource,
      progressRepository,
      audioListener: this.gameAudioListener,
      sfxPlayer: this.soundEffectPlayer,
      aspectPipeline: this.aspectPipeline,
      clock: this.clock,
      onExitHome: () => options.onExitGameToHome?.(),
      onLevelCompleted: (summary) => {
        const prev = this.sessionBestScores.get(summary.gameId) ?? 0;
        if (summary.score > prev) {
          this.sessionBestScores.set(summary.gameId, summary.score);
        }
        const prevCompleted = this.sessionCompletedLevels.get(summary.gameId) ?? 0;
        if (summary.levelNumber > prevCompleted) {
          this.sessionCompletedLevels.set(summary.gameId, summary.levelNumber);
        }
        const remoteId = levelIdRegistry.resolveRemoteId(summary.gameId, summary.levelNumber);
        submitScoreIfSignedIn(summary.gameId, summary.score, remoteId);
        this.matchHistoryStore.record({
          gameId: summary.gameId,
          score: summary.score,
          moves: summary.moves,
          linesCleared: summary.stars,
          maxStreak: 0,
          finishedAtIso: summary.finishedAtIso,
        });
      },
    });
    this.fitSessionController = fitController;
    this.fitMoveActions = fitController;
    this.fitHistoryController = fitController;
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
    this.sessionResettables = [
      linesController,
      relicController,
      mergeController,
      sortController,
    ];
    mutableSessionReader?.subscribe((next, previous) => {
      this.handleSessionChanged(next, previous);
    });
  }

  private handleSessionChanged(
    next: HomeSessionSnapshot,
    previous: HomeSessionSnapshot,
  ): void {
    this.sessionEpoch += 1;
    this.sessionBestScores.clear();
    this.sessionCompletedLevels.clear();
    for (const resettable of this.sessionResettables) {
      resettable.resetSessionProgress();
    }
    this.sessionProgressStorage.clearEphemeral();
    this.matchHistoryStore.resetForActiveScope();

    const variantIds = this.modeRegistry.findAll().map((mode) => mode.id);
    if (previous.isAuthenticated) {
      const previousScope = resolveSessionScope(previous);
      void this.localProgressRepository.clearScope(previousScope, variantIds);
      void this.matchHistoryStore.clearScope(previousScope);
    }
    if (previous.isAuthenticated || next.isAuthenticated) {
      void this.localProgressRepository.clearLegacyUnscoped(variantIds);
      void this.matchHistoryStore.clearLegacyUnscoped();
    }

    if (this.homeOutput.current) {
      const { isPointsAvailable } = this.homeOutput.current;
      this.homePresenter.present({
        selectedModeId: this.homeSelectionPreference.load(),
        state: 'NORMAL',
        isPointsAvailable,
      });
      void this.hydrateHomeProgress(isPointsAvailable);
    }
    if (this.settingsOutput.current) {
      this.settingsPresenter.present(this.settingsState.getSnapshot());
    }
  }

  public async restorePreferences(): Promise<void> {
    const [audio, locale, themeMode] = await Promise.all([
      this.persistentAudioPreference?.hydrate(),
      this.persistentLocalePreference?.hydrate(),
      this.persistentThemePreference?.hydrate(),
      this.persistentHomeSelectionPreference?.hydrate(),
    ]);

    if (audio) {
      this.audioEngine.setMusicEnabled(audio.musicEnabled);
      this.audioEngine.setSfxEnabled(audio.sfxEnabled);
    }
    if (locale) {
      this.localeController.setLocale(locale);
    }
    if (themeMode) {
      this.themeController.setMode(themeMode);
    }

    const epoch = this.sessionEpoch;
    await this.matchHistoryStore.hydrate();
    if (epoch !== this.sessionEpoch) {
      return;
    }
    const modes = this.modeRegistry.findAll();
    await Promise.all(
      modes.map(async (mode) => {
        try {
          const stored = await this.progressRepository.findByVariant(mode.id);
          if (epoch !== this.sessionEpoch) return;
          this.sessionBestScores.set(mode.id, stored?.bestScore ?? 0);
          this.sessionCompletedLevels.set(mode.id, stored?.completedCount ?? 0);
        } catch {
          // Ignore storage read failures during hydration.
        }
      }),
    );
    if (epoch !== this.sessionEpoch) {
      return;
    }

    this.initializeHome();
    if (this.settingsOutput.current) {
      this.initializeSettings(this.settingsState.getSnapshot().origin);
    }
  }

  public async restoreSession(): Promise<boolean> {
    if (!this.liveAuthGateway) {
      return false;
    }
    const restored = await this.liveAuthGateway.restoreSession();
    if (restored) {
      this.initializeHome();
      if (this.settingsOutput.current) {
        this.settingsPresenter.present(this.settingsState.getSnapshot());
      }
    }
    return restored;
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
    if (state === 'NORMAL') {
      void this.hydrateHomeProgress(isPointsAvailable);
    }
    void this.refreshBackendStatus(state, isPointsAvailable);
  }

  private async refreshBackendStatus(
    state: ScreenLoadState,
    isPointsAvailable: boolean,
  ): Promise<void> {
    const previous = this.backendStatusPort.getStatus();
    const checkPromise = this.backendStatusPort.checkHealth();
    const whileChecking = this.backendStatusPort.getStatus();
    if (whileChecking !== previous) {
      this.homePresenter.present({
        selectedModeId: this.homeSelectionPreference.load(),
        state,
        isPointsAvailable,
      });
    }
    const next = await checkPromise;
    if (next !== whileChecking) {
      this.homePresenter.present({
        selectedModeId: this.homeSelectionPreference.load(),
        state,
        isPointsAvailable,
      });
    }
    if (next === 'ONLINE' && state === 'NORMAL') {
      void this.hydrateHomeProgress(isPointsAvailable);
    }
  }

  private async hydrateHomeProgress(isPointsAvailable: boolean): Promise<void> {
    if (!this.progressRepository) {
      return;
    }
    const epoch = this.sessionEpoch;
    await this.matchHistoryStore.hydrate();
    if (epoch !== this.sessionEpoch) {
      return;
    }
    const modes = this.modeRegistry.findAll();
    let changed = false;
    await Promise.all(
      modes.map(async (mode) => {
        try {
          const progress = await this.progressRepository.findByVariant(mode.id);
          if (epoch !== this.sessionEpoch) return;
          const nextBest = progress?.bestScore ?? 0;
          const prevBest = this.sessionBestScores.get(mode.id) ?? 0;
          if (nextBest !== prevBest) {
            this.sessionBestScores.set(mode.id, nextBest);
            changed = true;
          }
          const nextCompleted = progress?.completedCount ?? 0;
          const prevCompleted = this.sessionCompletedLevels.get(mode.id) ?? 0;
          if (nextCompleted !== prevCompleted) {
            this.sessionCompletedLevels.set(mode.id, nextCompleted);
            changed = true;
          }
        } catch {
          // Keep current local progress when offline.
        }
      }),
    );
    if (changed && epoch === this.sessionEpoch) {
      this.homePresenter.present({
        selectedModeId: this.homeSelectionPreference.load(),
        state: 'NORMAL',
        isPointsAvailable,
      });
    }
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

  public presentRoguelikeDefeat(view: {
    readonly gameId: GameId;
    readonly totalScore: number;
    readonly bestScore: number;
    readonly ante: number;
  }): void {
    this.defeatPresenter.present({
      gameId: view.gameId,
      title: { key: 'defeat.title_relic' },
      reasonLabel: { key: 'defeat.reason_relic' },
      score: view.totalScore,
      reason: 'NO_VALID_MOVES',
      completedGoals: null,
      totalGoals: null,
      bestScore: view.bestScore,
      isNewBest: view.totalScore > 0 && view.totalScore >= view.bestScore,
      secondaryStats: [
        {
          key: 'ante',
          icon: 'GRID',
          label: { key: 'relic.level_short' },
          value: view.ante,
          format: 'NUMBER',
        },
      ],
      tone: 'NEUTRAL',
      availableActions: ['RETRY', 'GO_HOME'],
    });
  }

  public initializeMergeGame(gameId: GameId): void {
    void this.mergeGamePlayController.start(gameId);
  }

  public presentMergeDefeat(view: {
    readonly gameId: GameId;
    readonly score: number;
    readonly bestScore: number;
    readonly isNewBest: boolean;
    readonly moveCount: number;
  }): void {
    this.defeatPresenter.present({
      gameId: view.gameId,
      title: { key: 'defeat.title_lines' },
      reasonLabel: { key: 'defeat.reason_merge' },
      score: view.score,
      reason: 'NO_VALID_MOVES',
      completedGoals: null,
      totalGoals: null,
      bestScore: view.bestScore,
      isNewBest: view.isNewBest,
      secondaryStats: [
        {
          key: 'moves',
          icon: 'GRID',
          label: { key: 'common.moves' },
          value: view.moveCount,
          format: 'NUMBER',
        },
      ],
      tone: 'NEUTRAL',
      availableActions: ['RETRY', 'GO_HOME'],
    });
  }

  public initializeSortLevel(levelNumber: number): void {
    this.sortSessionController.startLevel(levelNumber);
  }

  public initializeFitLevel(levelNumber: number): void {
    this.fitSessionController.startLevel(levelNumber);
  }

  public presentFitVictory(view: FitPlayViewDTO, elapsedSeconds = 0): void {
    const hasNextLevel = view.levelNumber < view.totalLevels;
    const bestScore = this.sessionBestScores.get(view.gameId) ?? 0;
    this.victoryPresenter.present({
      gameId: view.gameId,
      levelNumber: view.levelNumber,
      title: { key: 'victory.title_level' },
      score: view.score,
      result: {
        kind: 'LEVEL_STARS',
        stars: view.starsEarned ?? 1,
        maxStars: 3,
        moves: view.moveCount,
        elapsedSeconds,
      },
      isNewBest: view.score > 0 && view.score >= bestScore,
      hasNextLevel,
      canKeepPlaying: false,
      availableActions: hasNextLevel
        ? ['NEXT_LEVEL', 'REPLAY_LEVEL', 'GO_TO_LEVELS', 'GO_HOME']
        : ['REPLAY_LEVEL', 'GO_TO_LEVELS', 'GO_HOME'],
    });
  }

  public presentSortVictory(view: SortPlayViewDTO): void {
    const hasNextLevel = view.levelNumber < view.totalLevels;
    this.victoryPresenter.present({
      gameId: view.gameId,
      levelNumber: view.levelNumber,
      title: { key: 'victory.title_level' },
      score: view.score,
      result: {
        kind: 'OBJECTIVES',
        goalsCompleted: view.goalsCompleted,
        goalsTotal: view.goalTarget,
        score: view.score,
      },
      isNewBest: view.score > 0 && view.score >= view.bestScore,
      hasNextLevel,
      canKeepPlaying: false,
      availableActions: hasNextLevel
        ? ['NEXT_LEVEL', 'REPLAY_LEVEL', 'GO_TO_LEVELS', 'GO_HOME']
        : ['REPLAY_LEVEL', 'GO_TO_LEVELS', 'GO_HOME'],
    });
  }

  public presentSortDefeat(view: SortPlayViewDTO): void {
    this.defeatPresenter.present({
      gameId: view.gameId,
      levelNumber: view.levelNumber,
      title: { key: 'defeat.title_sort' },
      reasonLabel: { key: 'defeat.reason_sort' },
      score: view.score,
      reason: 'BOARD_FULL',
      completedGoals: view.goalsCompleted,
      totalGoals: view.goalTarget,
      bestScore: view.bestScore,
      isNewBest: false,
      tone: 'DEFEAT',
      availableActions: ['RETRY', 'GO_TO_LEVELS', 'GO_HOME'],
    });
  }

  public presentGameDefeat(view: {
    readonly gameId: GameId;
    readonly score: number;
    readonly bestScore: number;
    readonly isNewBest: boolean;
    readonly moveCount: number;
    readonly elapsedSeconds?: number;
  }): void {
    const secondaryStats: {
      readonly key: string;
      readonly icon: 'GRID' | 'TIME';
      readonly label: { readonly key: string };
      readonly value: number;
      readonly format: 'NUMBER' | 'DURATION_SHORT';
    }[] = [
      {
        key: 'moves',
        icon: 'GRID',
        label: { key: 'common.moves' },
        value: view.moveCount,
        format: 'NUMBER',
      },
    ];
    if (typeof view.elapsedSeconds === 'number') {
      secondaryStats.push({
        key: 'time',
        icon: 'TIME',
        label: { key: 'common.time' },
        value: view.elapsedSeconds,
        format: 'DURATION_SHORT',
      });
    }

    this.defeatPresenter.present({
      gameId: view.gameId,
      title: { key: 'defeat.title_lines' },
      reasonLabel: { key: 'defeat.reason_lines' },
      score: view.score,
      reason: 'NO_PIECE_FITS',
      completedGoals: null,
      totalGoals: null,
      bestScore: view.bestScore,
      isNewBest: view.isNewBest,
      secondaryStats,
      tone: 'NEUTRAL',
      availableActions: ['RETRY', 'GO_HOME'],
    });
  }

  public async loadPointsSummary(): Promise<
    readonly {
      readonly gameId: GameId;
      readonly nameKey: string;
      readonly iconKey: string;
      readonly accentColor: string;
      readonly bestScore: number;
      readonly completedLevels: number;
      readonly totalLevels: number | null;
      readonly history: readonly MatchCompletedSummary[];
    }[]
  > {
    const epoch = this.sessionEpoch;
    const isAuthenticated = this.sessionReader.getSnapshot().isAuthenticated;
    await this.matchHistoryStore.hydrate();
    if (epoch !== this.sessionEpoch) {
      return [];
    }
    const modes = this.modeRegistry.findAll();
    const results = await Promise.all(
      modes.map(async (mode) => {
        let bestScore = this.sessionBestScores.get(mode.id) ?? 0;
        let completedLevels = this.sessionCompletedLevels.get(mode.id) ?? 0;
        if (this.progressRepository) {
          try {
            const stored = await this.progressRepository.findByVariant(mode.id);
            if (epoch !== this.sessionEpoch) {
              return null;
            }
            if (stored) {
              bestScore = stored.bestScore;
              completedLevels = stored.completedCount;
            }
          } catch {
            // Keep local session best score on network error.
          }
          if (
            isAuthenticated &&
            epoch === this.sessionEpoch &&
            mode.progressDescriptor === 'best' &&
            bestScore > 0
          ) {
            void this.submitGameScoreUseCase
              .execute({ gameId: mode.id, score: bestScore })
              .catch(() => undefined);
          }
        }
        if (epoch !== this.sessionEpoch) {
          return null;
        }
        const sessionHistory = this.matchHistoryStore.getByGame(mode.id);
        const history: readonly MatchCompletedSummary[] =
          sessionHistory.length > 0
            ? sessionHistory
            : bestScore > 0 || completedLevels > 0
              ? [
                  {
                    gameId: mode.id,
                    score: bestScore,
                    moves: 0,
                    linesCleared: completedLevels,
                    maxStreak: 0,
                    finishedAtIso: new Date().toISOString(),
                  },
                ]
              : [];
        return {
          gameId: mode.id,
          nameKey: mode.nameKey,
          iconKey: mode.iconKey,
          accentColor: mode.accentColor,
          bestScore,
          completedLevels,
          totalLevels: mode.totalLevels ?? null,
          history,
        };
      }),
    );
    if (epoch !== this.sessionEpoch) {
      return [];
    }
    return results.filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }
}

// A retry identifier, never a credential: match access always requires participant authentication.
function newMatchId(): string {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, letter => {
    const digit = Math.floor(Math.random() * 16);
    return (letter === 'x' ? digit : (digit & 3) | 8).toString(16);
  });
}
