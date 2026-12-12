import type {
  AuthGatewayErrorCode,
  AuthGatewayResult,
  IAuthActionController,
  IAuthGatewayPort,
  IAuthNavigationPort,
  IAuthValidationPolicy,
} from '../../application/ports';
import type { AuthScreenMode } from '../../application/dtos';
import type { IAuthPresenter } from './AuthPresenter';
import type { AuthSnapshot, AuthStateHolder } from './AuthStateHolder';

export interface AuthActionControllerDeps {
  readonly state: AuthStateHolder;
  readonly validationPolicy: IAuthValidationPolicy;
  readonly gateway: IAuthGatewayPort;
  readonly navigation: IAuthNavigationPort;
  readonly presenter: IAuthPresenter;
}

const LOGIN_ERROR_KEY_BY_CODE: Readonly<Record<AuthGatewayErrorCode, string>> = {
  INVALID_CREDENTIALS: 'login.error_credentials',
  INVALID_INPUT: 'login.error_credentials',
  ACCOUNT_EXISTS: 'login.error_credentials',
  NETWORK: 'login.error_network',
  SERVER: 'common.error_server',
};

const REGISTER_ERROR_KEY_BY_CODE: Readonly<Record<AuthGatewayErrorCode, string>> = {
  INVALID_CREDENTIALS: 'register.error_invalid_input',
  INVALID_INPUT: 'register.error_invalid_input',
  ACCOUNT_EXISTS: 'register.error_exists',
  NETWORK: 'register.error_network',
  SERVER: 'register.error_server',
};

function hasFieldErrors(snapshot: AuthSnapshot): boolean {
  return Boolean(
    snapshot.fieldErrors.identifier ||
      snapshot.fieldErrors.password ||
      snapshot.fieldErrors.confirmPassword,
  );
}

const REGISTER_SUMMARY_BY_FIELD_ERROR: Readonly<Record<string, string>> = {
  'register.error_invalid_username': 'register.error_cannot_create_username',
  'register.error_username_taken': 'register.error_exists',
  'register.error_short': 'register.error_cannot_create_password',
  'register.error_mismatch': 'register.error_cannot_create_mismatch',
};

function resolveValidationSummaryError(snapshot: AuthSnapshot): string | null {
  if (snapshot.mode !== 'REGISTER') return null;

  const activeErrorKeys = [
    snapshot.fieldErrors.identifier,
    snapshot.fieldErrors.password,
    snapshot.fieldErrors.confirmPassword,
  ].filter((key): key is string => Boolean(key));

  if (activeErrorKeys.length === 0) return null;
  if (activeErrorKeys.length > 1) return 'register.error_cannot_create_fields';

  return (
    REGISTER_SUMMARY_BY_FIELD_ERROR[activeErrorKeys[0]] ??
    'register.error_cannot_create_fields'
  );
}

export class AuthActionController implements IAuthActionController {
  private readonly state: AuthStateHolder;
  private readonly validationPolicy: IAuthValidationPolicy;
  private readonly gateway: IAuthGatewayPort;
  private readonly navigation: IAuthNavigationPort;
  private readonly presenter: IAuthPresenter;

  public constructor(deps: AuthActionControllerDeps) {
    this.state = deps.state;
    this.validationPolicy = deps.validationPolicy;
    this.gateway = deps.gateway;
    this.navigation = deps.navigation;
    this.presenter = deps.presenter;
  }

  public async submit(): Promise<void> {
    const current = this.state.getSnapshot();
    if (current.status === 'SUBMITTING') return;

    const fieldErrors = this.validationPolicy.validateForm(current.mode, {
      identifier: current.identifier,
      password: current.password,
      confirmPassword: current.confirmPassword,
    });
    const mergedFieldErrors =
      current.mode === 'REGISTER' &&
      !fieldErrors.identifier &&
      current.usernameAvailability === 'TAKEN'
        ? { ...fieldErrors, identifier: 'register.error_username_taken' }
        : fieldErrors;
    const validated = this.state.update({
      fieldErrors: mergedFieldErrors,
      formErrorKey: null,
    });
    if (hasFieldErrors(validated)) {
      const summaryError = resolveValidationSummaryError(validated);
      this.presenter.present(
        summaryError
          ? this.state.update({ formErrorKey: summaryError })
          : validated,
      );
      return;
    }

    this.presenter.present(this.state.update({ status: 'SUBMITTING', formErrorKey: null }));
    const result = await this.executeGateway(validated);
    this.handleGatewayResult(validated, result);
  }

  public switchMode(mode: AuthScreenMode): void {
    const current = this.state.getSnapshot();
    if (current.status === 'SUBMITTING') return;
    this.presenter.present(this.state.reset(mode, current.origin));
  }

  public continueAsGuest(): void {
    this.navigation.continueAsGuest();
  }

  public goBack(): void {
    const current = this.state.getSnapshot();
    if (current.mode === 'REGISTER') {
      this.presenter.present(this.state.reset('LOGIN', current.origin));
      return;
    }
    this.navigation.returnToOrigin(current.origin);
  }

  private async executeGateway(snapshot: AuthSnapshot): Promise<AuthGatewayResult> {
    const credentials = {
      identifier: snapshot.identifier.trim(),
      password: snapshot.password,
    };

    try {
      return snapshot.mode === 'REGISTER'
        ? await this.gateway.register(credentials)
        : await this.gateway.login(credentials);
    } catch {
      return { ok: false, error: 'SERVER' };
    }
  }

  private handleGatewayResult(
    submitted: AuthSnapshot,
    result: AuthGatewayResult,
  ): void {
    if (result.ok) {
      this.presenter.present(this.state.update({ status: 'IDLE', formErrorKey: null }));
      this.navigation.returnToOrigin(
        submitted.mode === 'REGISTER' ? 'HOME' : submitted.origin,
      );
      return;
    }

    const errorMap =
      submitted.mode === 'REGISTER'
        ? REGISTER_ERROR_KEY_BY_CODE
        : LOGIN_ERROR_KEY_BY_CODE;
    const current = this.state.getSnapshot();
    const isUsernameTaken =
      submitted.mode === 'REGISTER' && result.error === 'ACCOUNT_EXISTS';
    this.presenter.present(
      this.state.update({
        status: 'IDLE',
        formErrorKey: errorMap[result.error],
        ...(isUsernameTaken
          ? {
              usernameAvailability: 'TAKEN',
              fieldErrors: {
                ...current.fieldErrors,
                identifier: 'register.error_username_taken',
              },
            }
          : {}),
      }),
    );
  }
}
