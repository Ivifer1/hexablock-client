import type { BackendConnectionStatus } from '../dtos/home.dto';

export interface IBackendStatusReader {
  getStatus(): BackendConnectionStatus;
}

export interface IBackendHealthChecker {
  checkHealth(): Promise<BackendConnectionStatus>;
}

export interface IBackendStatusPort extends IBackendStatusReader, IBackendHealthChecker {}
