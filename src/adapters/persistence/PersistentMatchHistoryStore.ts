import type { GameId } from '../../application/dtos';
import type { IKeyValueStoragePort } from '../../application/ports';

export interface MatchHistoryEntry {
  readonly gameId: GameId;
  readonly score: number;
  readonly moves: number;
  readonly linesCleared: number;
  readonly maxStreak: number;
  readonly finishedAtIso: string;
}

const MATCH_HISTORY_STORAGE_KEY = 'hexablock.match_history.v1';
const MAX_HISTORY_PER_GAME = 20;

function isValidEntry(candidate: unknown): candidate is MatchHistoryEntry {
  if (typeof candidate !== 'object' || candidate === null) {
    return false;
  }
  const obj = candidate as Record<string, unknown>;
  return (
    typeof obj.gameId === 'string' &&
    typeof obj.score === 'number' &&
    typeof obj.moves === 'number' &&
    typeof obj.linesCleared === 'number' &&
    typeof obj.maxStreak === 'number' &&
    typeof obj.finishedAtIso === 'string'
  );
}

function entryKey(entry: MatchHistoryEntry): string {
  return `${entry.finishedAtIso}|${entry.score}|${entry.moves}|${entry.linesCleared}`;
}

function mergeEntries(
  primary: readonly MatchHistoryEntry[],
  secondary: readonly MatchHistoryEntry[],
  maxPerGame: number,
): MatchHistoryEntry[] {
  const seen = new Set<string>();
  const merged: MatchHistoryEntry[] = [];
  for (const item of [...primary, ...secondary]) {
    const key = entryKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
    if (merged.length >= maxPerGame) break;
  }
  return merged;
}

/**
 * Persists per-game match history in IKeyValueStoragePort so completed matches
 * survive app restarts and accumulate instead of resetting to a single entry.
 * When a scopeResolver is supplied, history is strictly isolated per session/account.
 */
export class PersistentMatchHistoryStore {
  private readonly storage: IKeyValueStoragePort;
  private readonly maxPerGame: number;
  private readonly scopeResolver?: () => string;
  private readonly entriesByGame = new Map<GameId, MatchHistoryEntry[]>();
  private activeScope: string | null = null;
  private hydrated = false;
  private hydrationPromise: Promise<void> | null = null;
  private generation = 0;

  public constructor(
    storage: IKeyValueStoragePort,
    maxPerGame = MAX_HISTORY_PER_GAME,
    scopeResolver?: () => string,
  ) {
    this.storage = storage;
    this.maxPerGame = Math.max(1, maxPerGame);
    this.scopeResolver = scopeResolver;
    this.activeScope = scopeResolver ? scopeResolver() : null;
  }

  public resetForActiveScope(): void {
    this.generation += 1;
    this.activeScope = this.scopeResolver ? this.scopeResolver() : null;
    this.entriesByGame.clear();
    this.hydrated = false;
    this.hydrationPromise = null;
  }

  public async clearScope(scope: string): Promise<void> {
    try {
      await this.storage.removeItem(`${MATCH_HISTORY_STORAGE_KEY}:${scope}`);
    } catch {
      // Ignore storage deletion failures.
    }
  }

  public async clearLegacyUnscoped(): Promise<void> {
    try {
      await this.storage.removeItem(MATCH_HISTORY_STORAGE_KEY);
    } catch {
      // Ignore storage deletion failures.
    }
  }

  public hydrate(): Promise<void> {
    this.syncScopeIfChanged();
    if (this.hydrated) return Promise.resolve();
    if (this.hydrationPromise) return this.hydrationPromise;

    const expectedGeneration = this.generation;
    const storageKey = this.currentStorageKey();
    const promise = this.performHydration(expectedGeneration, storageKey).finally(() => {
      if (this.generation === expectedGeneration) {
        this.hydrated = true;
        this.hydrationPromise = null;
      }
    });
    this.hydrationPromise = promise;
    return promise;
  }

  private async performHydration(
    expectedGeneration: number,
    storageKey: string,
  ): Promise<void> {
    const raw = await this.readRawSafely(storageKey);
    if (this.generation !== expectedGeneration) {
      return;
    }
    if (raw) {
      this.mergeParsedPayload(this.parsePayload(raw));
    }

    if (this.entriesByGame.size > 0) {
      await this.persistSafely(expectedGeneration, storageKey);
    }
  }

  private mergeParsedPayload(parsed: Record<string, MatchHistoryEntry[]>): void {
    for (const [gameId, storedList] of Object.entries(parsed)) {
      const existing = this.entriesByGame.get(gameId) ?? [];
      this.entriesByGame.set(
        gameId,
        mergeEntries(existing, storedList, this.maxPerGame),
      );
    }
  }

  public record(entry: MatchHistoryEntry): void {
    this.syncScopeIfChanged();
    const current = this.entriesByGame.get(entry.gameId) ?? [];
    const updated = mergeEntries([entry], current, this.maxPerGame);
    this.entriesByGame.set(entry.gameId, updated);
    if (!this.hydrated) {
      void this.hydrate();
      return;
    }
    void this.persistSafely(this.generation, this.currentStorageKey());
  }

  public getByGame(gameId: GameId): readonly MatchHistoryEntry[] {
    this.syncScopeIfChanged();
    return this.entriesByGame.get(gameId) ?? [];
  }

  private syncScopeIfChanged(): void {
    if (!this.scopeResolver) return;
    const nextScope = this.scopeResolver();
    if (nextScope !== this.activeScope) {
      this.resetForActiveScope();
    }
  }

  private currentStorageKey(): string {
    if (!this.scopeResolver) {
      return MATCH_HISTORY_STORAGE_KEY;
    }
    const scope = this.activeScope ?? this.scopeResolver();
    return `${MATCH_HISTORY_STORAGE_KEY}:${scope}`;
  }

  private async readRawSafely(storageKey: string): Promise<string | null> {
    try {
      return await this.storage.getItem(storageKey);
    } catch {
      return null;
    }
  }

  private parsePayload(raw: string): Record<string, MatchHistoryEntry[]> {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return {};
      }
      const result: Record<string, MatchHistoryEntry[]> = {};
      for (const [gameId, value] of Object.entries(parsed as Record<string, unknown>)) {
        if (Array.isArray(value)) {
          result[gameId] = value.filter(isValidEntry);
        }
      }
      return result;
    } catch {
      return {};
    }
  }

  private async persistSafely(
    expectedGeneration: number,
    storageKey: string,
  ): Promise<void> {
    if (this.generation !== expectedGeneration) {
      return;
    }
    try {
      const payload: Record<string, MatchHistoryEntry[]> = {};
      for (const [gameId, list] of this.entriesByGame.entries()) {
        payload[gameId] = list;
      }
      await this.storage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Storage write errors never crash gameplay.
    }
  }
}
