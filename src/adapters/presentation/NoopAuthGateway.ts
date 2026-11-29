import type {
  AuthCredentials,
  AuthGatewayResult,
  IAuthGatewayPort,
} from '../../application/ports';

/**
 * Placeholder auth gateway used until the backend HTTP adapter is integrated.
 * Keeps auth non-functional while preserving full contract substitutability (LSP).
 */
export class NoopAuthGateway implements IAuthGatewayPort {
  public async login(_credentials: AuthCredentials): Promise<AuthGatewayResult> {
    return { ok: false, error: 'NETWORK' };
  }

  public async register(_credentials: AuthCredentials): Promise<AuthGatewayResult> {
    return { ok: false, error: 'NETWORK' };
  }
}
