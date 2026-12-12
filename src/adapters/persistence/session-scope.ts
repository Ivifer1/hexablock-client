import type { HomeSessionSnapshot } from '../../application/ports';

export const GUEST_SESSION_SCOPE = 'guest';

/**
 * Derives a deterministic, storage-safe namespace key for the active session
 * so authenticated accounts and guest sessions never share local progress or
 * match history entries.
 */
export function resolveSessionScope(snapshot: HomeSessionSnapshot): string {
  if (snapshot.isAuthenticated && snapshot.displayName) {
    const normalized = snapshot.displayName.trim().toLowerCase();
    if (normalized.length > 0) {
      return `user:${encodeURIComponent(normalized)}`;
    }
  }
  return GUEST_SESSION_SCOPE;
}
