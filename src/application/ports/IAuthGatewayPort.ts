export interface AuthCredentials {
  readonly identifier: string;
  readonly password: string;
}

export type AuthGatewayErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_EXISTS'
  | 'NETWORK'
  | 'SERVER';

export type AuthGatewayResult =
  | { readonly ok: true; readonly displayName: string }
  | { readonly ok: false; readonly error: AuthGatewayErrorCode };

export interface IAuthGatewayPort {
  login(credentials: AuthCredentials): Promise<AuthGatewayResult>;
  register(credentials: AuthCredentials): Promise<AuthGatewayResult>;
}
