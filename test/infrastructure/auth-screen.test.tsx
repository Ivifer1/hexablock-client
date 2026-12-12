import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import type {
  AuthGatewayResult,
  IAuthGatewayPort,
  IAuthNavigationPort,
} from '../../src/application/ports';
import type {
  AuthEntryOrigin,
  AuthScreenMode,
  AuthViewDTO,
} from '../../src/application/dtos';
import { AuthScreen } from '../../src/infrastructure/AuthScreen';
import { CompositionRoot } from '../../src/infrastructure/CompositionRoot';

interface AuthScreenHarnessOptions {
  readonly mode?: AuthScreenMode;
  readonly origin?: AuthEntryOrigin;
  readonly gateway?: IAuthGatewayPort;
  readonly locale?: 'es' | 'en';
}

function createAuthScreenHarness(options: AuthScreenHarnessOptions = {}) {
  const returnedOrigins: AuthEntryOrigin[] = [];
  let guestCount = 0;

  const authNavigator: IAuthNavigationPort = {
    returnToOrigin: (origin) => {
      returnedOrigins.push(origin);
    },
    continueAsGuest: () => {
      guestCount += 1;
    },
  };

  const root = new CompositionRoot([], undefined, undefined, {
    authNavigator,
    authGateway: options.gateway,
    initialLocale: options.locale ?? 'es',
  });
  root.initializeAuth(options.mode ?? 'LOGIN', options.origin ?? 'HOME');

  function TestHost() {
    const [view, setView] = useState<AuthViewDTO>(
      () => root.authOutput.current as AuthViewDTO,
    );
    const [locale, setLocale] = useState(() => root.localeController.getLocale());

    useEffect(() => {
      const unsubscribeAuth = root.authOutput.subscribe(setView);
      const unsubscribeLocale = root.localeController.subscribe(setLocale);
      return () => {
        unsubscribeAuth();
        unsubscribeLocale();
      };
    }, []);

    return (
      <AuthScreen
        view={view}
        formController={root.authFormController}
        actionController={root.authActionController}
        textCatalog={root.textCatalog}
        themeController={root.themeController}
        locale={locale}
        mockModeController={root.authMockModeController}
      />
    );
  }

  return {
    root,
    returnedOrigins,
    guestCalls: () => guestCount,
    render: async () => render(<TestHost />),
  };
}

describe('AuthScreen UI (03-login & 04-registro)', () => {
  it('should_render_login_elements_with_disabled_submit_and_masked_password_by_default', async () => {
    // Arrange & Act
    const harness = createAuthScreenHarness({ mode: 'LOGIN' });
    const screen = await harness.render();

    // Assert
    expect(screen.getByTestId('auth-brand-logo')).toBeTruthy();
    expect(screen.getByText('HexaBlock Suite')).toBeTruthy();
    const scrollStyles = screen.getByTestId('menu-screen-scroll').props
      .contentContainerStyle;
    expect(scrollStyles).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ justifyContent: 'center' }),
      ]),
    );
    expect(screen.getAllByText('Iniciar sesión').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Usuario')).toBeTruthy();
    expect(screen.getByTestId('auth-identifier-input').props.placeholder).toBe(
      'jugador_01',
    );
    expect(screen.getByText('Contraseña')).toBeTruthy();
    expect(screen.getByTestId('auth-password-input').props.placeholder).toBe(
      '••••••••',
    );
    expect(screen.getByTestId('auth-password-input').props.secureTextEntry).toBe(true);
    expect(screen.getByTestId('auth-submit-button').props.accessibilityState.disabled).toBe(
      true,
    );
    expect(screen.getByTestId('auth-switch-mode-button')).toBeTruthy();
    expect(screen.getByTestId('auth-guest-button')).toBeTruthy();
    expect(screen.queryByTestId('auth-confirm-password-input')).toBeNull();
  });

  it('should_toggle_password_visibility_when_eye_button_is_pressed', async () => {
    // Arrange
    const harness = createAuthScreenHarness({ mode: 'LOGIN' });
    const screen = await harness.render();

    // Act
    await fireEvent.press(screen.getByTestId('auth-password-visibility-toggle'));

    // Assert
    expect(screen.getByTestId('auth-password-input').props.secureTextEntry).toBe(false);
    expect(screen.getByLabelText('Ocultar contraseña')).toBeTruthy();
  });

  it('should_switch_to_register_show_hint_validate_fields_and_return_to_login_on_back', async () => {
    // Arrange
    const harness = createAuthScreenHarness({ mode: 'LOGIN' });
    const screen = await harness.render();

    // Act: switch to Register
    await fireEvent.press(screen.getByTestId('auth-switch-mode-button'));

    // Assert Register elements
    expect(screen.getByText('Confirmar contraseña')).toBeTruthy();
    expect(screen.getByTestId('auth-identifier-input').props.placeholder).toBe(
      'jugador_01',
    );
    expect(screen.getByTestId('auth-password-input').props.placeholder).toBe(
      '••••••••',
    );
    expect(screen.getByText('3–20 caracteres · minúsculas, números o _')).toBeTruthy();
    expect(screen.getByText('Mínimo 8 caracteres')).toBeTruthy();
    expect(screen.queryByTestId('auth-guest-button')).toBeNull();

    // Act: fill invalid short + mismatched passwords and submit
    await fireEvent.changeText(screen.getByTestId('auth-identifier-input'), 'leo');
    await fireEvent.changeText(screen.getByTestId('auth-password-input'), '1234');
    await fireEvent.changeText(screen.getByTestId('auth-confirm-password-input'), '5678');
    await act(async () => {
      await fireEvent.press(screen.getByTestId('auth-submit-button'));
    });

    // Assert inline errors + descriptive error banner
    expect(screen.getByTestId('auth-error-banner')).toBeTruthy();
    expect(
      screen.getByText('No se pudo crear la cuenta: revisa los campos marcados.'),
    ).toBeTruthy();
    expect(screen.getByTestId('auth-password-error').props.children).toBe(
      'La contraseña es demasiado corta',
    );
    expect(screen.getByTestId('auth-confirm-password-error').props.children).toBe(
      'Las contraseñas no coinciden',
    );

    // Act: press header back button -> returns to Login (BR-008-7)
    await fireEvent.press(screen.getByTestId('auth-back-button'));
    expect(screen.queryByTestId('auth-confirm-password-input')).toBeNull();
    expect(harness.returnedOrigins).toEqual([]);
  });

  it('should_show_network_error_from_failing_gateway_and_keep_guest_button_active', async () => {
    // Arrange
    const failingGateway: IAuthGatewayPort = {
      login: async () => ({ ok: false, error: 'NETWORK' }),
      register: async () => ({ ok: false, error: 'NETWORK' }),
    };
    const harness = createAuthScreenHarness({
      mode: 'LOGIN',
      gateway: failingGateway,
    });
    const screen = await harness.render();

    // Act
    await fireEvent.changeText(screen.getByTestId('auth-identifier-input'), 'player');
    await fireEvent.changeText(screen.getByTestId('auth-password-input'), 'password123');
    await act(async () => {
      await fireEvent.press(screen.getByTestId('auth-submit-button'));
    });

    // Assert
    expect(screen.getByTestId('auth-error-banner')).toBeTruthy();
    expect(
      screen.getByText(
        'No se pudo conectar. Puedes jugar sin cuenta y volver a intentarlo más tarde.',
      ),
    ).toBeTruthy();

    await fireEvent.press(screen.getByTestId('auth-guest-button'));
    expect(harness.guestCalls()).toBe(1);
  });

  it('should_lock_inputs_and_show_spinner_while_submitting', async () => {
    // Arrange
    const deferred: { resolve?: (value: AuthGatewayResult) => void } = {};
    const pendingGateway: IAuthGatewayPort = {
      login: () =>
        new Promise<AuthGatewayResult>((resolve) => {
          deferred.resolve = resolve;
        }),
      register: async () => ({ ok: false, error: 'NETWORK' }),
    };
    const harness = createAuthScreenHarness({
      mode: 'LOGIN',
      gateway: pendingGateway,
    });
    const screen = await harness.render();

    await fireEvent.changeText(screen.getByTestId('auth-identifier-input'), 'player');
    await fireEvent.changeText(screen.getByTestId('auth-password-input'), 'password123');

    // Act
    await act(async () => {
      await fireEvent.press(screen.getByTestId('auth-submit-button'));
    });

    // Assert loading state
    expect(screen.getByText('Entrando…')).toBeTruthy();
    expect(screen.getByTestId('auth-submit-spinner')).toBeTruthy();
    expect(screen.getByTestId('auth-identifier-input').props.editable).toBe(false);
    expect(screen.getByTestId('auth-password-input').props.editable).toBe(false);

    // Resolve
    await act(async () => {
      deferred.resolve?.({ ok: true, displayName: 'player' });
    });
    expect(harness.returnedOrigins).toEqual(['HOME']);
  });

  it('should_handle_android_hardware_back_and_english_locale', async () => {
    // Arrange
    const listenerHolder: { handler?: () => boolean | null | undefined } = {};
    const addListenerSpy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_eventName, handler) => {
        listenerHolder.handler = () =>
          handler({} as Parameters<typeof handler>[0]);
        return { remove: jest.fn() };
      });

    const harness = createAuthScreenHarness({
      mode: 'LOGIN',
      origin: 'SETTINGS',
      locale: 'en',
    });
    const screen = await harness.render();

    // Assert English texts
    expect(screen.getByText('Username')).toBeTruthy();
    expect(screen.getByText('Play without an account')).toBeTruthy();

    // Act: Android hardware back
    await act(async () => {
      listenerHolder.handler?.();
    });

    // Assert
    expect(harness.returnedOrigins).toEqual(['SETTINGS']);
    addListenerSpy.mockRestore();
  });

  it('should_fail_when_mock_is_off_and_authenticate_after_toggling_mock_on', async () => {
    // Arrange
    const harness = createAuthScreenHarness({ mode: 'LOGIN', origin: 'SETTINGS' });
    const screen = await harness.render();

    expect(screen.getByText('Mock: OFF')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('auth-identifier-input'), 'leo@correo.com');
    await fireEvent.changeText(screen.getByTestId('auth-password-input'), 'password123');

    // Act 1: submit with mock OFF -> network error
    await act(async () => {
      await fireEvent.press(screen.getByTestId('auth-submit-button'));
    });
    expect(screen.getByTestId('auth-error-banner')).toBeTruthy();
    expect(harness.returnedOrigins).toEqual([]);

    // Act 2: enable mock and submit again -> authenticates and returns to origin
    await fireEvent.press(screen.getByTestId('auth-mock-toggle-button'));
    expect(screen.getByText('Mock: ON')).toBeTruthy();

    await act(async () => {
      await fireEvent.press(screen.getByTestId('auth-submit-button'));
    });
    expect(harness.returnedOrigins).toEqual(['SETTINGS']);
    expect(harness.root.sessionReader.getSnapshot()).toEqual({
      isAuthenticated: true,
      displayName: 'leo',
    });
  });

  it('should_show_positive_feedback_for_available_username_and_matching_passwords_in_register', async () => {
    const availabilityGateway: IAuthGatewayPort = {
      login: async () => ({ ok: true, displayName: 'jugador_01' }),
      register: async () => ({ ok: true, displayName: 'jugador_01' }),
      checkUsernameAvailability: async (username) =>
        username === 'ocupado_01' ? 'TAKEN' : 'AVAILABLE',
    };
    const harness = createAuthScreenHarness({
      mode: 'REGISTER',
      gateway: availabilityGateway,
    });
    const screen = await harness.render();

    await fireEvent.changeText(screen.getByTestId('auth-identifier-input'), 'jugador_01');
    await act(async () => {
      fireEvent(screen.getByTestId('auth-identifier-input'), 'blur');
    });
    expect(screen.getByTestId('auth-identifier-success').props.children).toBe(
      'Usuario disponible',
    );

    await fireEvent.changeText(screen.getByTestId('auth-password-input'), 'secreta123');
    expect(screen.getByTestId('auth-password-success').props.children).toBe(
      'Contraseña válida',
    );

    await fireEvent.changeText(screen.getByTestId('auth-confirm-password-input'), 'secreta123');
    expect(screen.getByTestId('auth-confirm-password-success').props.children).toBe(
      'Las contraseñas coinciden',
    );

    await fireEvent.changeText(screen.getByTestId('auth-identifier-input'), 'ocupado_01');
    await act(async () => {
      fireEvent(screen.getByTestId('auth-identifier-input'), 'blur');
    });
    expect(screen.getByTestId('auth-identifier-error').props.children).toBe(
      'Este usuario ya está en uso',
    );
  });
});
