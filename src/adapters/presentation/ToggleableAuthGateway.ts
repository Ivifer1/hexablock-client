import type {
  AuthCredentials,
  AuthGatewayResult,
  IAuthGatewayPort,
  IAuthMockModeController,
} from '../../application/ports';

/**
 * Proxy gateway that routes auth requests to either the mock gateway
 * (when mock mode is enabled) or the fallback gateway (disabled by default).
 */
export class ToggleableAuthGateway implements IAuthGatewayPort {
  public constructor(
    private readonly mockMode: IAuthMockModeController,
    private readonly mockGateway: IAuthGatewayPort,
    private readonly fallbackGateway: IAuthGatewayPort,
  ) {}

  public login(credentials: AuthCredentials): Promise<AuthGatewayResult> {
    return this.resolveGateway().login(credentials);
  }

  public register(credentials: AuthCredentials): Promise<AuthGatewayResult> {
    return this.resolveGateway().register(credentials);
  }

  private resolveGateway(): IAuthGatewayPort {
    return this.mockMode.isMockEnabled() ? this.mockGateway : this.fallbackGateway;
  }
}
