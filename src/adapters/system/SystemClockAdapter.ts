import type { IClockPort } from '../../application/ports';

/**
 * SystemClockAdapter (Adapters Layer — IClockPort)
 *
 * Production wall-clock adapter supplying epoch milliseconds for AOP timing.
 */
export class SystemClockAdapter implements IClockPort {
  public nowMillis(): number {
    return Date.now();
  }
}
