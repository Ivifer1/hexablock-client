import type {
  OnlineBoardSnapshot,
  OnlineLevelOption,
  OnlineMatch,
  Participant,
  Submission,
} from '../../application/dtos/online/match';
import type { IOnlineMatchGateway } from '../../application/ports/online/match';
import type { HttpClient, HttpResponse } from './http-client';
import { mapRemoteSortLevel, type RemoteLevelPayload } from './sort-level.mapper';

type WireMatch = Omit<OnlineMatch, 'level' | 'serverNow' | 'startsAt' | 'deadlineAt'> & {
  readonly level: RemoteLevelPayload;
  readonly seed: number;
  readonly serverNow: string;
  readonly startsAt: string | null;
  readonly deadlineAt: string | null;
};

const base = '/api/v1/matches';
const timeout = { timeoutMs: 6000 };

function required<T>(response: HttpResponse<T>): T {
  if (!response.ok || !response.data) throw new Error('Match request failed');
  return response.data;
}

function nonnegative(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function validBoardSnapshot(board: unknown): board is OnlineBoardSnapshot | null | undefined {
  if (board === undefined || board === null) return true;
  if (typeof board !== 'object' || !Array.isArray((board as { cells?: unknown }).cells)) return false;
  return (board as { cells: unknown[] }).cells.every(
    cell =>
      cell !== null &&
      typeof cell === 'object' &&
      typeof (cell as { key?: unknown }).key === 'string' &&
      Array.isArray((cell as { tokens?: unknown }).tokens) &&
      (cell as { tokens: unknown[] }).tokens.every(token => typeof token === 'string'),
  );
}

function validPlayer(player: Participant): boolean {
  return typeof player.userId === 'string' && !!player.userId &&
    nonnegative(player.score) && nonnegative(player.sequence) &&
    [player.ready, player.finished, player.abandoned].every(flag => typeof flag === 'boolean') &&
    validBoardSnapshot(player.board);
}

function validatePlayers(match: WireMatch): void {
  const { players, winnerId } = match;
  if (players.length !== 2 || !players.every(validPlayer) || players[0].userId === players[1].userId ||
    (winnerId !== null && !players.some(p => p.userId === winnerId))) {
    throw new Error('Invalid match participants');
  }
}

function time(raw: string | null): number | null {
  if (raw === null) return null;
  const value = Date.parse(raw);
  if (!Number.isFinite(value)) throw new Error('Invalid server time');
  return value;
}

function schedule(raw: WireMatch) {
  const serverNow = time(raw.serverNow);
  const startsAt = time(raw.startsAt);
  const deadlineAt = time(raw.deadlineAt);
  if (serverNow === null || (startsAt === null) !== (deadlineAt === null)) {
    throw new Error('Incomplete match times');
  }
  if (startsAt === null && ['countdown', 'playing'].includes(raw.status)) {
    throw new Error('Unscheduled match');
  }
  if (startsAt !== null && startsAt + 180_000 !== deadlineAt) throw new Error('Invalid match window');
  return { serverNow, startsAt, deadlineAt };
}

function snapshot(raw: WireMatch, gameId: string) {
  const level = mapRemoteSortLevel(raw.level);
  if (!level?.boardCells || raw.level.gameId !== gameId || raw.level.board?.topology !== 'hex-axial' ||
    !Number.isSafeInteger(raw.seed) || raw.seed <= 0 || raw.seed > 2147483647) {
    throw new Error('Unsupported challenge');
  }
  // Never apply the solo mapper’s local presets, threshold or victory target.
  return {
    levelNumber: level.levelNumber, boardCells: level.boardCells, colors: level.colors,
    minHeight: level.minHeight, maxHeight: level.maxHeight, maxSegmentsPerStack: level.maxSegmentsPerStack,
    seed: raw.seed, clearedStacks: Number.MAX_SAFE_INTEGER,
  };
}

export class HttpOnlineMatchGateway implements IOnlineMatchGateway {
  constructor(private readonly http: HttpClient, private readonly gameId: string) {}

  async userId() {
    const user = required(await this.http.get<{ id: string }>('/api/v1/auth/me', timeout));
    if (typeof user.id !== 'string' || !user.id) throw new Error('Missing player');
    return user.id;
  }

  async levels(): Promise<readonly OnlineLevelOption[]> {
    const path = '/api/v1/levels?gameId=' + encodeURIComponent(this.gameId);
    const { items } = required(
      await this.http.get<{ items: (RemoteLevelPayload & { name?: { es?: string; en?: string } })[] }>(path, timeout),
    );
    return items
      .filter(item => typeof item.id === 'string' && typeof item.order === 'number' && Number.isInteger(item.order))
      .map(item => {
        const mapped = mapRemoteSortLevel(item);
        const name =
          item.name && typeof item.name.es === 'string' && typeof item.name.en === 'string'
            ? { es: item.name.es, en: item.name.en }
            : undefined;
        return {
          id: item.id as string,
          order: item.order as number,
          ...(name ? { name } : {}),
          ...(mapped?.boardCells ? { boardCells: mapped.boardCells } : {}),
          ...(mapped?.colors ? { colors: mapped.colors } : {}),
        };
      })
      .sort((a, b) => a.order - b.order);
  }

  async list() {
    const { matches } = required(await this.http.get<{ matches: WireMatch[] }>(base, timeout));
    return matches.map(match => this.parse(match));
  }

  async read(id: string) {
    return this.parse(required(await this.http.get<WireMatch>(base + '/' + encodeURIComponent(id), timeout)), id);
  }

  async create(matchId: string, friendshipId: string, levelId: string) {
    const body = { matchId, friendshipId, levelId };
    return this.parse(required(await this.http.post<WireMatch>(base, body, timeout)), matchId);
  }

  async update(id: string, action: 'ready' | 'abandon' | Submission) {
    const command = typeof action === 'string' ? action : 'score';
    const body = typeof action === 'string' ? undefined : action;
    const path = base + '/' + encodeURIComponent(id) + '/' + command;
    return this.parse(required(await this.http.put<WireMatch>(path, body, timeout)), id);
  }

  private parse(raw: WireMatch, expected?: string): OnlineMatch {
    if (!raw.id || (expected !== undefined && raw.id !== expected) || !nonnegative(raw.revision) ||
      !['waiting', 'countdown', 'playing', 'finished'].includes(raw.status)) {
      throw new Error('Invalid match response');
    }
    validatePlayers(raw);
    return { ...raw, ...schedule(raw), level: snapshot(raw, this.gameId) };
  }
}
