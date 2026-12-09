import type { BackendConnectionStatus } from '../../application/dtos';
import type { IBackendStatusPort } from '../../application/ports';
import type { HttpClient } from './http-client';

type BackendTargetKind = 'REMOTE' | 'LOCAL' | 'OFFLINE';

const DEFAULT_HEALTH_PATH = '/health';
const DEFAULT_HEALTH_TIMEOUT_MS = 65_000;

export interface HttpBackendStatusAdapterConfig {
  readonly baseUrl: string;
  readonly httpClient?: HttpClient;
  readonly healthPath?: string;
  readonly timeoutMs?: number;
}

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);

function isPrivateIpv4(host: string): boolean {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!match) {
    return false;
  }
  const first = Number(match[1]);
  const second = Number(match[2]);
  if (first === 10 || (first === 192 && second === 168)) {
    return true;
  }
  return first === 172 && second >= 16 && second <= 31;
}

function isLocalOrPrivateHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (LOCAL_HOSTNAMES.has(host) || host.endsWith('.local')) {
    return true;
  }
  return isPrivateIpv4(host);
}

function classifyBackendTarget(baseUrl: string): BackendTargetKind {
  const trimmed = baseUrl.trim();
  if (trimmed.length === 0) {
    return 'OFFLINE';
  }
  try {
    const parsed = new URL(trimmed);
    return isLocalOrPrivateHost(parsed.hostname) ? 'LOCAL' : 'REMOTE';
  } catch {
    return 'OFFLINE';
  }
}

/**
 * Classifies the configured backend URL and probes GET /health on remote deployments
 * (e.g. Render) to wake up cold instances and report live connectivity status.
 */
export class HttpBackendStatusAdapter implements IBackendStatusPort {
  private readonly target: BackendTargetKind;
  private readonly httpClient?: HttpClient;
  private readonly healthPath: string;
  private readonly timeoutMs: number;
  private status: BackendConnectionStatus;
  private inFlightCheck: Promise<BackendConnectionStatus> | null = null;

  public constructor(config: HttpBackendStatusAdapterConfig) {
    this.target = classifyBackendTarget(config.baseUrl);
    this.httpClient = config.httpClient;
    this.healthPath = config.healthPath ?? DEFAULT_HEALTH_PATH;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_HEALTH_TIMEOUT_MS;
    this.status = this.initialStatus();
  }

  public getStatus(): BackendConnectionStatus {
    return this.status;
  }

  public checkHealth(): Promise<BackendConnectionStatus> {
    if (this.target === 'LOCAL') {
      this.status = 'LOCAL';
      return Promise.resolve(this.status);
    }
    if (this.target === 'OFFLINE' || !this.httpClient) {
      this.status = 'OFFLINE';
      return Promise.resolve(this.status);
    }
    if (this.inFlightCheck) {
      return this.inFlightCheck;
    }

    if (this.status !== 'ONLINE') {
      this.status = 'CONNECTING';
    }

    const client = this.httpClient;
    const promise = client
      .get<unknown>(this.healthPath, { timeoutMs: this.timeoutMs })
      .then((response): BackendConnectionStatus => {
        this.status = response.ok ? 'ONLINE' : 'OFFLINE';
        return this.status;
      })
      .catch((): BackendConnectionStatus => {
        this.status = 'OFFLINE';
        return this.status;
      })
      .finally(() => {
        this.inFlightCheck = null;
      });

    this.inFlightCheck = promise;
    return promise;
  }

  private initialStatus(): BackendConnectionStatus {
    if (this.target === 'LOCAL') {
      return 'LOCAL';
    }
    if (this.target === 'REMOTE' && this.httpClient) {
      return 'CONNECTING';
    }
    return 'OFFLINE';
  }
}
