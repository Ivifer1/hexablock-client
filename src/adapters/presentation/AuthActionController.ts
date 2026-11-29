import type {
  AuthGatewayErrorCode,
  AuthGatewayResult,
  IAuthActionController,
  IAuthGatewayPort,
  IAuthNavigationPort,
  IAuthValidationPolicy,
} from '../../application/ports';
import type { AuthScreenMode } from '../../application/value-objects';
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
  ACCOUNT_EXISTS: 'login.error_credentials',
  NETWORK: 'login.error_network',
  SERVER: 'common.error_server',
};

const REGISTER_ERROR_KEY_BY_CODE: Readonly<Record<AuthGatewayErrorCode, string>> = {
  INVALID_CREDENTIALS: 'common.error_server',
  ACCOUNT_EXISTS: 'register.error_exists',
  NETWORK: 'common.error_network',
  SERVER: 'common.error_server',
};

function hasFieldErrors(snapshot: AuthSnapshot): boolean {
  return Boolean(
    snapshot.fieldErrors.identifier ||
      snapshot.fieldErrors.password ||
      snapshot.fieldErrors.confirmPassword,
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
    const validated = this.state.update({ fieldErrors, formErrorKey: null });
    if (hasFieldErrors(validated)) {
      this.presenter.present(validated);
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
    this.presenter.present(
      this.state.update({
        status: 'IDLE',
        formErrorKey: errorMap[result.error],
      }),
    );
  }
}
