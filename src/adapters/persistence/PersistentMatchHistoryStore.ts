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
 */
export class PersistentMatchHistoryStore {
  private readonly storage: IKeyValueStoragePort;
  private readonly maxPerGame: number;
  private readonly entriesByGame = new Map<GameId, MatchHistoryEntry[]>();
  private hydrated = false;
  private hydrationPromise: Promise<void> | null = null;

  public constructor(storage: IKeyValueStoragePort, maxPerGame = MAX_HISTORY_PER_GAME) {
    this.storage = storage;
    this.maxPerGame = Math.max(1, maxPerGame);
  }

  public hydrate(): Promise<void> {
    if (this.hydrated) return Promise.resolve();
    if (this.hydrationPromise) return this.hydrationPromise;

    this.hydrationPromise = this.performHydration().finally(() => {
      this.hydrated = true;
      this.hydrationPromise = null;
    });
    return this.hydrationPromise;
  }

  private async performHydration(): Promise<void> {
    const raw = await this.readRawSafely();
    if (raw) {
      const parsed = this.parsePayload(raw);
      for (const [gameId, storedList] of Object.entries(parsed)) {
        const existing = this.entriesByGame.get(gameId) ?? [];
        this.entriesByGame.set(
          gameId,
          mergeEntries(existing, storedList, this.maxPerGame),
        );
      }
    }

    if (this.entriesByGame.size > 0) {
      await this.persistSafely();
    }
  }

  public record(entry: MatchHistoryEntry): void {
    const current = this.entriesByGame.get(entry.gameId) ?? [];
    const updated = mergeEntries([entry], current, this.maxPerGame);
    this.entriesByGame.set(entry.gameId, updated);
    if (!this.hydrated) {
      void this.hydrate();
      return;
    }
    void this.persistSafely();
  }

  public getByGame(gameId: GameId): readonly MatchHistoryEntry[] {
    return this.entriesByGame.get(gameId) ?? [];
  }

  private async readRawSafely(): Promise<string | null> {
    try {
      return await this.storage.getItem(MATCH_HISTORY_STORAGE_KEY);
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

  private async persistSafely(): Promise<void> {
    try {
      const payload: Record<string, MatchHistoryEntry[]> = {};
      for (const [gameId, list] of this.entriesByGame.entries()) {
        payload[gameId] = list;
      }
      await this.storage.setItem(MATCH_HISTORY_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage write errors never crash gameplay.
    }
  }
}
