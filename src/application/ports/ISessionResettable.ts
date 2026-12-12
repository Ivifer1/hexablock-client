/**
 * ISessionResettable (Application Port — ISP / GoF Observer participant)
 *
 * Implemented by session-bound controllers or caches that must clear
 * in-memory progress whenever the active player session changes or signs out.
 */
export interface ISessionResettable {
  resetSessionProgress(): void;
}
