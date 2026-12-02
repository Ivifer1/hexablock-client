/**
 * In-memory holder for the active Bearer JWT returned by the backend.
 */
export class InMemoryTokenStore {
  private token: string | null = null;

  public getToken(): string | null {
    return this.token;
  }

  public setToken(token: string): void {
    this.token = token;
  }

  public clear(): void {
    this.token = null;
  }
}
