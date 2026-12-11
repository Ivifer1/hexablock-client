import type { IClockPort, ILoggerPort } from '../../../../src/application/ports';
import { CompositionRoot } from '../../../../src/infrastructure/CompositionRoot';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from '../../../../src/infrastructure/homeModeRegistrations';
export class StandardGamePipelineMother {
  public static root(entries: string[]) {
    const logger: ILoggerPort = {
      info: (operation, message) => entries.push(`${operation}:${message}`),
      error: (operation, message) => entries.push(`ERR:${operation}:${message}`),
    };
    const clock: IClockPort = { nowMillis: () => 100 };
    return new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, { logger, clock, apiBaseUrl: '' });
  }
}
