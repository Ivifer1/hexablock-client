import { readFileSync } from 'node:fs';
import { EventEmitter } from 'node:events';
import path from 'node:path';
import * as url from 'node:url';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const root = url.fileURLToPath(new URL('../../../', import.meta.url));
const { getEnvFiles, parseEnv } = createRequire(import.meta.url)('@expo/env');

export class LauncherTestAPI {
  env = {};
  files = new Map();
  started = [];
  reads = [];
  probes = [];
  remoteProbes = [];
  directories = [];
  args = [];
  output = [];
  errors = [];
  exitCode = undefined;
  source = undefined;
  backendRunning = false;
  localBackend = true;
  remoteReachable = true;
  lan = '192.168.1.20';

  givenLauncherSource(source) { this.source = source; return this; }
  givenEnvironment(env) { this.env = env; return this; }
  givenClientEnv(contents, file = '.env') { this.files.set(path.join(root, file), contents); return this; }
  givenPlatformArgument(arg) { this.args = [arg]; return this; }
  givenArgs(...args) { this.args = args; return this; }
  givenRunningBackend() { this.backendRunning = true; return this; }
  givenMissingLocalBackend() { this.localBackend = false; return this; }
  givenRemoteUnreachable() { this.remoteReachable = false; return this; }
  givenNoLan() { this.lan = null; return this; }

  async whenStarted() {
    const api = this;
    const isBackMode =
      this.args.includes('--back') ||
      this.env.npm_config_back === 'true' ||
      this.env.npm_config_back === '1';
    let finished;
    const ready = new Promise((resolve) => { finished = resolve; });
    const fakeProcess = {
      env: { ...this.env }, platform: 'darwin', argv: ['node', 'launcher', ...this.args],
      stdout: {}, stderr: {}, on() {}, exit(code) { api.exitCode = code; finished(); }, kill() {},
    };
    const child = () => Object.assign(new EventEmitter(), { exitCode: null, killed: false });
    const fs = {
      existsSync: (file) => api.files.has(file) ||
        file === path.join(root, 'node_modules/.bin/expo') ||
        (api.localBackend && file === path.resolve(root, '../hexablock-backend/package.json')),
      readFileSync: (file) => { api.reads.push(file); return api.files.get(file) ?? ''; },
      mkdirSync: (file) => api.directories.push(file),
      readdirSync: () => [],
    };
    const modules = {
      'node:child_process': {
        spawn: (command, args, options) => {
          api.started.push({ command, args, env: options.env });
          if (args[0] === 'start') finished();
          if (isBackMode && args.join(' ') === 'run start:dev') finished();
          return child();
        },
        spawnSync: () => { throw new Error('Unexpected synchronous process'); },
      },
      'node:fs': fs,
      'node:net': { default: { createConnection: (address) => {
        api.probes.push(address);
        const socket = Object.assign(new EventEmitter(), { setTimeout() {}, destroy() {} });
        queueMicrotask(() => socket.emit(api.backendRunning ? 'connect' : 'error'));
        return socket;
      } } },
      'node:os': { default: {
        homedir: () => '/isolated-home',
        networkInterfaces: () => api.lan ? { en0: [{ family: 'IPv4', internal: false, address: api.lan }] } : {},
      } },
      'node:path': { default: path },
      'node:url': url,
      'node:module': { createRequire: (filename) => {
        const realRequire = createRequire(filename);
        const fakeRequire = (specifier) => {
          if (specifier !== '@expo/env') return realRequire(specifier);
          return { parseProjectEnv: (_root, { mode, systemEnv }) => {
            let env = {};
            for (const file of getEnvFiles({ mode, silent: true }).reverse()) {
              const content = api.files.get(path.join(root, file));
              if (content !== undefined) env = { ...env, ...parseEnv(content, systemEnv) };
            }
            return { env };
          } };
        };
        fakeRequire.resolve = realRequire.resolve;
        return fakeRequire;
      } },
    };
    const context = vm.createContext({
      process: fakeProcess, console: {
        log: (line) => api.output.push(line),
        warn: (line) => api.errors.push(line),
        error: (line) => api.errors.push(line),
      },
      fetch: async (targetUrl) => {
        api.remoteProbes.push(targetUrl);
        if (!api.remoteReachable) {
          throw new Error('Network unreachable');
        }
        return { ok: true, status: 200 };
      },
      AbortController,
      URL, setTimeout, clearTimeout,
    });
    const entry = new vm.SourceTextModule(this.source ?? readFileSync(path.join(root, 'scripts/start-with-backend.mjs'), 'utf8'), {
      context,
      initializeImportMeta: (meta) => { meta.url = url.pathToFileURL(path.join(root, 'scripts/start-with-backend.mjs')).href; },
    });
    await entry.link((specifier) => {
      const exports = modules[specifier];
      if (!exports) throw new Error(`Unexpected import: ${specifier}`);
      return new vm.SyntheticModule(Object.keys(exports), function () {
        for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
      }, { context });
    });
    await entry.evaluate();
    await ready;
    return this;
  }

  get expo() { return this.started.find((entry) => entry.args[0] === 'start'); }
  get backendReads() { return this.reads.filter((file) => file.includes('hexablock-backend')); }
}
