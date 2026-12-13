import { HttpBackendStatusAdapter, HttpClient, type HttpFetch } from '../../src/adapters/http';

function mockResponse(ok: boolean, status = ok ? 200 : 503): Response {
  return {
    ok,
    status,
    json: async () => ({ status: ok ? 'ok' : 'error' }),
  } as unknown as Response;
}

describe('HttpBackendStatusAdapter', () => {
  it('should_start_connecting_and_transition_to_online_when_remote_health_succeeds', async () => {
    // Arrange
    const calledUrls: string[] = [];
    const fetchFn: HttpFetch = async (input) => {
      calledUrls.push(input);
      return mockResponse(true, 200);
    };
    const httpClient = new HttpClient({
      baseUrl: 'https://hexablock-backend.onrender.com',
      fetchFn,
    });
    const adapter = new HttpBackendStatusAdapter({
      baseUrl: 'https://hexablock-backend.onrender.com',
      httpClient,
      timeoutMs: 5_000,
    });
    const initialStatus = adapter.getStatus();

    // Act
    const result = await adapter.checkHealth();

    // Assert
    expect(initialStatus).toBe('CONNECTING');
    expect(result).toBe('ONLINE');
    expect(adapter.getStatus()).toBe('ONLINE');
    expect(calledUrls).toEqual(['https://hexablock-backend.onrender.com/health']);
  });

  it('should_transition_to_offline_when_remote_health_fails_or_throws', async () => {
    // Arrange
    const fetchFn: HttpFetch = async () => {
      throw new Error('Network error');
    };
    const httpClient = new HttpClient({
      baseUrl: 'https://hexablock-backend.onrender.com',
      fetchFn,
    });
    const adapter = new HttpBackendStatusAdapter({
      baseUrl: 'https://hexablock-backend.onrender.com',
      httpClient,
      timeoutMs: 5_000,
    });

    // Act
    const result = await adapter.checkHealth();

    // Assert
    expect(result).toBe('OFFLINE');
    expect(adapter.getStatus()).toBe('OFFLINE');
  });

  it('should_report_local_without_pinging_health_when_url_is_localhost_or_lan', async () => {
    // Arrange
    const fetchFn = jest.fn<ReturnType<HttpFetch>, Parameters<HttpFetch>>();
    const urls = [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://192.168.68.57:3000',
      'http://172.16.0.111:3000',
      'http://10.13.104.47:3000',
    ];

    // Act & Assert
    for (const url of urls) {
      const httpClient = new HttpClient({ baseUrl: url, fetchFn });
      const adapter = new HttpBackendStatusAdapter({ baseUrl: url, httpClient });

      expect(adapter.getStatus()).toBe('LOCAL');
      await expect(adapter.checkHealth()).resolves.toBe('LOCAL');
    }

    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('should_report_offline_when_base_url_is_empty', async () => {
    // Arrange
    const adapter = new HttpBackendStatusAdapter({ baseUrl: '' });

    // Act
    const checked = await adapter.checkHealth();

    // Assert
    expect(adapter.getStatus()).toBe('OFFLINE');
    expect(checked).toBe('OFFLINE');
  });

  it('should_deduplicate_concurrent_health_checks_when_called_simultaneously', async () => {
    // Arrange
    let resolveFetch!: (value: Response) => void;
    const fetchFn = jest.fn<ReturnType<HttpFetch>, Parameters<HttpFetch>>(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const httpClient = new HttpClient({
      baseUrl: 'https://hexablock-backend.onrender.com',
      fetchFn,
    });
    const adapter = new HttpBackendStatusAdapter({
      baseUrl: 'https://hexablock-backend.onrender.com',
      httpClient,
      timeoutMs: 5_000,
    });

    // Act
    const first = adapter.checkHealth();
    const second = adapter.checkHealth();
    resolveFetch(mockResponse(true, 200));
    const results = await Promise.all([first, second]);

    // Assert
    expect(results).toEqual(['ONLINE', 'ONLINE']);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
