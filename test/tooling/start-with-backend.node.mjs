import { test as nodeTest } from 'node:test';
import assert from 'node:assert/strict';
import { LauncherTestAPI } from '../_support/startup/LauncherTestAPI.mjs';

function test(name, body) {
  return nodeTest(name, { timeout: 2000 }, body);
}

const sharedUrl = 'https://hexablock-backend.onrender.com';

function assertExpoOnly(api, expectedUrl) {
  assert.equal(api.expo.env.EXPO_PUBLIC_API_URL, expectedUrl);
  assert.equal(api.started.length, 1);
  assert.deepEqual(api.backendReads, []);
  assert.deepEqual(api.probes, []);
  assert.deepEqual(api.directories, []);
}

test('should_use_render_without_local_services_when_no_override_exists', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI();
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, sharedUrl);
});

test('should_preserve_remote_override_when_process_environment_is_set', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenEnvironment({ EXPO_PUBLIC_API_URL: 'https://api.example.test' });
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, 'https://api.example.test');
});

test('should_use_file_override_when_process_environment_is_absent', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenClientEnv('EXPO_PUBLIC_API_URL=https://file.example.test');
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, 'https://file.example.test');
});

test('should_prefer_process_override_when_file_also_defines_a_url', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI()
    .givenEnvironment({ EXPO_PUBLIC_API_URL: sharedUrl })
    .givenClientEnv('EXPO_PUBLIC_API_URL=http://localhost:3000');
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, sharedUrl);
});

for (const fromFile of [false, true]) {
  test(`should_disable_network_when_empty_override_is_in_${fromFile ? 'file' : 'environment'}`, async () => {
    // Given (Arrange)
  const api = new LauncherTestAPI();
    if (fromFile) api.givenClientEnv('EXPO_PUBLIC_API_URL=');
    else api.givenEnvironment({ EXPO_PUBLIC_API_URL: '' });
    // When (Act)
  await api.whenStarted();
    // Then (Assert)
  assertExpoOnly(api, '');
  });
}

test('should_preserve_local_startup_when_local_url_is_explicit', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenEnvironment({ EXPO_PUBLIC_API_URL: 'http://localhost:3000' });
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assert.equal(api.expo.env.EXPO_PUBLIC_API_URL, 'http://192.168.1.20:3000');
  assert.ok(api.started.some((entry) => entry.args.join(' ') === 'run start:dev'));
  assert.ok(api.probes.some((entry) => entry.port === 3000));
});

test('should_reuse_local_backend_when_already_running', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenEnvironment({ EXPO_PUBLIC_API_URL: 'http://localhost:3000' }).givenRunningBackend();
  // When (Act)
  await api.whenStarted();
  assert.equal(api.started.length, 1);
  // Then (Assert)
  assert.equal(api.expo.env.EXPO_PUBLIC_API_URL, 'http://192.168.1.20:3000');
});

test('should_skip_local_startup_when_skip_backend_is_set', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenEnvironment({ EXPO_PUBLIC_API_URL: 'http://localhost:3000', SKIP_BACKEND: '1' });
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, 'http://192.168.1.20:3000');
});

test('should_preserve_remote_url_when_no_lan_interface_exists', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenNoLan();
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, sharedUrl);
});

for (const argument of [undefined, '--android', '--ios', '--web']) {
  test(`should_forward_platform_argument_when_starting_${argument ?? 'default'}`, async () => {
    // Given (Arrange)
  const api = new LauncherTestAPI();
    if (argument) api.givenPlatformArgument(argument);
    // When (Act)
  await api.whenStarted();
    // Then (Assert)
  assertExpoOnly(api, sharedUrl);
    assert.deepEqual(Array.from(api.expo.args), argument ? ['start', argument] : ['start']);
  });
}

test('should_start_local_backend_when_ipv6_loopback_is_configured', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenEnvironment({ EXPO_PUBLIC_API_URL: 'http://[::1]:3000' });
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assert.ok(api.started.some((entry) => entry.args.join(' ') === 'run start:dev'));
  assert.ok(api.probes.some((entry) => entry.port === 3000));
  assert.equal(api.expo.env.EXPO_PUBLIC_API_URL, 'http://192.168.1.20:3000');
});

test('should_start_local_backend_when_localhost_has_a_trailing_dot', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenEnvironment({ EXPO_PUBLIC_API_URL: 'http://localhost.:3000' });
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assert.ok(api.started.some((entry) => entry.args.join(' ') === 'run start:dev'));
});

test('should_parse_inline_comment_when_remote_origin_comes_from_dotenv', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenClientEnv('EXPO_PUBLIC_API_URL=https://staging.example.test # staging');
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, 'https://staging.example.test');
});

test('should_preserve_dotenv_local_override_when_skipping_backend', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenEnvironment({ SKIP_BACKEND: '1' })
    .givenClientEnv('EXPO_PUBLIC_API_URL=https://staging.example.test', '.env.local');
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, 'https://staging.example.test');
});

test('should_preserve_dotenv_local_override_when_lan_is_unavailable', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenEnvironment({ SKIP_BACKEND: '1' }).givenNoLan()
    .givenClientEnv('EXPO_PUBLIC_API_URL=https://staging.example.test', '.env.local');
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, 'https://staging.example.test');
});

test('should_start_expo_offline_when_client_flag_is_passed_in_argv', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenArgs('--client', '--web');
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, '');
  assert.deepEqual(api.remoteProbes, []);
  assert.deepEqual(Array.from(api.expo.args), ['start', '--web']);
});

test('should_start_expo_offline_when_npm_config_client_is_set', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI()
    .givenEnvironment({ npm_config_client: 'true', EXPO_PUBLIC_API_URL: sharedUrl })
    .givenPlatformArgument('--ios');
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assertExpoOnly(api, '');
  assert.deepEqual(api.remoteProbes, []);
  assert.deepEqual(Array.from(api.expo.args), ['start', '--ios']);
});

for (const viaEnv of [false, true]) {
  test(`should_start_only_local_backend_when_back_flag_is_passed_via_${viaEnv ? 'npm_config' : 'argv'}`, async () => {
    // Given (Arrange)
    const api = new LauncherTestAPI();
    if (viaEnv) api.givenEnvironment({ npm_config_back: 'true' });
    else api.givenArgs('--back');
    // When (Act)
    await api.whenStarted();
    // Then (Assert)
    assert.equal(api.expo, undefined);
    assert.equal(api.started.length, 1);
    assert.equal(api.started[0].args.join(' '), 'run start:dev');
    assert.ok(api.probes.some((entry) => entry.port === 3000));
  });
}

test('should_exit_cleanly_when_back_flag_is_used_and_backend_is_already_running', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenArgs('--back').givenRunningBackend();
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assert.equal(api.started.length, 0);
  assert.equal(api.exitCode, 0);
});

test('should_fail_when_client_and_back_flags_are_combined', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenArgs('--client', '--back');
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assert.equal(api.started.length, 0);
  assert.equal(api.exitCode, 1);
});

test('should_fallback_to_local_backend_when_remote_render_is_unreachable', async () => {
  // Given (Arrange)
  const api = new LauncherTestAPI().givenRemoteUnreachable();
  // When (Act)
  await api.whenStarted();
  // Then (Assert)
  assert.deepEqual(api.remoteProbes, [`${sharedUrl}/health`]);
  assert.ok(api.started.some((entry) => entry.args.join(' ') === 'run start:dev'));
  assert.equal(api.expo.env.EXPO_PUBLIC_API_URL, 'http://192.168.1.20:3000');
});
