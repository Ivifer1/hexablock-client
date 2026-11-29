import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import type {
  IAuthNavigationPort,
  IHomeNavigationPort,
  ISettingsNavigationPort,
  ThemeMode,
} from '../application/ports';
import type {
  AuthEntryOrigin,
  AuthViewDTO,
  HomeViewDTO,
  SettingsViewDTO,
} from '../application/value-objects';
import { AuthScreen } from './AuthScreen';
import { CompositionRoot } from './CompositionRoot';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from './homeModeRegistrations';
import { HomeScreen } from './HomeScreen';
import { useLocale } from './i18n/useLocale';
import { SettingsScreen } from './SettingsScreen';
import { AppLoadingScreen } from './ui';

type ActiveScreen = 'HOME' | 'SETTINGS' | 'AUTH';

const navigationHandlers: {
  onOpenSettings: () => void;
  onOpenAuth: (origin: AuthEntryOrigin) => void;
  onGoBackHome: () => void;
} = {
  onOpenSettings: () => undefined,
  onOpenAuth: () => undefined,
  onGoBackHome: () => undefined,
};

const homeNavigator: IHomeNavigationPort = {
  navigate: (destination) => {
    if (destination === 'SETTINGS') {
      navigationHandlers.onOpenSettings();
    } else if (destination === 'LOGIN') {
      navigationHandlers.onOpenAuth('HOME');
    }
    // Other destinations (DIRECT, LEVELS, RANKING) will be connected by React Navigation.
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

const initialThemeMode: ThemeMode =
  Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';

const compositionRoot = new CompositionRoot(
  DEFAULT_HOME_MODE_REGISTRATIONS,
  homeNavigator,
  undefined,
  { initialThemeMode, settingsNavigator, authNavigator },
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
    navigationHandlers.onGoBackHome = () => {
      compositionRoot.initializeHome();
      setActiveScreen('HOME');
    };

    const unsubscribeHome = compositionRoot.homeOutput.subscribe(setHomeView);
    const unsubscribeSettings = compositionRoot.settingsOutput.subscribe(setSettingsView);
    const unsubscribeAuth = compositionRoot.authOutput.subscribe(setAuthView);
    return () => {
      clearTimeout(bootTimer);
      unsubscribeHome();
      unsubscribeSettings();
      unsubscribeAuth();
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
