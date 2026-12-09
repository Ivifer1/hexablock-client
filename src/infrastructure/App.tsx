import { useEffect, useRef, useState, type ReactNode } from 'react';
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
  FitPlayViewDTO,
  GameId,
  GamePlayViewDTO,
  HomeViewDTO,
  LevelNumber,
  LevelSelectionViewDTO,
  MergePlayViewDTO,
  PauseViewDTO,
  RoguelikeViewDTO,
  SettingsEntryOrigin,
  SettingsViewDTO,
  SortPlayViewDTO,
  VictoryViewDTO,
} from '../application/dtos';
import { AuthScreen } from './AuthScreen';
import { SoundProvider, UI_SOUND_EFFECTS } from './audio';
import { CompositionRoot } from './CompositionRoot';
import { DefeatScreen } from './DefeatScreen';
import { GamePlayScreen } from './GamePlayScreen';
import { HexaFitPlayScreen } from './HexaFitPlayScreen';
import { HexaMergePlayScreen } from './HexaMergePlayScreen';
import { HexaSortPlayScreen } from './HexaSortPlayScreen';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from './homeModeRegistrations';
import { HomeScreen } from './HomeScreen';
import { useLocale } from './i18n/useLocale';
import { DEFAULT_LEVEL_SELECTION_FIXTURES } from './levelSelectionFixtures';
import { LevelSelectionScreen } from './LevelSelectionScreen';
import { MotionRoot } from './motion';
import { DEFAULT_OUTCOME_FIXTURES } from './outcomeFixtures';
import { PointsScreen, type PointsEntryView } from './PointsScreen';
import { PauseOverlay } from './pause';
import { RoguelikeGameScreen } from './roguelike';
import { SettingsScreen } from './SettingsScreen';
import { TemporaryMatchScreen } from './TemporaryMatchScreen';
import { useTheme } from './theme';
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
  | 'MERGE_GAME'
  | 'SORT_GAME'
  | 'FIT_GAME'
  | 'POINTS';

interface TempMatchContext {
  readonly gameId: GameId;
  readonly levelNumber: LevelNumber | null;
  readonly origin: 'HOME' | 'LEVELS';
}

const navigationHandlers: {
  settingsOrigin: SettingsEntryOrigin;
  pauseOrigin: 'GAME' | 'MERGE_GAME' | 'SORT_GAME' | 'FIT_GAME' | 'TEMP_MATCH';
  defeatOrigin: 'GAME' | 'MERGE_GAME' | 'SORT_GAME' | 'FIT_GAME' | 'TEMP_MATCH';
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
  onOpenSortLevel: (levelNumber: LevelNumber) => void;
  onRestartSortLevel: () => void;
  onNextSortLevel: () => void;
  onOpenFitLevel: (levelNumber: LevelNumber) => void;
  onRestartFitLevel: () => void;
  onNextFitLevel: () => void;
  onRestartGame: () => void;
  onRestartMergeGame: () => void;
  onOpenPoints: () => void;
  onGoBackHome: () => void;
} = {
  settingsOrigin: 'HOME',
  pauseOrigin: 'TEMP_MATCH',
  defeatOrigin: 'TEMP_MATCH',
  onOpenSettings: () => undefined,
  onReturnFromSettings: () => undefined,
  onOpenAuth: () => undefined,
  onOpenLevels: () => undefined,
  onOpenTempMatch: () => undefined,
  onAdvanceTempLevel: () => undefined,
  onReplayTempMatch: () => undefined,
  onOpenGame: () => undefined,
  onOpenRoguelike: () => undefined,
  onOpenSortLevel: () => undefined,
  onRestartSortLevel: () => undefined,
  onNextSortLevel: () => undefined,
  onOpenFitLevel: () => undefined,
  onRestartFitLevel: () => undefined,
  onNextFitLevel: () => undefined,
  onRestartGame: () => undefined,
  onRestartMergeGame: () => undefined,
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
    if (gameId === 'sort') {
      navigationHandlers.onOpenSortLevel(levelNumber);
      return;
    }
    if (gameId === 'fit') {
      navigationHandlers.onOpenFitLevel(levelNumber);
      return;
    }
    navigationHandlers.onOpenTempMatch(gameId, levelNumber, 'LEVELS');
  },
  goBack: () => {
    navigationHandlers.onGoBackHome();
  },
};

const victoryNavigator: IVictoryNavigationPort = {
  nextLevel: (gameId) => {
    if (gameId === 'sort') {
      navigationHandlers.onNextSortLevel();
      return;
    }
    if (gameId === 'fit') {
      navigationHandlers.onNextFitLevel();
      return;
    }
    navigationHandlers.onAdvanceTempLevel(gameId);
  },
  replayLevel: (gameId) => {
    if (gameId === 'sort') {
      navigationHandlers.onRestartSortLevel();
      return;
    }
    if (gameId === 'fit') {
      navigationHandlers.onRestartFitLevel();
      return;
    }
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
    if (
      navigationHandlers.defeatOrigin === 'GAME' ||
      navigationHandlers.defeatOrigin === 'MERGE_GAME'
    ) {
      navigationHandlers.onOpenGame(gameId);
      return;
    }
    if (navigationHandlers.defeatOrigin === 'SORT_GAME') {
      navigationHandlers.onRestartSortLevel();
      return;
    }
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
    if (navigationHandlers.pauseOrigin === 'GAME') {
      navigationHandlers.onRestartGame();
      return;
    }
    if (navigationHandlers.pauseOrigin === 'MERGE_GAME') {
      navigationHandlers.onRestartMergeGame();
      return;
    }
    if (navigationHandlers.pauseOrigin === 'SORT_GAME') {
      navigationHandlers.onRestartSortLevel();
      return;
    }
    if (navigationHandlers.pauseOrigin === 'FIT_GAME') {
      navigationHandlers.onRestartFitLevel();
      return;
    }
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
  const linesElapsedSecondsRef = useRef(0);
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
  const [mergePlayView, setMergePlayView] = useState<MergePlayViewDTO | null>(
    () => compositionRoot.mergePlayOutput.current ?? null,
  );
  const [sortPlayView, setSortPlayView] = useState<SortPlayViewDTO | null>(
    () => compositionRoot.sortPlayOutput.current ?? null,
  );
  const [fitPlayView, setFitPlayView] = useState<FitPlayViewDTO | null>(
    () => compositionRoot.fitPlayOutput.current ?? null,
  );
  const [pointsEntries, setPointsEntries] = useState<readonly PointsEntryView[]>([]);
  const [pauseView, setPauseView] = useState<PauseViewDTO | null>(
    () => compositionRoot.pauseOutput.current ?? null,
  );
  const locale = useLocale(compositionRoot.localeController);
  const { theme } = useTheme(compositionRoot.themeController);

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
        setActiveScreen(navigationHandlers.pauseOrigin);
        return;
      }
      navigationHandlers.onGoBackHome();
    };
    navigationHandlers.onOpenAuth = (origin) => {
      compositionRoot.initializeAuth('LOGIN', origin);
      setActiveScreen('AUTH');
    };
    navigationHandlers.onOpenLevels = (gameId) => {
      setSortPlayView(null);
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
      const descriptor = compositionRoot.modeRegistry.findById(gameId);
      const isMergeMode =
        gameId === 'merge' ||
        gameId === 'hexa-merge' ||
        descriptor?.remoteGameId === 'hexa-merge';
      if (isMergeMode) {
        navigationHandlers.pauseOrigin = 'MERGE_GAME';
        navigationHandlers.defeatOrigin = 'MERGE_GAME';
        compositionRoot.initializeMergeGame(gameId);
        compositionRoot.soundEffectPlayer.playSfx(UI_SOUND_EFFECTS.GAME_START);
        setActiveScreen('MERGE_GAME');
        return;
      }
      navigationHandlers.pauseOrigin = 'GAME';
      navigationHandlers.defeatOrigin = 'GAME';
      compositionRoot.initializeGame(gameId);
      compositionRoot.soundEffectPlayer.playSfx(UI_SOUND_EFFECTS.GAME_START);
      setActiveScreen('GAME');
    };
    navigationHandlers.onOpenRoguelike = (gameId) => {
      compositionRoot.initializeRoguelike(gameId);
      setActiveScreen('ROGUELIKE');
    };
    navigationHandlers.onOpenSortLevel = (levelNumber) => {
      navigationHandlers.pauseOrigin = 'SORT_GAME';
      navigationHandlers.defeatOrigin = 'SORT_GAME';
      compositionRoot.initializeSortLevel(levelNumber);
      setActiveScreen('SORT_GAME');
    };
    navigationHandlers.onRestartSortLevel = () => {
      navigationHandlers.pauseOrigin = 'SORT_GAME';
      navigationHandlers.defeatOrigin = 'SORT_GAME';
      compositionRoot.sortSessionController.restartLevel();
      setActiveScreen('SORT_GAME');
    };
    navigationHandlers.onNextSortLevel = () => {
      navigationHandlers.pauseOrigin = 'SORT_GAME';
      navigationHandlers.defeatOrigin = 'SORT_GAME';
      compositionRoot.sortSessionController.nextLevel();
      setActiveScreen('SORT_GAME');
    };
    navigationHandlers.onOpenFitLevel = (levelNumber) => {
      navigationHandlers.pauseOrigin = 'FIT_GAME';
      navigationHandlers.defeatOrigin = 'FIT_GAME';
      compositionRoot.initializeFitLevel(levelNumber);
      compositionRoot.soundEffectPlayer.playSfx(UI_SOUND_EFFECTS.GAME_START);
      setActiveScreen('FIT_GAME');
    };
    navigationHandlers.onRestartFitLevel = () => {
      navigationHandlers.pauseOrigin = 'FIT_GAME';
      navigationHandlers.defeatOrigin = 'FIT_GAME';
      compositionRoot.fitSessionController.restartLevel();
      setActiveScreen('FIT_GAME');
    };
    navigationHandlers.onNextFitLevel = () => {
      navigationHandlers.pauseOrigin = 'FIT_GAME';
      navigationHandlers.defeatOrigin = 'FIT_GAME';
      compositionRoot.fitSessionController.nextLevel();
      setActiveScreen('FIT_GAME');
    };
    navigationHandlers.onRestartGame = () => {
      void compositionRoot.gamePlayController.restart();
      setActiveScreen('GAME');
    };
    navigationHandlers.onRestartMergeGame = () => {
      void compositionRoot.mergeGamePlayController.restart();
      setActiveScreen('MERGE_GAME');
    };
    navigationHandlers.onOpenPoints = () => {
      setActiveScreen('POINTS');
      void compositionRoot.loadPointsSummary().then(setPointsEntries);
    };
    navigationHandlers.onGoBackHome = () => {
      setGamePlayView(null);
      setMergePlayView(null);
      setSortPlayView(null);
      setFitPlayView(null);
      setTempMatch(null);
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
    const unsubscribeRoguelike =
      compositionRoot.roguelikeOutput.subscribe(setRoguelikeView);
    const unsubscribeGame = compositionRoot.gamePlayOutput.subscribe((nextView) => {
      setGamePlayView(nextView);
      if (nextView.isGameOver) {
        navigationHandlers.defeatOrigin = 'GAME';
        compositionRoot.presentGameDefeat({
          ...nextView,
          elapsedSeconds: linesElapsedSecondsRef.current,
        });
        setActiveScreen('DEFEAT');
      }
    });
    const unsubscribeMergeGame = compositionRoot.mergePlayOutput.subscribe((nextView) => {
      setMergePlayView(nextView);
      if (nextView.isGameOver) {
        navigationHandlers.defeatOrigin = 'MERGE_GAME';
        compositionRoot.presentMergeDefeat(nextView);
        setActiveScreen('DEFEAT');
      }
    });
    const unsubscribeSortGame = compositionRoot.sortPlayOutput.subscribe((nextView) => {
      setSortPlayView(nextView);
      if (nextView.isWon) {
        compositionRoot.presentSortVictory(nextView);
        setActiveScreen('VICTORY');
      } else if (nextView.isLost) {
        navigationHandlers.defeatOrigin = 'SORT_GAME';
        compositionRoot.presentSortDefeat(nextView);
        setActiveScreen('DEFEAT');
      }
    });
    const unsubscribeFitGame = compositionRoot.fitPlayOutput.subscribe((nextView) => {
      setFitPlayView(nextView);
      if (nextView.isWon) {
        compositionRoot.presentFitVictory(nextView);
        setActiveScreen('VICTORY');
      }
    });
    const unsubscribePause = compositionRoot.pauseOutput.subscribe(setPauseView);
    void compositionRoot.restoreSession();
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
      unsubscribeMergeGame();
      unsubscribeSortGame();
      unsubscribeFitGame();
      unsubscribePause();
    };
  }, []);

  const pauseAudioControls = {
    sfxEnabled:
      settingsView?.sfxEnabled ?? compositionRoot.soundEffectPlayer.isSfxEnabled(),
    musicEnabled:
      settingsView?.musicEnabled ?? compositionRoot.musicPlayer.isMusicEnabled(),
    onToggleSfx: (enabled: boolean) => {
      compositionRoot.settingsPreferencesController.setSfxEnabled(enabled);
    },
    onToggleMusic: (enabled: boolean) => {
      compositionRoot.settingsPreferencesController.setMusicEnabled(enabled);
    },
  };

  const renderActiveScreen = (): ReactNode => {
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
          packController={compositionRoot.roguelikePackController}
          themeController={compositionRoot.themeController}
        />
      );
    }

    if (activeScreen === 'MERGE_GAME' && mergePlayView) {
      return (
        <>
          <HexaMergePlayScreen
            view={mergePlayView}
            controller={compositionRoot.mergeGamePlayController}
            textCatalog={compositionRoot.textCatalog}
            themeController={compositionRoot.themeController}
            locale={locale}
            isPauseOverlayVisible={Boolean(pauseView?.isOpen)}
            onBack={() => {
              navigationHandlers.pauseOrigin = 'MERGE_GAME';
              compositionRoot.pauseController.open(mergePlayView.gameId, null, 'EXIT');
            }}
            onPause={() => {
              navigationHandlers.pauseOrigin = 'MERGE_GAME';
              compositionRoot.pauseController.open(mergePlayView.gameId, null);
            }}
          />
          <PauseOverlay
            view={pauseView}
            controller={compositionRoot.pauseController}
            textCatalog={compositionRoot.textCatalog}
            themeController={compositionRoot.themeController}
            locale={locale}
            audioControls={pauseAudioControls}
          />
        </>
      );
    }

    if (activeScreen === 'FIT_GAME' && fitPlayView) {
      return (
        <>
          <HexaFitPlayScreen
            view={fitPlayView}
            sessionController={compositionRoot.fitSessionController}
            moveActions={compositionRoot.fitMoveActions}
            historyController={compositionRoot.fitHistoryController}
            textCatalog={compositionRoot.textCatalog}
            themeController={compositionRoot.themeController}
            locale={locale}
            onBack={() => {
              navigationHandlers.pauseOrigin = 'FIT_GAME';
              compositionRoot.pauseController.open(
                fitPlayView.gameId,
                fitPlayView.levelNumber,
                'EXIT',
              );
            }}
            onPause={() => {
              navigationHandlers.pauseOrigin = 'FIT_GAME';
              compositionRoot.pauseController.open(
                fitPlayView.gameId,
                fitPlayView.levelNumber,
              );
            }}
          />
          <PauseOverlay
            view={pauseView}
            controller={compositionRoot.pauseController}
            textCatalog={compositionRoot.textCatalog}
            themeController={compositionRoot.themeController}
            locale={locale}
            audioControls={pauseAudioControls}
          />
        </>
      );
    }

    if (activeScreen === 'SORT_GAME' && sortPlayView) {
      return (
        <>
          <HexaSortPlayScreen
            view={sortPlayView}
            sessionController={compositionRoot.sortSessionController}
            moveActions={compositionRoot.sortMoveActions}
            textCatalog={compositionRoot.textCatalog}
            themeController={compositionRoot.themeController}
            locale={locale}
            onBack={() => {
              navigationHandlers.pauseOrigin = 'SORT_GAME';
              compositionRoot.pauseController.open(
                sortPlayView.gameId,
                sortPlayView.levelNumber,
                'EXIT',
              );
            }}
            onPause={() => {
              navigationHandlers.pauseOrigin = 'SORT_GAME';
              compositionRoot.pauseController.open(
                sortPlayView.gameId,
                sortPlayView.levelNumber,
              );
            }}
          />
          <PauseOverlay
            view={pauseView}
            controller={compositionRoot.pauseController}
            textCatalog={compositionRoot.textCatalog}
            themeController={compositionRoot.themeController}
            locale={locale}
            audioControls={pauseAudioControls}
          />
        </>
      );
    }

    if (activeScreen === 'GAME' && gamePlayView) {
      return (
        <>
          <GamePlayScreen
            view={gamePlayView}
            controller={compositionRoot.gamePlayController}
            pieceActions={compositionRoot.gamePieceActions}
            textCatalog={compositionRoot.textCatalog}
            themeController={compositionRoot.themeController}
            locale={locale}
            onBack={() => {
              navigationHandlers.pauseOrigin = 'GAME';
              compositionRoot.pauseController.open(gamePlayView.gameId, null, 'EXIT');
            }}
            onPause={() => {
              navigationHandlers.pauseOrigin = 'GAME';
              compositionRoot.pauseController.open(gamePlayView.gameId, null);
            }}
            onElapsedSecondsChange={(seconds) => {
              linesElapsedSecondsRef.current = seconds;
            }}
          />
          <PauseOverlay
            view={pauseView}
            controller={compositionRoot.pauseController}
            textCatalog={compositionRoot.textCatalog}
            themeController={compositionRoot.themeController}
            locale={locale}
            audioControls={pauseAudioControls}
          />
        </>
      );
    }

    if (activeScreen === 'POINTS') {
      const session = compositionRoot.sessionReader.getSnapshot();
      return (
        <PointsScreen
          displayName={session.displayName}
          isAuthenticated={session.isAuthenticated}
          entries={pointsEntries}
          modeIconResolver={compositionRoot.modeIconResolver}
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
              navigationHandlers.defeatOrigin = 'TEMP_MATCH';
              if (compositionRoot.previewDefeatSample(tempMatch.gameId)) {
                setActiveScreen('DEFEAT');
              }
            }}
            onPause={() => {
              navigationHandlers.pauseOrigin = 'TEMP_MATCH';
              compositionRoot.pauseController.open(
                tempMatch.gameId,
                tempMatch.levelNumber,
              );
            }}
            onBack={() => {
              navigationHandlers.pauseOrigin = 'TEMP_MATCH';
              compositionRoot.pauseController.open(
                tempMatch.gameId,
                tempMatch.levelNumber,
                'EXIT',
              );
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
            audioControls={pauseAudioControls}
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
  };

  return (
    <SoundProvider player={compositionRoot.soundEffectPlayer}>
      <MotionRoot style={{ backgroundColor: theme.bg }}>
        {renderActiveScreen()}
      </MotionRoot>
    </SoundProvider>
  );
}
