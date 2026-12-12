/**
 * @jest-environment node
 */
import {
  AuthActionController,
  AuthFormController,
  AuthPresenter,
  AuthStateHolder,
  DefaultAuthValidationPolicy,
  NoopAuthGateway,
} from '../../src/adapters/presentation';
import { AuthOutputStore } from '../../src/adapters/state';
import type {
  AuthCredentials,
  AuthGatewayResult,
  IAuthGatewayPort,
  IAuthNavigationPort,
} from '../../src/application/ports';
import type { AuthEntryOrigin, AuthScreenMode } from '../../src/application/dtos';

interface AuthTestHarness {
  readonly output: AuthOutputStore;
  readonly formController: AuthFormController;
  readonly actionController: AuthActionController;
  readonly returnedOrigins: AuthEntryOrigin[];
  readonly guestCalls: () => number;
  readonly loginCalls: AuthCredentials[];
  readonly registerCalls: AuthCredentials[];
}

function createAuthHarness(options?: {
  mode?: AuthScreenMode;
  origin?: AuthEntryOrigin;
  gateway?: IAuthGatewayPort;
  minPasswordLength?: number;
}): AuthTestHarness {
  const output = new AuthOutputStore();
  const state = new AuthStateHolder();
  const validationPolicy = new DefaultAuthValidationPolicy(
    options?.minPasswordLength,
  );
  const presenter = new AuthPresenter(output);
  const returnedOrigins: AuthEntryOrigin[] = [];
  let guestCount = 0;
  const loginCalls: AuthCredentials[] = [];
  const registerCalls: AuthCredentials[] = [];

  const navigation: IAuthNavigationPort = {
    returnToOrigin: (origin) => {
      returnedOrigins.push(origin);
    },
    continueAsGuest: () => {
      guestCount += 1;
    },
  };

  const defaultGateway: IAuthGatewayPort = {
    login: async (credentials) => {
      loginCalls.push(credentials);
      return { ok: true, displayName: credentials.identifier };
    },
    register: async (credentials) => {
      registerCalls.push(credentials);
      return { ok: true, displayName: credentials.identifier };
    },
  };

  const gateway = options?.gateway ?? defaultGateway;
  const formController = new AuthFormController(
    state,
    validationPolicy,
    presenter,
    gateway,
  );
  const actionController = new AuthActionController({
    state,
    validationPolicy,
    gateway,
    navigation,
    presenter,
  });

  presenter.present(state.reset(options?.mode ?? 'LOGIN', options?.origin ?? 'HOME'));

  return {
    output,
    formController,
    actionController,
    returnedOrigins,
    guestCalls: () => guestCount,
    loginCalls,
    registerCalls,
  };
}

describe('Auth presentation adapters (UC-008)', () => {
  it('should_disable_submit_when_fields_are_empty_and_login_when_valid', async () => {
    // Arrange
    const harness = createAuthHarness({ mode: 'LOGIN', origin: 'SETTINGS' });

    // Assert initial idle state
    expect(harness.output.current?.canSubmit).toBe(false);
    expect(harness.output.current?.showGuestAction).toBe(true);
    expect(harness.output.current?.title.key).toBe('login.title');

    // Act
    harness.formController.setIdentifier('  leonardo  ');
    expect(harness.output.current?.canSubmit).toBe(false);
    harness.formController.setPassword('secret123');
    expect(harness.output.current?.canSubmit).toBe(true);

    await harness.actionController.submit();

    // Assert
    expect(harness.loginCalls).toEqual([
      { identifier: 'leonardo', password: 'secret123' },
    ]);
    expect(harness.returnedOrigins).toEqual(['SETTINGS']);
    expect(harness.output.current?.status).toBe('IDLE');
  });

  it('should_toggle_password_visibility_independently_when_requested', () => {
    // Arrange
    const harness = createAuthHarness({ mode: 'REGISTER' });

    // Assert default masked (BR-008-1)
    expect(harness.output.current?.isPasswordVisible).toBe(false);
    expect(harness.output.current?.isConfirmPasswordVisible).toBe(false);

    // Act
    harness.formController.togglePasswordVisibility();

    // Assert
    expect(harness.output.current?.isPasswordVisible).toBe(true);
    expect(harness.output.current?.isConfirmPasswordVisible).toBe(false);

    harness.formController.toggleConfirmPasswordVisibility();
    expect(harness.output.current?.isConfirmPasswordVisible).toBe(true);
  });

  it('should_validate_empty_short_and_mismatch_fields_when_registering', async () => {
    // Arrange
    const harness = createAuthHarness({ mode: 'REGISTER' });

    // Act: blur empty identifier
    harness.formController.validateField('identifier');
    expect(harness.output.current?.fieldErrors.identifier?.key).toBe(
      'common.error_empty',
    );

    // Act: short password + mismatch
    harness.formController.setIdentifier('ana');
    harness.formController.setPassword('12345');
    harness.formController.setConfirmPassword('123456');
    await harness.actionController.submit();

    // Assert: gateway not called, local errors shown
    expect(harness.registerCalls).toHaveLength(0);
    expect(harness.output.current?.fieldErrors.identifier).toBeNull();
    expect(harness.output.current?.fieldErrors.password?.key).toBe(
      'register.error_short',
    );
    expect(harness.output.current?.fieldErrors.confirmPassword?.key).toBe(
      'register.error_mismatch',
    );
  });

  it('should_lock_form_and_ignore_duplicate_submit_while_submitting', async () => {
    // Arrange
    const deferred: { resolve?: (value: AuthGatewayResult) => void } = {};
    let calls = 0;
    const pendingGateway: IAuthGatewayPort = {
      login: () => {
        calls += 1;
        return new Promise<AuthGatewayResult>((resolve) => {
          deferred.resolve = resolve;
        });
      },
      register: async () => ({ ok: false, error: 'NETWORK' }),
    };
    const harness = createAuthHarness({ mode: 'LOGIN', gateway: pendingGateway });
    harness.formController.setIdentifier('ana');
    harness.formController.setPassword('password123');

    // Act: trigger first submit, then try editing and submitting again while pending
    const firstSubmit = harness.actionController.submit();
    expect(harness.output.current?.status).toBe('SUBMITTING');
    expect(harness.output.current?.canSubmit).toBe(false);
    expect(harness.output.current?.submitLabel.key).toBe('login.submitting');

    harness.formController.setIdentifier('mutated');
    await harness.actionController.submit();

    // Assert: edits and duplicate submit ignored
    expect(harness.output.current?.identifier).toBe('ana');
    expect(calls).toBe(1);

    // Resolve and verify completion
    deferred.resolve?.({ ok: true, displayName: 'ana' });
    await firstSubmit;
    expect(harness.output.current?.status).toBe('IDLE');
    expect(harness.returnedOrigins).toEqual(['HOME']);
  });

  it('should_map_login_gateway_errors_without_blocking_guest_action', async () => {
    // Arrange
    let nextError: 'INVALID_CREDENTIALS' | 'NETWORK' | 'SERVER' =
      'INVALID_CREDENTIALS';
    const failingGateway: IAuthGatewayPort = {
      login: async () => ({ ok: false, error: nextError }),
      register: async () => ({ ok: false, error: 'NETWORK' }),
    };
    const harness = createAuthHarness({ mode: 'LOGIN', gateway: failingGateway });
    harness.formController.setIdentifier('ana');
    harness.formController.setPassword('wrongpass');

    // Act & Assert: invalid credentials
    await harness.actionController.submit();
    expect(harness.output.current?.formError?.key).toBe('login.error_credentials');

    // Act & Assert: network error
    nextError = 'NETWORK';
    await harness.actionController.submit();
    expect(harness.output.current?.formError?.key).toBe('login.error_network');

    // Act & Assert: server error
    nextError = 'SERVER';
    await harness.actionController.submit();
    expect(harness.output.current?.formError?.key).toBe('common.error_server');

    // Act & Assert: guest action always works (BR-008-4)
    harness.actionController.continueAsGuest();
    expect(harness.guestCalls()).toBe(1);
  });

  it('should_preserve_typed_fields_when_register_returns_account_exists', async () => {
    // Arrange
    const duplicateGateway: IAuthGatewayPort = {
      login: async () => ({ ok: false, error: 'NETWORK' }),
      register: async () => ({ ok: false, error: 'ACCOUNT_EXISTS' }),
    };
    const harness = createAuthHarness({
      mode: 'REGISTER',
      gateway: duplicateGateway,
    });
    harness.formController.setIdentifier('existing_user');
    harness.formController.setPassword('password123');
    harness.formController.setConfirmPassword('password123');

    // Act
    await harness.actionController.submit();

    // Assert (BR-008-6)
    expect(harness.output.current?.formError?.key).toBe('register.error_exists');
    expect(harness.output.current?.fieldErrors.identifier?.key).toBe(
      'register.error_username_taken',
    );
    expect(harness.output.current?.identifier).toBe('existing_user');
    expect(harness.output.current?.password).toBe('password123');
    expect(harness.output.current?.confirmPassword).toBe('password123');
  });

  it('should_report_success_feedback_for_available_username_and_matching_passwords', async () => {
    // Arrange
    const availabilityGateway: IAuthGatewayPort = {
      login: async () => ({ ok: true, displayName: 'new_player' }),
      register: async () => ({ ok: true, displayName: 'new_player' }),
      checkUsernameAvailability: async (username) =>
        username === 'taken_user' ? 'TAKEN' : 'AVAILABLE',
    };
    const harness = createAuthHarness({
      mode: 'REGISTER',
      gateway: availabilityGateway,
    });

    // Act: typing valid username does not mark available until backend confirms
    harness.formController.setIdentifier('new_player');
    expect(harness.output.current?.fieldSuccess.identifier).toBeNull();

    // Act: validate available username
    harness.formController.validateField('identifier');
    await Promise.resolve();

    // Assert available feedback
    expect(harness.output.current?.usernameAvailability).toBe('AVAILABLE');
    expect(harness.output.current?.fieldSuccess.identifier?.key).toBe(
      'register.identifier_available',
    );

    // Act: validate taken username
    harness.formController.setIdentifier('taken_user');
    harness.formController.validateField('identifier');
    await Promise.resolve();

    expect(harness.output.current?.usernameAvailability).toBe('TAKEN');
    expect(harness.output.current?.fieldErrors.identifier?.key).toBe(
      'register.error_username_taken',
    );

    // Act: passwords mismatch then match
    harness.formController.setPassword('password123');
    harness.formController.setConfirmPassword('password999');
    expect(harness.output.current?.fieldErrors.confirmPassword?.key).toBe(
      'register.error_mismatch',
    );
    expect(harness.output.current?.fieldSuccess.confirmPassword).toBeNull();

    harness.formController.setConfirmPassword('password123');
    expect(harness.output.current?.fieldErrors.confirmPassword).toBeNull();
    expect(harness.output.current?.fieldSuccess.confirmPassword?.key).toBe(
      'register.confirm_match',
    );
  });

  it('should_set_descriptive_form_error_when_register_validation_blocks_submit', async () => {
    const harness = createAuthHarness({ mode: 'REGISTER' });
    harness.formController.setIdentifier('Bad User!');
    harness.formController.setPassword('password123');
    harness.formController.setConfirmPassword('password123');

    await harness.actionController.submit();

    expect(harness.registerCalls).toHaveLength(0);
    expect(harness.output.current?.formError?.key).toBe(
      'register.error_cannot_create_username',
    );
  });

  it('should_return_to_login_from_register_and_to_origin_from_login_when_going_back', () => {
    // Arrange
    const harness = createAuthHarness({ mode: 'LOGIN', origin: 'SETTINGS' });

    // Act: switch to REGISTER then press back
    harness.actionController.switchMode('REGISTER');
    expect(harness.output.current?.mode).toBe('REGISTER');
    expect(harness.output.current?.showGuestAction).toBe(false);

    harness.actionController.goBack();
    expect(harness.output.current?.mode).toBe('LOGIN');
    expect(harness.returnedOrigins).toEqual([]);

    // Act: press back again on LOGIN
    harness.actionController.goBack();
    expect(harness.returnedOrigins).toEqual(['SETTINGS']);
  });

  it('should_return_network_error_without_throwing_when_using_noop_auth_gateway', async () => {
    // Arrange
    const gateway = new NoopAuthGateway();

    // Act
    const loginResult = await gateway.login({
      identifier: 'player',
      password: 'password123',
    });
    const registerResult = await gateway.register({
      identifier: 'player',
      password: 'password123',
    });

    // Assert
    expect(loginResult).toEqual({ ok: false, error: 'NETWORK' });
    expect(registerResult).toEqual({ ok: false, error: 'NETWORK' });
  });
});
