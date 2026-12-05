import { ApiConnectionTestAPI } from '../_support/startup/ApiConnectionTestAPI';

const previousUrl = process.env.EXPO_PUBLIC_API_URL;
afterEach(() => {
  if (previousUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = previousUrl;
});

describe('Shared backend connection', () => {
  it('should_use_render_when_no_override_is_configured', async () => {
    // Given (Arrange)
    delete process.env.EXPO_PUBLIC_API_URL;
    const api = new ApiConnectionTestAPI();
    // When (Act)
    await api.whenSigningIn();
    // Then (Assert)
    expect(api.requests).toEqual(['https://hexablock-backend.onrender.com/api/v1/auth/login']);
    expect(api.isAuthenticated).toBe(false);
  });

  it('should_use_environment_override_when_configured', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://custom.example.test';
    const api = new ApiConnectionTestAPI();
    await api.whenSigningIn();
    expect(api.requests).toEqual(['https://custom.example.test/api/v1/auth/login']);
  });

  it('should_prefer_explicit_option_when_environment_is_configured', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://environment.example.test';
    const api = new ApiConnectionTestAPI().givenApiOverride('https://option.example.test');
    await api.whenSigningIn();
    expect(api.requests).toEqual(['https://option.example.test/api/v1/auth/login']);
  });

  it('should_keep_http_disabled_when_option_is_empty', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://environment.example.test';
    const api = new ApiConnectionTestAPI().givenApiOverride('');
    await api.whenSigningIn();
    expect(api.requests).toEqual([]);
    expect(api.isAuthenticated).toBe(false);
  });

  it('should_keep_http_disabled_when_environment_is_empty', async () => {
    process.env.EXPO_PUBLIC_API_URL = '';
    const api = new ApiConnectionTestAPI();
    await api.whenSigningIn();
    expect(api.requests).toEqual([]);
  });
});
