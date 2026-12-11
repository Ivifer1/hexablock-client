export type HttpFetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface HttpResponse<T> {
  readonly ok: boolean;
  readonly status: number;
  readonly data: T | null;
}

export interface HttpRequestOptions {
  readonly timeoutMs?: number;
}

export interface HttpClientConfig {
  readonly baseUrl: string;
  readonly getToken?: () => string | null;
  readonly fetchFn?: HttpFetch;
  readonly timeoutMs?: number;
}

/**
 * Lightweight JSON HTTP client adapter using the standard Fetch API.
 */
export class HttpClient {
  private readonly baseUrl: string;
  private readonly getToken?: () => string | null;
  private readonly fetchFn: HttpFetch;
  private readonly defaultTimeoutMs?: number;

  public constructor(config: HttpClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.getToken = config.getToken;
    this.fetchFn = config.fetchFn ?? ((input, init) => fetch(input, init));
    this.defaultTimeoutMs = config.timeoutMs;
  }

  public get<T>(path: string, options?: HttpRequestOptions): Promise<HttpResponse<T>> {
    return this.request<T>('GET', path, undefined, options);
  }

  public post<T>(
    path: string,
    body: unknown,
    options?: HttpRequestOptions,
  ): Promise<HttpResponse<T>> {
    return this.request<T>('POST', path, body, options);
  }

  public put<T>(
    path: string,
    body: unknown,
    options?: HttpRequestOptions,
  ): Promise<HttpResponse<T>> {
    return this.request<T>('PUT', path, body, options);
  }

  public delete<T>(path: string): Promise<HttpResponse<T>> {
    return this.request<T>('DELETE', path);
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
    options?: HttpRequestOptions,
  ): Promise<HttpResponse<T>> {
    const headers = this.buildHeaders(body);
    const { signal, cleanup } = this.createTimeout(options?.timeoutMs ?? this.defaultTimeoutMs);

    try {
      const response = await this.fetchFn(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        ...(signal ? { signal } : {}),
      });
      const data = await this.parseJson<T>(response);
      return { ok: response.ok, status: response.status, data };
    } finally {
      cleanup();
    }
  }

  private buildHeaders(body?: unknown): Record<string, string> {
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
    return headers;
  }

  private createTimeout(timeoutMs?: number): {
    readonly signal?: AbortSignal;
    readonly cleanup: () => void;
  } {
    if (!timeoutMs || timeoutMs <= 0 || typeof AbortController === 'undefined') {
      return { cleanup: () => undefined };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return {
      signal: controller.signal,
      cleanup: () => clearTimeout(timer),
    };
  }

  private async parseJson<T>(response: Response): Promise<T | null> {
    try {
      return (await response.json()) as T;
    } catch {
      return null;
    }
  }
}
