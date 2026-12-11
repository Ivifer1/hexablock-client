export type HttpFetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface HttpResponse<T> {
  readonly ok: boolean;
  readonly status: number;
  readonly data: T | null;
}

export interface HttpClientConfig {
  readonly baseUrl: string;
  readonly getToken?: () => string | null;
  readonly fetchFn?: HttpFetch;
}

/**
 * Lightweight JSON HTTP client adapter using the standard Fetch API.
 */
export class HttpClient {
  private readonly baseUrl: string;
  private readonly getToken?: () => string | null;
  private readonly fetchFn: HttpFetch;

  public constructor(config: HttpClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.getToken = config.getToken;
    this.fetchFn = config.fetchFn ?? ((input, init) => fetch(input, init));
  }

  public get<T>(path: string): Promise<HttpResponse<T>> {
    return this.request<T>('GET', path);
  }

  public post<T>(path: string, body: unknown): Promise<HttpResponse<T>> {
    return this.request<T>('POST', path, body);
  }

  public put<T>(path: string, body: unknown): Promise<HttpResponse<T>> {
    return this.request<T>('PUT', path, body);
  }

  public delete<T>(path: string): Promise<HttpResponse<T>> {
    return this.request<T>('DELETE', path);
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
  ): Promise<HttpResponse<T>> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const token = this.getToken?.();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await this.fetchFn(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await this.parseJson<T>(response);
    return { ok: response.ok, status: response.status, data };
  }

  private async parseJson<T>(response: Response): Promise<T | null> {
    try {
      return (await response.json()) as T;
    } catch {
      return null;
    }
  }
}
