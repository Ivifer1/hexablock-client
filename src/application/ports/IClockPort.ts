/**
 * IClockPort (Application Output Port - DIP)
 *
 * Deterministic time source replacing Date.now() in inner layers.
 */
export interface IClockPort {
  nowMillis(): number;
}
