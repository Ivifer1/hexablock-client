import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Appearance, AppState, StyleSheet, View } from 'react-native';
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
import { CellShapeProvider } from './board';
import { CompositionRoot } from './CompositionRoot';
import { DefeatScreen } from './DefeatScreen';
import { GamePlayScreen } from './GamePlayScreen';
import { HexaFitPlayScreen } from './HexaFitPlayScreen';
import { HexaMergePlayScreen } from './HexaMergePlayScreen';
import { HexaSortPlayScreen } from './HexaSortPlayScreen';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from './homeModeRegistrations';
import { HomeScreen } from './HomeScreen';
import { useLocale } from './i18n/useLocale';
import { LevelSelectionScreen } from './LevelSelectionScreen';
import { MotionRoot } from './motion';
import { DEFAULT_OUTCOME_FIXTURES } from './outcomeFixtures';
import { OnlineSortPanel } from './online/OnlineSortPanel';
import { PointsScreen, type PointsEntryView } from './PointsScreen';
import { PauseOverlay } from './pause';
import { RoguelikeGameScreen } from './roguelike';
import { SettingsScreen } from './SettingsScreen';
import {
  ModeNavigationRegistry,
  PLAY_SCREEN_KEYS,
  type PlayScreenKey,
} from './modeNavigationRegistry';
import { useTheme } from './theme';
import { AppLoadingScreen } from './ui';
import { VictoryScreen } from './VictoryScreen';

type SystemScreen =
  | 'HOME'
  | 'SETTINGS'
  | 'AUTH'
  | 'LEVELS'
  | 'VICTORY'
  | 'DEFEAT'
  | 'POINTS';

type ActiveScreen = SystemScreen | PlayScreenKey;

const navigationHandlers: {
  settingsOrigin: SettingsEntryOrigin;
  pauseOrigin: PlayScreenKey;
  defeatOrigin: PlayScreenKey;
  modeNavigation: ModeNavigationRegistry;
  onOpenSettings: (origin?: SettingsEntryOrigin) => void;
  onReturnFromSettings: () => void;
  onOpenAuth: (origin: AuthEntryOrigin) => void;
  onOpenLevels: (gameId: GameId) => void;
  onOpenGame: (gameId: GameId) => void;
  onOpenRoguelike: (gameId: GameId) => void;
  onOpenPoints: () => void;
  onSwitchToHomeTab: () => void;
  onGoBackHome: () => void;
} = {
  settingsOrigin: 'HOME',
  pauseOrigin: PLAY_SCREEN_KEYS.GAME,
  defeatOrigin: PLAY_SCREEN_KEYS.GAME,
  modeNavigation: new ModeNavigationRegistry(),
  onOpenSettings: () => undefined,
  onReturnFromSettings: () => undefined,
  onOpenAuth: () => undefined,
  onOpenLevels: () => undefined,
  onOpenGame: () => undefined,
  onOpenRoguelike: () => undefined,
  onOpenPoints: () => undefined,
  onSwitchToHomeTab: () => undefined,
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
    const handler = navigationHandlers.modeNavigation.resolve(gameId);
    handler?.openLevel?.(levelNumber);
  },
  goBack: () => {
    navigationHandlers.onGoBackHome();
  },
};

const victoryNavigator: IVictoryNavigationPort = {
  nextLevel: (gameId) => {
    const handler = navigationHandlers.modeNavigation.resolve(gameId);
    handler?.nextLevel?.();
  },
  replayLevel: (gameId) => {
    const handler = navigationHandlers.modeNavigation.resolve(gameId);
    handler?.restart(gameId);
  },
  newGame: (gameId) => {
    const handler = navigationHandlers.modeNavigation.resolve(gameId);
    if (handler?.openGame) {
      handler.openGame(gameId);
      return;
    }
    handler?.restart(gameId);
  },
  keepPlaying: (gameId) => {
    const handler = navigationHandlers.modeNavigation.resolve(gameId);
    if (handler?.openGame) {
      handler.openGame(gameId);
      return;
    }
    handler?.restart(gameId);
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
    const handler = navigationHandlers.modeNavigation.resolve(gameId);
    handler?.restart(gameId);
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
    const handler = navigationHandlers.modeNavigation.resolve(gameId);
    handler?.restart(gameId);
  },
  openSettings: () => {
    navigationHandlers.onOpenSettings('PAUSE');
  },
  exitToHome: (gameId) => {
    const handler = gameId
      ? navigationHandlers.modeNavigation.resolve(gameId)
      : null;
    if (handler?.exitToHome) {
      handler.exitToHome();
      return;
    }
    navigationHandlers.onGoBackHome();
  },
  exitToLevels: (gameId) => {
    navigationHandlers.onOpenLevels(gameId);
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
  const fitElapsedSecondsRef = useRef(0);
  const pointsLoadRequestRef = useRef(0);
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
  const [isLoadingPoints, setIsLoadingPoints] = useState(false);
  const [visitedMenuTabs, setVisitedMenuTabs] = useState<{
    readonly points: boolean;
    readonly settings: boolean;
  }>({ points: false, settings: false });
  const pointsEntriesLengthRef = useRef(0);
  useEffect(() => {
    pointsEntriesLengthRef.current = pointsEntries.length;
  }, [pointsEntries.length]);
  const [pauseView, setPauseView] = useState<PauseViewDTO | null>(
    () => compositionRoot.pauseOutput.current ?? null,
  );
  const locale = useLocale(compositionRoot.localeController);
  const { theme, isDark } = useTheme(compositionRoot.themeController);

  useEffect(() => {
    const bootTimer = setTimeout(() => {
      setIsBooting(false);
    }, BOOT_SPLASH_MS);

    navigationHandlers.onOpenSettings = (origin: SettingsEntryOrigin = 'HOME') => {
      navigationHandlers.settingsOrigin = origin;
      compositionRoot.initializeSettings(origin);
      setVisitedMenuTabs((prev) => (prev.settings ? prev : { ...prev, settings: true }));
      setActiveScreen('SETTINGS');
    };
    navigationHandlers.onReturnFromSettings = () => {
      if (navigationHandlers.settingsOrigin === 'PAUSE') {
        setActiveScreen(navigationHandlers.pauseOrigin);
        return;
      }
      navigationHandlers.onSwitchToHomeTab();
    };
    navigationHandlers.onOpenAuth = (origin) => {
      compositionRoot.initializeAuth('LOGIN', origin);
      setActiveScreen('AUTH');
    };
    navigationHandlers.onOpenLevels = (gameId) => {
      setSortPlayView(null);
      setFitPlayView(null);
      compositionRoot.initializeLevelSelection(gameId);
      setActiveScreen('LEVELS');
    };
    const modeNavigation = new ModeNavigationRegistry()
      .register(
        'lines',
        {
          screen: PLAY_SCREEN_KEYS.GAME,
          openGame: (gameId) => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.GAME;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.GAME;
            compositionRoot.initializeGame(gameId);
            compositionRoot.soundEffectPlayer.playSfx(UI_SOUND_EFFECTS.GAME_START);
            setActiveScreen(PLAY_SCREEN_KEYS.GAME);
          },
          restart: () => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.GAME;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.GAME;
            void compositionRoot.gamePlayController.restart();
            setActiveScreen(PLAY_SCREEN_KEYS.GAME);
          },
          exitToHome: () => {
            compositionRoot.gamePlayController.exitToHome();
          },
        },
        ['hexa-lines'],
      )
      .register(
        'merge',
        {
          screen: PLAY_SCREEN_KEYS.MERGE_GAME,
          openGame: (gameId) => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.MERGE_GAME;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.MERGE_GAME;
            compositionRoot.initializeMergeGame(gameId);
            compositionRoot.soundEffectPlayer.playSfx(UI_SOUND_EFFECTS.GAME_START);
            setActiveScreen(PLAY_SCREEN_KEYS.MERGE_GAME);
          },
          restart: () => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.MERGE_GAME;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.MERGE_GAME;
            void compositionRoot.mergeGamePlayController.restart();
            setActiveScreen(PLAY_SCREEN_KEYS.MERGE_GAME);
          },
          exitToHome: () => {
            compositionRoot.mergeGamePlayController.exitToHome();
          },
        },
        ['hexa-merge'],
      )
      .register(
        'sort',
        {
          screen: PLAY_SCREEN_KEYS.SORT_GAME,
          openLevel: (levelNumber) => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.SORT_GAME;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.SORT_GAME;
            compositionRoot.initializeSortLevel(levelNumber);
            setActiveScreen(PLAY_SCREEN_KEYS.SORT_GAME);
          },
          restart: () => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.SORT_GAME;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.SORT_GAME;
            compositionRoot.sortSessionController.restartLevel();
            setActiveScreen(PLAY_SCREEN_KEYS.SORT_GAME);
          },
          nextLevel: () => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.SORT_GAME;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.SORT_GAME;
            compositionRoot.sortSessionController.nextLevel();
            setActiveScreen(PLAY_SCREEN_KEYS.SORT_GAME);
          },
          exitToHome: () => {
            compositionRoot.sortSessionController.exitToHome();
          },
        },
        ['hexa-sort'],
      )
      .register(
        'fit',
        {
          screen: PLAY_SCREEN_KEYS.FIT_GAME,
          openLevel: (levelNumber) => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.FIT_GAME;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.FIT_GAME;
            compositionRoot.initializeFitLevel(levelNumber);
            compositionRoot.soundEffectPlayer.playSfx(UI_SOUND_EFFECTS.GAME_START);
            setActiveScreen(PLAY_SCREEN_KEYS.FIT_GAME);
          },
          restart: () => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.FIT_GAME;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.FIT_GAME;
            compositionRoot.fitSessionController.restartLevel();
            setActiveScreen(PLAY_SCREEN_KEYS.FIT_GAME);
          },
          nextLevel: () => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.FIT_GAME;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.FIT_GAME;
            compositionRoot.fitSessionController.nextLevel();
            setActiveScreen(PLAY_SCREEN_KEYS.FIT_GAME);
          },
          exitToHome: () => {
            compositionRoot.fitSessionController.exitToHome();
          },
        },
        ['hexa-fit'],
      )
      .register(
        'relic',
        {
          screen: PLAY_SCREEN_KEYS.ROGUELIKE,
          openGame: (gameId) => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.ROGUELIKE;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.ROGUELIKE;
            compositionRoot.initializeRoguelike(gameId);
            compositionRoot.soundEffectPlayer.playSfx(UI_SOUND_EFFECTS.GAME_START);
            setActiveScreen(PLAY_SCREEN_KEYS.ROGUELIKE);
          },
          restart: () => {
            navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.ROGUELIKE;
            navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.ROGUELIKE;
            compositionRoot.roguelikeController.restartRun();
            setActiveScreen(PLAY_SCREEN_KEYS.ROGUELIKE);
          },
          exitToHome: () => {
            compositionRoot.roguelikeController.exitToHome();
          },
        },
        ['hexa-relic'],
      );
    navigationHandlers.modeNavigation = modeNavigation;

    navigationHandlers.onOpenGame = (gameId) => {
      const handler = modeNavigation.resolve(gameId);
      handler?.openGame?.(gameId);
    };
    navigationHandlers.onOpenRoguelike = (gameId) => {
      const handler = modeNavigation.resolve(gameId);
      handler?.openGame?.(gameId);
    };
    navigationHandlers.onOpenPoints = () => {
      const requestId = pointsLoadRequestRef.current + 1;
      pointsLoadRequestRef.current = requestId;
      setVisitedMenuTabs((prev) => (prev.points ? prev : { ...prev, points: true }));
      if (pointsEntriesLengthRef.current === 0) {
        setIsLoadingPoints(true);
      }
      setActiveScreen('POINTS');
      void compositionRoot
        .loadPointsSummary()
        .then((entries) => {
          if (requestId === pointsLoadRequestRef.current) {
            setPointsEntries(entries);
            setIsLoadingPoints(false);
          }
        })
        .catch(() => {
          if (requestId === pointsLoadRequestRef.current) {
            setIsLoadingPoints(false);
          }
        });
    };
    navigationHandlers.onSwitchToHomeTab = () => {
      pointsLoadRequestRef.current += 1;
      setIsLoadingPoints(false);
      setActiveScreen('HOME');
    };
    navigationHandlers.onGoBackHome = () => {
      pointsLoadRequestRef.current += 1;
      setIsLoadingPoints(false);
      setGamePlayView(null);
      setMergePlayView(null);
      setSortPlayView(null);
      setFitPlayView(null);
      setActiveScreen('HOME');
      requestAnimationFrame(() => {
        compositionRoot.initializeHome();
      });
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
        compositionRoot.presentFitVictory(nextView, fitElapsedSecondsRef.current);
        setActiveScreen('VICTORY');
      }
    });
    const unsubscribePause = compositionRoot.pauseOutput.subscribe(setPauseView);
    void compositionRoot.restorePreferences();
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

  const isPauseOpen = pauseView?.isOpen ?? false;
  const pauseOpenRef = useRef(isPauseOpen);

  useEffect(() => {
    pauseOpenRef.current = isPauseOpen;
  }, [isPauseOpen]);

  useEffect(() => {
    if (isBooting) return undefined;
    const frame = requestAnimationFrame(() => {
      const trackId = compositionRoot.screenMusicPolicy.resolveTrack(activeScreen);
      if (trackId === null) {
        compositionRoot.musicPlayer.stopMusic();
        return;
      }
      compositionRoot.musicPlayer.playMusic(trackId);
      if (isPauseOpen) {
        compositionRoot.musicPlayer.pauseMusic();
      } else {
        compositionRoot.musicPlayer.resumeMusic();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [activeScreen, isPauseOpen, isBooting]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        compositionRoot.musicPlayer.pauseMusic();
      } else if (!pauseOpenRef.current) {
        compositionRoot.musicPlayer.resumeMusic();
      }
    });
    return () => {
      subscription.remove();
      compositionRoot.musicPlayer.stopMusic();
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

  const renderWithPauseOverlay = (screen: ReactNode): ReactNode => (
    <>
      {screen}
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

  const playScreenRenderers: Readonly<Record<PlayScreenKey, () => ReactNode>> = {
    [PLAY_SCREEN_KEYS.ROGUELIKE]: () =>
      roguelikeView
        ? renderWithPauseOverlay(
            <RoguelikeGameScreen
              view={roguelikeView}
              controller={compositionRoot.roguelikeController}
              actionsController={compositionRoot.roguelikeActionsController}
              shopController={compositionRoot.roguelikeShopController}
              packController={compositionRoot.roguelikePackController}
              textCatalog={compositionRoot.textCatalog}
              themeController={compositionRoot.themeController}
              locale={locale}
              onBack={() => {
                navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.ROGUELIKE;
                compositionRoot.pauseController.open(roguelikeView.gameId, null, 'EXIT');
              }}
              onPause={() => {
                navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.ROGUELIKE;
                compositionRoot.pauseController.open(roguelikeView.gameId, null);
              }}
              onDefeatReady={() => {
                navigationHandlers.defeatOrigin = PLAY_SCREEN_KEYS.ROGUELIKE;
                compositionRoot.presentRoguelikeDefeat(roguelikeView);
                setActiveScreen('DEFEAT');
              }}
            />,
          )
        : null,
    [PLAY_SCREEN_KEYS.MERGE_GAME]: () =>
      mergePlayView
        ? renderWithPauseOverlay(
            <HexaMergePlayScreen
              view={mergePlayView}
              controller={compositionRoot.mergeGamePlayController}
              textCatalog={compositionRoot.textCatalog}
              themeController={compositionRoot.themeController}
              locale={locale}
              isPauseOverlayVisible={Boolean(pauseView?.isOpen)}
              onBack={() => {
                navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.MERGE_GAME;
                compositionRoot.pauseController.open(mergePlayView.gameId, null, 'EXIT');
              }}
              onPause={() => {
                navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.MERGE_GAME;
                compositionRoot.pauseController.open(mergePlayView.gameId, null);
              }}
            />,
          )
        : null,
    [PLAY_SCREEN_KEYS.FIT_GAME]: () =>
      fitPlayView
        ? renderWithPauseOverlay(
            <HexaFitPlayScreen
              view={fitPlayView}
              sessionController={compositionRoot.fitSessionController}
              moveActions={compositionRoot.fitMoveActions}
              historyController={compositionRoot.fitHistoryController}
              textCatalog={compositionRoot.textCatalog}
              themeController={compositionRoot.themeController}
              locale={locale}
              onBack={() => {
                navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.FIT_GAME;
                compositionRoot.pauseController.open(
                  fitPlayView.gameId,
                  fitPlayView.levelNumber,
                  'EXIT_TO_LEVELS',
                );
              }}
              onPause={() => {
                navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.FIT_GAME;
                compositionRoot.pauseController.open(
                  fitPlayView.gameId,
                  fitPlayView.levelNumber,
                );
              }}
              onElapsedSecondsChange={(seconds) => {
                fitElapsedSecondsRef.current = seconds;
              }}
            />,
          )
        : null,
    [PLAY_SCREEN_KEYS.SORT_GAME]: () =>
      sortPlayView
        ? renderWithPauseOverlay(
            <HexaSortPlayScreen
              view={sortPlayView}
              sessionController={compositionRoot.sortSessionController}
              moveActions={compositionRoot.sortMoveActions}
              textCatalog={compositionRoot.textCatalog}
              themeController={compositionRoot.themeController}
              locale={locale}
              onBack={() => {
                navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.SORT_GAME;
                compositionRoot.pauseController.open(
                  sortPlayView.gameId,
                  sortPlayView.levelNumber,
                  'EXIT_TO_LEVELS',
                );
              }}
              onPause={() => {
                navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.SORT_GAME;
                compositionRoot.pauseController.open(
                  sortPlayView.gameId,
                  sortPlayView.levelNumber,
                );
              }}
            />,
          )
        : null,
    [PLAY_SCREEN_KEYS.GAME]: () =>
      gamePlayView
        ? renderWithPauseOverlay(
            <GamePlayScreen
              view={gamePlayView}
              controller={compositionRoot.gamePlayController}
              pieceActions={compositionRoot.gamePieceActions}
              textCatalog={compositionRoot.textCatalog}
              themeController={compositionRoot.themeController}
              locale={locale}
              onBack={() => {
                navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.GAME;
                compositionRoot.pauseController.open(gamePlayView.gameId, null, 'EXIT');
              }}
              onPause={() => {
                navigationHandlers.pauseOrigin = PLAY_SCREEN_KEYS.GAME;
                compositionRoot.pauseController.open(gamePlayView.gameId, null);
              }}
              onElapsedSecondsChange={(seconds) => {
                linesElapsedSecondsRef.current = seconds;
              }}
            />,
          )
        : null,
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

    const playScreenRenderer = Object.prototype.hasOwnProperty.call(
      playScreenRenderers,
      activeScreen,
    )
      ? playScreenRenderers[activeScreen]
      : undefined;
    const renderedPlayScreen = playScreenRenderer?.();
    if (renderedPlayScreen) {
      return renderedPlayScreen;
    }

    if (activeScreen === 'HOME' || activeScreen === 'POINTS' || activeScreen === 'SETTINGS') {
      const isHomeActive = activeScreen === 'HOME';
      const isPointsActive = activeScreen === 'POINTS';
      const isSettingsActive = activeScreen === 'SETTINGS';
      const showPointsLayer = isPointsActive || visitedMenuTabs.points;
      const showSettingsLayer = (isSettingsActive || visitedMenuTabs.settings) && Boolean(settingsView);
      const session = showPointsLayer ? compositionRoot.sessionReader.getSnapshot() : null;

      return (
        <View style={styles.tabHost}>
          <View
            style={[styles.tabLayer, !isHomeActive && styles.hiddenTab]}
            pointerEvents={isHomeActive ? 'auto' : 'none'}
          >
            <HomeScreen
              view={homeView}
              controller={compositionRoot.homeController}
              textCatalog={compositionRoot.textCatalog}
              themeController={compositionRoot.themeController}
              locale={locale}
              modeIconResolver={compositionRoot.modeIconResolver}
              previewResolver={compositionRoot.previewAssetResolver}
              activeTab="PLAY"
            />
          </View>

          {showPointsLayer && session ? (
            <View
              style={[styles.tabLayer, !isPointsActive && styles.hiddenTab]}
              pointerEvents={isPointsActive ? 'auto' : 'none'}
            >
              <PointsScreen
                displayName={session.displayName}
                isAuthenticated={session.isAuthenticated}
                entries={pointsEntries}
                isLoading={isLoadingPoints}
                modes={compositionRoot.modeRegistry.findAll()}
                levelCatalogProvider={compositionRoot.levelCatalogProvider}
                onLoadLeaderboard={(input) =>
                  compositionRoot.loadLeaderboardUseCase.execute(input)
                }
                onListFriends={() => compositionRoot.manageFriendsUseCase.list()}
                onSendFriendInvitation={(username) =>
                  compositionRoot.manageFriendsUseCase.sendInvitation(username)
                }
                onAcceptFriendInvitation={(id) =>
                  compositionRoot.manageFriendsUseCase.acceptInvitation(id)
                }
                onDeclineFriendInvitation={(id) =>
                  compositionRoot.manageFriendsUseCase.declineInvitation(id)
                }
                onRemoveFriend={(id) =>
                  compositionRoot.manageFriendsUseCase.removeFriend(id)
                }
                modeIconResolver={compositionRoot.modeIconResolver}
                textCatalog={compositionRoot.textCatalog}
                themeController={compositionRoot.themeController}
                locale={locale}
                onBackHome={() => navigationHandlers.onSwitchToHomeTab()}
                onOpenSettings={() => navigationHandlers.onOpenSettings()}
                onOpenAuth={() => navigationHandlers.onOpenAuth('HOME')}
              />
            </View>
          ) : null}

          {showSettingsLayer && settingsView ? (
            <View
              style={[styles.tabLayer, !isSettingsActive && styles.hiddenTab]}
              pointerEvents={isSettingsActive ? 'auto' : 'none'}
            >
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
                onPressPlay={() => navigationHandlers.onSwitchToHomeTab()}
              />
            </View>
          ) : null}
        </View>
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

    if (activeScreen === 'LEVELS' && levelSelectionView) {
      const session = compositionRoot.sessionReader.getSnapshot();
      const onlineFooterActions: Readonly<Record<string, ReactNode>> = {
        sort: (
          <OnlineSortPanel
            create={compositionRoot.createOnlineSort}
            isAuthenticated={session.isAuthenticated}
            loadFriends={async () => {
              const res = await compositionRoot.manageFriendsUseCase.list();
              return res.ok ? res.data.friends : [];
            }}
            onOpenAuth={() => navigationHandlers.onOpenAuth('HOME')}
            textCatalog={compositionRoot.textCatalog}
            theme={theme}
            isDark={isDark}
            accentColor={levelSelectionView.accentColor}
            locale={locale}
            triggerVariant="card"
            triggerTestID="level-selection-online-button"
          />
        ),
      };
      const footerAction = Object.prototype.hasOwnProperty.call(
        onlineFooterActions,
        levelSelectionView.gameId,
      )
        ? onlineFooterActions[levelSelectionView.gameId]
        : undefined;
      return (
        <LevelSelectionScreen
          view={levelSelectionView}
          controller={compositionRoot.levelSelectionController}
          textCatalog={compositionRoot.textCatalog}
          themeController={compositionRoot.themeController}
          locale={locale}
          footerAction={footerAction}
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

    return (
      <HomeScreen
        view={homeView}
        controller={compositionRoot.homeController}
        textCatalog={compositionRoot.textCatalog}
        themeController={compositionRoot.themeController}
        locale={locale}
        modeIconResolver={compositionRoot.modeIconResolver}
        previewResolver={compositionRoot.previewAssetResolver}
        activeTab="PLAY"
      />
    );
  };

  return (
    <CellShapeProvider strategy={compositionRoot.cellShapeStrategy}>
      <SoundProvider player={compositionRoot.soundEffectPlayer}>
        <MotionRoot style={{ backgroundColor: theme.bg }}>
          {renderActiveScreen()}
        </MotionRoot>
      </SoundProvider>
    </CellShapeProvider>
  );
}

const styles = StyleSheet.create({
  tabHost: {
    flex: 1,
  },
  tabLayer: {
    flex: 1,
  },
  hiddenTab: {
    display: 'none',
  },
});
