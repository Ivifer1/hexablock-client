import type {
  AuthCredentials,
  AuthGatewayResult,
  IAuthGatewayPort,
  UsernameAvailabilityResult,
} from '../../application/ports';
import type { InMemoryHomeSessionReader } from './InMemoryHomeSessionReader';

function extractDisplayName(identifier: string): string {
  const trimmed = identifier.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex > 0) {
    return trimmed.slice(0, atIndex);
  }
  return trimmed;
}

/**
 * Temporary mock auth gateway for UI previewing (Home/Settings authenticated states)
 * until the real backend HTTP adapter is connected in CompositionRoot.
 */
export class MockAuthGateway implements IAuthGatewayPort {
  public constructor(
    private readonly sessionReader?: InMemoryHomeSessionReader,
  ) {}

  public async login(credentials: AuthCredentials): Promise<AuthGatewayResult> {
    const displayName = extractDisplayName(credentials.identifier);
    this.sessionReader?.setSnapshot({
      isAuthenticated: true,
      displayName,
    });
    return { ok: true, displayName };
  }

  public async register(credentials: AuthCredentials): Promise<AuthGatewayResult> {
    const displayName = extractDisplayName(credentials.identifier);
    this.sessionReader?.setSnapshot({
      isAuthenticated: true,
      displayName,
    });
    return { ok: true, displayName };
  }

  public async checkUsernameAvailability(
    _username: string,
  ): Promise<UsernameAvailabilityResult> {
    return 'AVAILABLE';
  }
}
