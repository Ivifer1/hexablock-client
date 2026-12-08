/**
 * Persistence boundary for storing the active authentication token across restarts.
 */
export interface ITokenStoragePort {
  loadToken(): Promise<string | null>;
  saveToken(token: string): Promise<void>;
  clearToken(): Promise<void>;
}
