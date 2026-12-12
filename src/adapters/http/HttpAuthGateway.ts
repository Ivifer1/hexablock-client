import type {
  AuthCredentials,
  AuthGatewayErrorCode,
  AuthGatewayResult,
  IAuthGatewayPort,
  UsernameAvailabilityResult,
} from '../../application/ports';
import type { InMemoryHomeSessionReader } from '../presentation/InMemoryHomeSessionReader';
import type { HttpClient } from './http-client';
import type { ITokenStore } from './InMemoryTokenStore';

interface RemoteAuthUser {
  readonly id: string;
  readonly username: string;
  readonly role: string;
}

interface RemoteAuthResponse {
  readonly user: RemoteAuthUser;
  readonly accessToken: string;
  readonly expiresIn: number;
}

interface RemoteUsernameAvailabilityResponse {
  readonly username: string;
  readonly available: boolean;
}

export interface HttpAuthGatewayConfig {
  readonly httpClient: HttpClient;
  readonly tokenStore: ITokenStore;
  readonly sessionReader?: InMemoryHomeSessionReader;
}

/**
 * HTTP adapter implementing IAuthGatewayPort against /api/v1/auth/*.
 */
export class HttpAuthGateway implements IAuthGatewayPort {
  private readonly httpClient: HttpClient;
  private readonly tokenStore: ITokenStore;
  private readonly sessionReader?: InMemoryHomeSessionReader;

  public constructor(config: HttpAuthGatewayConfig) {
    this.httpClient = config.httpClient;
    this.tokenStore = config.tokenStore;
    this.sessionReader = config.sessionReader;
  }

  public login(credentials: AuthCredentials): Promise<AuthGatewayResult> {
    return this.authenticate('/api/v1/auth/login', credentials, 'login');
  }

  public register(credentials: AuthCredentials): Promise<AuthGatewayResult> {
    return this.authenticate('/api/v1/auth/register', credentials, 'register');
  }

  public async checkUsernameAvailability(
    username: string,
  ): Promise<UsernameAvailabilityResult> {
    const trimmed = username.trim();
    if (trimmed.length === 0) {
      return 'UNKNOWN';
    }
    try {
      const response = await this.httpClient.get<RemoteUsernameAvailabilityResponse>(
        `/api/v1/auth/availability?username=${encodeURIComponent(trimmed)}`,
      );
      if (response.ok && typeof response.data?.available === 'boolean') {
        return response.data.available ? 'AVAILABLE' : 'TAKEN';
      }
      return 'UNKNOWN';
    } catch {
      return 'UNKNOWN';
    }
  }

  public async restoreSession(): Promise<boolean> {
    if (!this.tokenStore.getToken()) {
      await this.tokenStore.hydrate?.();
    }
    if (!this.tokenStore.getToken()) {
      return false;
    }

    try {
      const response = await this.httpClient.get<RemoteAuthUser>('/api/v1/auth/me');
      if (response.ok && response.data?.username) {
        this.sessionReader?.setSnapshot({
          isAuthenticated: true,
          displayName: response.data.username,
        });
        return true;
      }
      if (response.status === 401) {
        this.clearSession();
      }
      return false;
    } catch {
      return false;
    }
  }

  private async authenticate(
    path: string,
    credentials: AuthCredentials,
    mode: 'login' | 'register',
  ): Promise<AuthGatewayResult> {
    try {
      const response = await this.httpClient.post<RemoteAuthResponse>(path, {
        username: credentials.identifier.trim(),
        password: credentials.password,
      });

      if (response.ok && response.data?.accessToken && response.data.user?.username) {
        this.tokenStore.setToken(response.data.accessToken);
        this.sessionReader?.setSnapshot({
          isAuthenticated: true,
          displayName: response.data.user.username,
        });
        return { ok: true, displayName: response.data.user.username };
      }

      return { ok: false, error: this.mapErrorStatus(response.status, mode) };
    } catch {
      return { ok: false, error: 'NETWORK' };
    }
  }

  private mapErrorStatus(status: number, mode: 'login' | 'register'): AuthGatewayErrorCode {
    if (status === 409) {
      return 'ACCOUNT_EXISTS';
    }
    if (status === 401 || (status === 400 && mode === 'login')) {
      return 'INVALID_CREDENTIALS';
    }
    if (status === 400) {
      return 'INVALID_INPUT';
    }
    return 'SERVER';
  }

  private clearSession(): void {
    this.tokenStore.clear();
    this.sessionReader?.setSnapshot({
      isAuthenticated: false,
      displayName: null,
    });
  }
}
