import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import type {
  IAuthNavigationPort,
  IDefeatNavigationPort,
  IHomeNavigationPort,
  ILevelSelectionNavigationPort,
  IPauseNavigationPort,
  ISettingsNavigationPort,
  IVictoryNavigationPort,
  ThemeMode,
} from '../application/ports';
import type {
  AuthEntryOrigin,
  AuthViewDTO,
  DefeatViewDTO,
  GameId,
  GamePlayViewDTO,
  HomeViewDTO,
  LevelNumber,
  LevelSelectionViewDTO,
  PauseViewDTO,
  RoguelikeViewDTO,
  SettingsEntryOrigin,
  SettingsViewDTO,
  VictoryViewDTO,
} from '../application/dtos';
import { AuthScreen } from './AuthScreen';
import { CompositionRoot } from './CompositionRoot';
import { DefeatScreen } from './DefeatScreen';
import { GamePlayScreen } from './GamePlayScreen';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from './homeModeRegistrations';
import { HomeScreen } from './HomeScreen';
import { useLocale } from './i18n/useLocale';
import { DEFAULT_LEVEL_SELECTION_FIXTURES } from './levelSelectionFixtures';
import { LevelSelectionScreen } from './LevelSelectionScreen';
import { DEFAULT_OUTCOME_FIXTURES } from './outcomeFixtures';
import { PointsScreen, type PointsEntryView } from './PointsScreen';
import { PauseOverlay } from './pause';
import { RoguelikeGameScreen } from './roguelike';
import { SettingsScreen } from './SettingsScreen';
import { TemporaryMatchScreen } from './TemporaryMatchScreen';
import { AppLoadingScreen } from './ui';
import { VictoryScreen } from './VictoryScreen';

type ActiveScreen =
  | 'HOME'
  | 'SETTINGS'
  | 'AUTH'
  | 'LEVELS'
  | 'TEMP_MATCH'
  | 'VICTORY'
  | 'DEFEAT'
  | 'GAME'
  | 'ROGUELIKE'
  | 'POINTS';

interface TempMatchContext {
  readonly gameId: GameId;
  readonly levelNumber: LevelNumber | null;
  readonly origin: 'HOME' | 'LEVELS';
}

const navigationHandlers: {
  settingsOrigin: SettingsEntryOrigin;
  onOpenSettings: (origin?: SettingsEntryOrigin) => void;
  onReturnFromSettings: () => void;
  onOpenAuth: (origin: AuthEntryOrigin) => void;
  onOpenLevels: (gameId: GameId) => void;
  onOpenTempMatch: (
    gameId: GameId,
    levelNumber: LevelNumber | null,
    origin: 'HOME' | 'LEVELS',
  ) => void;
  onAdvanceTempLevel: (gameId: GameId) => void;
  onReplayTempMatch: (gameId: GameId) => void;
  onOpenGame: (gameId: GameId) => void;
  onOpenRoguelike: (gameId: GameId) => void;
  onOpenPoints: () => void;
  onGoBackHome: () => void;
} = {
  settingsOrigin: 'HOME',
  onOpenSettings: () => undefined,
  onReturnFromSettings: () => undefined,
  onOpenAuth: () => undefined,
  onOpenLevels: () => undefined,
  onOpenTempMatch: () => undefined,
  onAdvanceTempLevel: () => undefined,
  onReplayTempMatch: () => undefined,
  onOpenGame: () => undefined,
  onOpenRoguelike: () => undefined,
  onOpenPoints: () => undefined,
  onGoBackHome: () => undefined,
};

const HOME_DESTINATION_HANDLERS: Readonly<
  Record<string, (targetGameId: GameId | null) => void>
> = {
  SETTINGS: () => navigationHandlers.onOpenSettings(),
  LOGIN: () => navigationHandlers.onOpenAuth('HOME'),
  RANKING: () => navigationHandlers.onOpenPoints(),
  LEVELS: (targetGameId) => {
    if (targetGameId) navigationHandlers.onOpenLevels(targetGameId);
  },
  DIRECT: (targetGameId) => {
    if (targetGameId) navigationHandlers.onOpenGame(targetGameId);
  },
  ROGUELIKE: (targetGameId) => {
    if (targetGameId) navigationHandlers.onOpenRoguelike(targetGameId);
  },
};

const homeNavigator: IHomeNavigationPort = {
  navigate: (destination, modeId) => {
    const targetGameId = modeId ?? compositionRoot.homeSelectionPreference.load();
    const handler = Object.prototype.hasOwnProperty.call(
      HOME_DESTINATION_HANDLERS,
      destination,
    )
      ? HOME_DESTINATION_HANDLERS[destination]
      : undefined;
    handler?.(targetGameId);
  },
};

const settingsNavigator: ISettingsNavigationPort = {
  goBack: () => {
    navigationHandlers.onReturnFromSettings();
  },
  openLogin: () => {
    navigationHandlers.onOpenAuth('SETTINGS');
  },
};

const authNavigator: IAuthNavigationPort = {
  returnToOrigin: (origin) => {
    if (origin === 'SETTINGS') {
      navigationHandlers.onOpenSettings(navigationHandlers.settingsOrigin);
      return;
    }
    navigationHandlers.onGoBackHome();
  },
  continueAsGuest: () => {
    navigationHandlers.onGoBackHome();
  },
};

const levelSelectionNavigator: ILevelSelectionNavigationPort = {
  openLevel: (gameId, levelNumber) => {
    navigationHandlers.onOpenTempMatch(gameId, levelNumber, 'LEVELS');
  },
  goBack: () => {
    navigationHandlers.onGoBackHome();
  },
};

const victoryNavigator: IVictoryNavigationPort = {
  nextLevel: (gameId) => {
    navigationHandlers.onAdvanceTempLevel(gameId);
  },
  replayLevel: (gameId) => {
    navigationHandlers.onReplayTempMatch(gameId);
  },
  newGame: (gameId) => {
    navigationHandlers.onOpenTempMatch(gameId, null, 'HOME');
  },
  keepPlaying: (gameId) => {
    navigationHandlers.onOpenTempMatch(gameId, null, 'HOME');
  },
  goToLevels: (gameId) => {
    navigationHandlers.onOpenLevels(gameId);
  },
  goHome: () => {
    navigationHandlers.onGoBackHome();
  },
};

const defeatNavigator: IDefeatNavigationPort = {
  retry: (gameId) => {
    navigationHandlers.onReplayTempMatch(gameId);
  },
  goToLevels: (gameId) => {
    navigationHandlers.onOpenLevels(gameId);
  },
  goHome: () => {
    navigationHandlers.onGoBackHome();
  },
};

const pauseNavigator: IPauseNavigationPort = {
  resume: () => undefined,
  restart: (gameId) => {
    navigationHandlers.onReplayTempMatch(gameId);
  },
  openSettings: () => {
    navigationHandlers.onOpenSettings('PAUSE');
  },
  exitToHome: () => {
    navigationHandlers.onGoBackHome();
  },
};

const initialThemeMode: ThemeMode =
  Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';

const compositionRoot = new CompositionRoot(
  DEFAULT_HOME_MODE_REGISTRATIONS,
  homeNavigator,
  undefined,
  {
    initialThemeMode,
    settingsNavigator,
    authNavigator,
    levelSelectionNavigator,
    levelSelectionFixtures: DEFAULT_LEVEL_SELECTION_FIXTURES,
    victoryNavigator,
    defeatNavigator,
    pauseNavigator,
    outcomeFixtures: DEFAULT_OUTCOME_FIXTURES,
    onExitGameToHome: () => navigationHandlers.onGoBackHome(),
  },
);
compositionRoot.initializeHome();

const BOOT_SPLASH_MS = 900;

export default function App() {
  const [isBooting, setIsBooting] = useState(true);
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('HOME');
  const [tempMatch, setTempMatch] = useState<TempMatchContext | null>(null);
  const [homeView, setHomeView] = useState<HomeViewDTO | null>(
    () => compositionRoot.homeOutput.current ?? null,
  );
  const [settingsView, setSettingsView] = useState<SettingsViewDTO | null>(
    () => compositionRoot.settingsOutput.current ?? null,
  );
  const [authView, setAuthView] = useState<AuthViewDTO | null>(
    () => compositionRoot.authOutput.current ?? null,
  );
  const [levelSelectionView, setLevelSelectionView] =
    useState<LevelSelectionViewDTO | null>(
      () => compositionRoot.levelSelectionOutput.current ?? null,
    );
  const [victoryView, setVictoryView] = useState<VictoryViewDTO | null>(
    () => compositionRoot.victoryOutput.current ?? null,
  );
  const [defeatView, setDefeatView] = useState<DefeatViewDTO | null>(
    () => compositionRoot.defeatOutput.current ?? null,
  );
  const [gamePlayView, setGamePlayView] = useState<GamePlayViewDTO | null>(
    () => compositionRoot.gamePlayOutput.current ?? null,
  );
  const [roguelikeView, setRoguelikeView] = useState<RoguelikeViewDTO | null>(
    () => compositionRoot.roguelikeOutput.current ?? null,
  );
  const [pointsEntries, setPointsEntries] = useState<readonly PointsEntryView[]>([]);
  const [pauseView, setPauseView] = useState<PauseViewDTO | null>(
    () => compositionRoot.pauseOutput.current ?? null,
  );
  const locale = useLocale(compositionRoot.localeController);

  useEffect(() => {
    const bootTimer = setTimeout(() => {
      setIsBooting(false);
    }, BOOT_SPLASH_MS);

    navigationHandlers.onOpenSettings = (origin: SettingsEntryOrigin = 'HOME') => {
      navigationHandlers.settingsOrigin = origin;
      compositionRoot.initializeSettings(origin);
      setActiveScreen('SETTINGS');
    };
    navigationHandlers.onReturnFromSettings = () => {
      if (navigationHandlers.settingsOrigin === 'PAUSE') {
        setActiveScreen('TEMP_MATCH');
        return;
      }
      navigationHandlers.onGoBackHome();
    };
    navigationHandlers.onOpenAuth = (origin) => {
      compositionRoot.initializeAuth('LOGIN', origin);
      setActiveScreen('AUTH');
    };
    navigationHandlers.onOpenLevels = (gameId) => {
      compositionRoot.initializeLevelSelection(gameId);
      setActiveScreen('LEVELS');
    };
    navigationHandlers.onOpenTempMatch = (gameId, levelNumber, origin) => {
      setTempMatch({ gameId, levelNumber, origin });
      setActiveScreen('TEMP_MATCH');
    };
    navigationHandlers.onAdvanceTempLevel = (gameId) => {
      setTempMatch((prev) => ({
        gameId,
        levelNumber: (prev?.levelNumber ?? 1) + 1,
        origin: 'LEVELS',
      }));
      setActiveScreen('TEMP_MATCH');
    };
    navigationHandlers.onReplayTempMatch = (gameId) => {
      setTempMatch((prev) =>
        prev && prev.gameId === gameId
          ? prev
          : { gameId, levelNumber: null, origin: 'HOME' },
      );
      setActiveScreen('TEMP_MATCH');
    };
    navigationHandlers.onOpenGame = (gameId) => {
      compositionRoot.initializeGame(gameId);
      setActiveScreen('GAME');
    };
    navigationHandlers.onOpenRoguelike = (gameId) => {
      compositionRoot.initializeRoguelike(gameId);
      setActiveScreen('ROGUELIKE');
    };
    navigationHandlers.onOpenPoints = () => {
      setActiveScreen('POINTS');
      void compositionRoot.loadPointsSummary().then(setPointsEntries);
    };
    navigationHandlers.onGoBackHome = () => {
      compositionRoot.initializeHome();
      setActiveScreen('HOME');
    };

    const unsubscribeHome = compositionRoot.homeOutput.subscribe(setHomeView);
    const unsubscribeSettings = compositionRoot.settingsOutput.subscribe(setSettingsView);
    const unsubscribeAuth = compositionRoot.authOutput.subscribe(setAuthView);
    const unsubscribeLevels =
      compositionRoot.levelSelectionOutput.subscribe(setLevelSelectionView);
    const unsubscribeVictory = compositionRoot.victoryOutput.subscribe(setVictoryView);
    const unsubscribeDefeat = compositionRoot.defeatOutput.subscribe(setDefeatView);
    const unsubscribeGame = compositionRoot.gamePlayOutput.subscribe(setGamePlayView);
    const unsubscribeRoguelike =
      compositionRoot.roguelikeOutput.subscribe(setRoguelikeView);
    const unsubscribePause = compositionRoot.pauseOutput.subscribe(setPauseView);
    return () => {
      clearTimeout(bootTimer);
      unsubscribeHome();
      unsubscribeSettings();
      unsubscribeAuth();
      unsubscribeLevels();
      unsubscribeVictory();
      unsubscribeDefeat();
      unsubscribeGame();
      unsubscribeRoguelike();
      unsubscribePause();
    };
  }, []);

  if (isBooting || !homeView) {
    return (
      <AppLoadingScreen
        title={compositionRoot.textCatalog.resolve('app.title', locale)}
        themeController={compositionRoot.themeController}
      />
    );
  }

  if (activeScreen === 'ROGUELIKE' && roguelikeView) {
    return (
      <RoguelikeGameScreen
        view={roguelikeView}
        controller={compositionRoot.roguelikeController}
        actionsController={compositionRoot.roguelikeActionsController}
        shopController={compositionRoot.roguelikeShopController}
        themeController={compositionRoot.themeController}
      />
    );
  }

  if (activeScreen === 'GAME' && gamePlayView) {
    return (
      <GamePlayScreen
        view={gamePlayView}
        controller={compositionRoot.gamePlayController}
        pieceActions={compositionRoot.gamePieceActions}
        textCatalog={compositionRoot.textCatalog}
        themeController={compositionRoot.themeController}
        locale={locale}
      />
    );
  }

  if (activeScreen === 'POINTS') {
    const session = compositionRoot.sessionReader.getSnapshot();
    return (
      <PointsScreen
        displayName={session.displayName}
        isAuthenticated={session.isAuthenticated}
        entries={pointsEntries}
        textCatalog={compositionRoot.textCatalog}
        themeController={compositionRoot.themeController}
        locale={locale}
        onBackHome={() => navigationHandlers.onGoBackHome()}
        onOpenSettings={() => navigationHandlers.onOpenSettings()}
        onOpenAuth={() => navigationHandlers.onOpenAuth('HOME')}
      />
    );
  }

  if (activeScreen === 'VICTORY' && victoryView) {
    return (
      <VictoryScreen
        view={victoryView}
        controller={compositionRoot.victoryController}
        textCatalog={compositionRoot.textCatalog}
        themeController={compositionRoot.themeController}
        locale={locale}
      />
    );
  }

  if (activeScreen === 'DEFEAT' && defeatView) {
    return (
      <DefeatScreen
        view={defeatView}
        controller={compositionRoot.defeatController}
        textCatalog={compositionRoot.textCatalog}
        themeController={compositionRoot.themeController}
        locale={locale}
      />
    );
  }

  if (activeScreen === 'TEMP_MATCH' && tempMatch) {
    const descriptor = compositionRoot.modeRegistry.findById(tempMatch.gameId);
    const gameTitle = descriptor
      ? compositionRoot.textCatalog.resolve(descriptor.nameKey, locale)
      : tempMatch.gameId;
    const canPreviewVictory =
      compositionRoot.outcomeFixtureProvider.getVictorySample(tempMatch.gameId) !== null;
    const canPreviewDefeat =
      compositionRoot.outcomeFixtureProvider.getDefeatSample(tempMatch.gameId) !== null;

    return (
      <>
        <TemporaryMatchScreen
          gameTitle={gameTitle}
          levelNumber={tempMatch.levelNumber}
          accentColor={descriptor?.accentColor}
          canPreviewVictory={canPreviewVictory}
          canPreviewDefeat={canPreviewDefeat}
          onPreviewVictory={() => {
            if (compositionRoot.previewVictorySample(tempMatch.gameId)) {
              setActiveScreen('VICTORY');
            }
          }}
          onPreviewDefeat={() => {
            if (compositionRoot.previewDefeatSample(tempMatch.gameId)) {
              setActiveScreen('DEFEAT');
            }
          }}
          onPause={() => {
            compositionRoot.pauseController.open(
              tempMatch.gameId,
              tempMatch.levelNumber,
            );
          }}
          onBack={() => {
            if (tempMatch.origin === 'LEVELS') {
              navigationHandlers.onOpenLevels(tempMatch.gameId);
              return;
            }
            navigationHandlers.onGoBackHome();
          }}
          textCatalog={compositionRoot.textCatalog}
          themeController={compositionRoot.themeController}
          locale={locale}
        />
        <PauseOverlay
          view={pauseView}
          controller={compositionRoot.pauseController}
          textCatalog={compositionRoot.textCatalog}
          themeController={compositionRoot.themeController}
          locale={locale}
        />
      </>
    );
  }

  if (activeScreen === 'LEVELS' && levelSelectionView) {
    return (
      <LevelSelectionScreen
        view={levelSelectionView}
        controller={compositionRoot.levelSelectionController}
        textCatalog={compositionRoot.textCatalog}
        themeController={compositionRoot.themeController}
        locale={locale}
      />
    );
  }

  if (activeScreen === 'AUTH' && authView) {
    return (
      <AuthScreen
        view={authView}
        formController={compositionRoot.authFormController}
        actionController={compositionRoot.authActionController}
        textCatalog={compositionRoot.textCatalog}
        themeController={compositionRoot.themeController}
        locale={locale}
        mockModeController={compositionRoot.authMockModeController}
      />
    );
  }

  if (activeScreen === 'SETTINGS' && settingsView) {
    return (
      <SettingsScreen
        view={settingsView}
        preferencesController={compositionRoot.settingsPreferencesController}
        accountController={compositionRoot.settingsAccountController}
        navigation={compositionRoot.settingsNavigator}
        textCatalog={compositionRoot.textCatalog}
        themeController={compositionRoot.themeController}
        locale={locale}
        isPointsAvailable={homeView?.isPointsAvailable ?? true}
        onPressPoints={() =>
          compositionRoot.homeController.openPoints(
            homeView?.hasSession ?? false,
            homeView?.isPointsAvailable ?? true,
          )
        }
        onPressPlay={() => navigationHandlers.onGoBackHome()}
      />
    );
  }

  return (
    <HomeScreen
      view={homeView}
      controller={compositionRoot.homeController}
      textCatalog={compositionRoot.textCatalog}
      themeController={compositionRoot.themeController}
      locale={locale}
      modeIconResolver={compositionRoot.modeIconResolver}
      previewResolver={compositionRoot.previewAssetResolver}
    />
  );
}
