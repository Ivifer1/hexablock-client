import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const backendConfig = require('../src/infrastructure/config/backend.json');
const expoRequire = createRequire(require.resolve('expo/package.json'));
const { parseProjectEnv } = createRequire(expoRequire.resolve('@expo/cli/package.json'))('@expo/env');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');
const backendDir = process.env.HEXABLOCK_BACKEND_DIR
  ? path.resolve(process.env.HEXABLOCK_BACKEND_DIR)
  : path.resolve(clientRoot, '..', 'hexablock-backend');
const mongoDataDir = process.env.HEXABLOCK_MONGO_DATA_DIR
  ? path.resolve(process.env.HEXABLOCK_MONGO_DATA_DIR)
  : path.join(os.homedir(), '.hexablock-mongo-data');

const isWindows = process.platform === 'win32';
const npmBin = isWindows ? 'npm.cmd' : 'npm';
const localExpoBin = path.join(clientRoot, 'node_modules', '.bin', isWindows ? 'expo.cmd' : 'expo');
const expoBin = existsSync(localExpoBin) ? localExpoBin : isWindows ? 'npx.cmd' : 'npx';
const expoArgs = existsSync(localExpoBin)
  ? ['start', ...process.argv.slice(2)]
  : ['expo', 'start', ...process.argv.slice(2)];

function readEnvValue(envPath, key) {
  if (!existsSync(envPath)) return undefined;
  const content = readFileSync(envPath, 'utf8');
  const pattern = new RegExp(`^${key}\\s*=\\s*(.*)$`);
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = pattern.exec(line);
    if (match) {
      return match[1].trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return undefined;
}

function isLocalOrPrivateHost(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return true;
  if (/^10\.\d+\.\d+\.\d+$/.test(host)) return true;
  if (/^192\.168\.\d+\.\d+$/.test(host)) return true;
  const match172 = /^172\.(\d+)\.\d+\.\d+$/.exec(host);
  if (match172) {
    const second = Number(match172[1]);
    return second >= 16 && second <= 31;
  }
  return false;
}

function getCurrentLanIpv4() {
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family === 'IPv4' && !entry.internal) {
        return entry.address;
      }
    }
  }
  return null;
}

function resolveConfiguredApiUrl() {
  const inherited = process.env.EXPO_PUBLIC_API_URL;
  if (inherited !== undefined) return inherited.trim();
  // Use the same dotenv precedence, comments and expansion as Expo CLI.
  const { env } = parseProjectEnv(clientRoot, {
    mode: process.env.NODE_ENV ?? 'development',
    silent: true,
    systemEnv: process.env,
  });
  return (env.EXPO_PUBLIC_API_URL ?? backendConfig.apiBaseUrl).trim();
}

function usesLocalBackend(apiUrl) {
  try {
    return isLocalOrPrivateHost(new URL(apiUrl).hostname);
  } catch {
    // Empty/offline and malformed overrides must never start local services.
    return false;
  }
}

function resolveExpoApiEnv() {
  const configuredUrl = resolveConfiguredApiUrl();
  const lanIp = getCurrentLanIpv4();
  let url = configuredUrl;
  if (lanIp && usesLocalBackend(configuredUrl)) {
    const parsed = new URL(configuredUrl);
    if (parsed.hostname !== lanIp) {
      parsed.hostname = lanIp;
      url = parsed.toString().replace(/\/$/, '');
      console.log(`[dev] Overriding local EXPO_PUBLIC_API_URL -> ${url}`);
    }
  }
  return { ...process.env, EXPO_PUBLIC_API_URL: url };
}

function resolveBackendPort() {
  const apiUrl = resolveConfiguredApiUrl();
  if (apiUrl) {
    try {
      const parsed = new URL(apiUrl);
      if (parsed.port) {
        const port = Number(parsed.port);
        if (Number.isInteger(port) && port > 0 && port <= 65535) {
          return port;
        }
      }
      return parsed.protocol === 'https:' ? 443 : 80;
    } catch {
      // Fall back to default port when URL is malformed.
    }
  }
  return 3000;
}

function resolveLocalMongoPort() {
  const mongoUri = readEnvValue(path.join(backendDir, '.env'), 'MONGODB_URI');
  if (!mongoUri) return null;
  try {
    const parsed = new URL(mongoUri);
    if (parsed.protocol !== 'mongodb:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'localhost' && host !== '127.0.0.1' && host !== '::1') {
      return null;
    }
    return parsed.port ? Number(parsed.port) : 27017;
  } catch {
    return null;
  }
}

function findMongodBinary() {
  const probe = spawnSync(isWindows ? 'where' : 'which', ['mongod'], { stdio: 'ignore' });
  if (probe.status === 0) {
    return 'mongod';
  }
  const cacheDir = path.join(backendDir, 'node_modules', '.cache', 'mongodb-memory-server');
  if (!existsSync(cacheDir)) return null;
  const candidate = readdirSync(cacheDir).find(
    (name) => name.startsWith('mongod-') && !name.endsWith('.md5') && !name.endsWith('.lock'),
  );
  return candidate ? path.join(cacheDir, candidate) : null;
}

function isPortOpen(port, host) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    const done = (result) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(500);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

async function isLocalServiceRunning(port) {
  return (await isPortOpen(port, '127.0.0.1')) || (await isPortOpen(port, '::1'));
}

async function waitForPort(port, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isLocalServiceRunning(port)) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

function pipePrefixed(stream, target, prefix) {
  if (!stream) return;
  let buffer = '';
  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${prefix}${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`${prefix}${buffer}\n`);
      buffer = '';
    }
  });
}

function stopProcessTree(child) {
  if (!child || child.exitCode !== null || child.killed) return;
  try {
    if (!isWindows && child.pid) {
      process.kill(-child.pid, 'SIGTERM');
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    // Process may have already exited.
  }
}

function seedSortLevelsIfAvailable() {
  const seedScript = path.join(backendDir, 'dist', 'infrastructure', 'bootstrap', 'seed-sort-levels.js');
  if (!existsSync(seedScript)) return;
  const mongoUri = readEnvValue(path.join(backendDir, '.env'), 'MONGODB_URI');
  const result = spawnSync(npmBin, ['run', 'seed:sort'], {
    cwd: backendDir,
    env: mongoUri ? { ...process.env, MONGODB_URI: mongoUri } : process.env,
    encoding: 'utf8',
  });
  if (result.status === 0) {
    const line = (result.stdout ?? '')
      .split(/\r?\n/)
      .find((entry) => entry.includes('Seeded Hexa Sort levels'));
    if (line) console.log(`[dev] ${line.trim()}`);
  } else if (result.stderr) {
    console.warn(`[dev] seed:sort warning: ${result.stderr.trim()}`);
  }
}

async function ensureLocalMongo() {
  const mongoPort = resolveLocalMongoPort();
  if (!mongoPort) return null;
  if (await isLocalServiceRunning(mongoPort)) {
    console.log(`[dev] MongoDB already running on port ${mongoPort}.`);
    seedSortLevelsIfAvailable();
    return null;
  }
  const mongodBin = findMongodBinary();
  if (!mongodBin) {
    console.warn(
      `[dev] MongoDB is not running on port ${mongoPort} and no mongod binary was found.`,
    );
    return null;
  }
  mkdirSync(mongoDataDir, { recursive: true });
  console.log(`[dev] Starting local MongoDB on port ${mongoPort} (data: ${mongoDataDir})...`);
  const mongoChild = spawn(
    mongodBin,
    ['--dbpath', mongoDataDir, '--port', String(mongoPort), '--bind_ip', '127.0.0.1'],
    {
      detached: !isWindows,
      stdio: ['ignore', 'ignore', 'pipe'],
    },
  );
  pipePrefixed(mongoChild.stderr, process.stderr, '[mongo] ');
  mongoChild.on('exit', (code, signal) => {
    if (code !== null && code !== 0 && !signal) {
      console.error(`[mongo] Exited with code ${code}.`);
    }
  });

  const ready = await waitForPort(mongoPort, 10000);
  if (!ready) {
    console.warn(`[dev] MongoDB did not become ready on port ${mongoPort} within 10s.`);
  } else {
    seedSortLevelsIfAvailable();
  }
  return mongoChild;
}

async function main() {
  const configuredUrl = resolveConfiguredApiUrl();
  const port = resolveBackendPort();
  let mongoChild = null;
  let backendChild = null;

  if (process.env.SKIP_BACKEND === '1') {
    console.log('[dev] SKIP_BACKEND=1 set — starting Expo only.');
  } else if (!usesLocalBackend(configuredUrl)) {
    console.log(configuredUrl
      ? '[dev] Using configured API — starting Expo only.'
      : '[dev] HTTP disabled — starting Expo only.');
  } else if (!existsSync(path.join(backendDir, 'package.json'))) {
    console.log(`[dev] Backend not found at ${backendDir} — starting Expo only.`);
  } else if (await isLocalServiceRunning(port)) {
    console.log(`[dev] Backend already running on port ${port} — starting Expo.`);
  } else {
    mongoChild = await ensureLocalMongo();
    console.log(`[dev] Starting hexablock-backend (${backendDir}) on port ${port}...`);
    backendChild = spawn(npmBin, ['run', 'start:dev'], {
      cwd: backendDir,
      detached: !isWindows,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env,
    });
    pipePrefixed(backendChild.stdout, process.stdout, '[backend] ');
    pipePrefixed(backendChild.stderr, process.stderr, '[backend] ');
    backendChild.on('exit', (code, signal) => {
      if (code !== null && code !== 0 && !signal) {
        console.error(`[backend] Exited with code ${code}.`);
      }
    });
  }

  const expoEnv = resolveExpoApiEnv();
  const expoChild = spawn(expoBin, expoArgs, {
    cwd: clientRoot,
    stdio: 'inherit',
    env: expoEnv,
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    stopProcessTree(backendChild);
    stopProcessTree(mongoChild);
    if (expoChild.exitCode === null && !expoChild.killed) {
      expoChild.kill(signal);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  expoChild.on('exit', (code, signal) => {
    stopProcessTree(backendChild);
    stopProcessTree(mongoChild);
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error('[dev] Failed to start:', err);
  process.exit(1);
});
