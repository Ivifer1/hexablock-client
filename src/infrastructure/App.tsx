import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import type {
  IAuthNavigationPort,
  IHomeNavigationPort,
  ILevelSelectionNavigationPort,
  ISettingsNavigationPort,
  ThemeMode,
} from '../application/ports';
import type {
  AuthEntryOrigin,
  AuthViewDTO,
  GameId,
  HomeViewDTO,
  LevelSelectionViewDTO,
  SettingsViewDTO,
} from '../application/value-objects';
import { AuthScreen } from './AuthScreen';
import { CompositionRoot } from './CompositionRoot';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from './homeModeRegistrations';
import { HomeScreen } from './HomeScreen';
import { useLocale } from './i18n/useLocale';
import { DEFAULT_LEVEL_SELECTION_FIXTURES } from './levelSelectionFixtures';
import { LevelSelectionScreen } from './LevelSelectionScreen';
import { SettingsScreen } from './SettingsScreen';
import { AppLoadingScreen } from './ui';

type ActiveScreen = 'HOME' | 'SETTINGS' | 'AUTH' | 'LEVELS';

const navigationHandlers: {
  onOpenSettings: () => void;
  onOpenAuth: (origin: AuthEntryOrigin) => void;
  onOpenLevels: (gameId: GameId) => void;
  onGoBackHome: () => void;
} = {
  onOpenSettings: () => undefined,
  onOpenAuth: () => undefined,
  onOpenLevels: () => undefined,
  onGoBackHome: () => undefined,
};

const homeNavigator: IHomeNavigationPort = {
  navigate: (destination, modeId) => {
    if (destination === 'SETTINGS') {
      navigationHandlers.onOpenSettings();
    } else if (destination === 'LOGIN') {
      navigationHandlers.onOpenAuth('HOME');
    } else if (destination === 'LEVELS') {
      const targetGameId = modeId ?? compositionRoot.homeSelectionPreference.load();
      if (targetGameId) {
        navigationHandlers.onOpenLevels(targetGameId);
      }
    }
    // Other destinations (DIRECT, RANKING) will be connected in subsequent screens.
  },
};

const settingsNavigator: ISettingsNavigationPort = {
  goBack: () => {
    navigationHandlers.onGoBackHome();
  },
  openLogin: () => {
    navigationHandlers.onOpenAuth('SETTINGS');
  },
};

const authNavigator: IAuthNavigationPort = {
  returnToOrigin: (origin) => {
    if (origin === 'SETTINGS') {
      navigationHandlers.onOpenSettings();
      return;
    }
    navigationHandlers.onGoBackHome();
  },
  continueAsGuest: () => {
    navigationHandlers.onGoBackHome();
  },
};

const levelSelectionNavigator: ILevelSelectionNavigationPort = {
  openLevel: () => {
    // Gameplay frame (Screen 09) will be connected in a subsequent phase.
  },
  goBack: () => {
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
  },
);
compositionRoot.initializeHome();

const BOOT_SPLASH_MS = 900;

export default function App() {
  const [isBooting, setIsBooting] = useState(true);
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('HOME');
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
  const locale = useLocale(compositionRoot.localeController);

  useEffect(() => {
    const bootTimer = setTimeout(() => {
      setIsBooting(false);
    }, BOOT_SPLASH_MS);

    navigationHandlers.onOpenSettings = () => {
      compositionRoot.initializeSettings('HOME');
      setActiveScreen('SETTINGS');
    };
    navigationHandlers.onOpenAuth = (origin) => {
      compositionRoot.initializeAuth('LOGIN', origin);
      setActiveScreen('AUTH');
    };
    navigationHandlers.onOpenLevels = (gameId) => {
      compositionRoot.initializeLevelSelection(gameId);
      setActiveScreen('LEVELS');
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
    return () => {
      clearTimeout(bootTimer);
      unsubscribeHome();
      unsubscribeSettings();
      unsubscribeAuth();
      unsubscribeLevels();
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
