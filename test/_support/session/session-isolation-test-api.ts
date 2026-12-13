import type { HttpFetch } from '../../../src/adapters/http';
import { InMemoryKeyValueStorage } from '../../../src/adapters/persistence';
import type { GameId, LevelSelectionItemDTO } from '../../../src/application/dtos';
import type { ITokenStoragePort } from '../../../src/application/ports';
import { CompositionRoot } from '../../../src/infrastructure/CompositionRoot';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from '../../../src/infrastructure/homeModeRegistrations';

export interface FakeRemoteLevelProgress {
  readonly completed: boolean;
  readonly stars: number;
  readonly bestScore: number;
}

export interface FakeRemoteGameProgress {
  readonly bestScore: number | null;
  readonly levels: Record<string, FakeRemoteLevelProgress>;
}

export interface RecordedScoreSubmission {
  readonly username: string | null;
  readonly gameId: string;
  readonly score: number;
  readonly levelId?: string;
}

export interface RecordedProgressWrite {
  readonly username: string | null;
  readonly remoteGameId: string;
  readonly bestScore: number | null;
  readonly levels: Readonly<Record<string, FakeRemoteLevelProgress>>;
}

interface DeferredResponse {
  readonly resolve: () => void;
  readonly promise: Promise<void>;
  readonly started: Promise<void>;
  readonly markStarted: () => void;
}

function createDeferred(): DeferredResponse {
  let resolveFn: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    resolveFn = resolve;
  });
  let markStartedFn: () => void = () => undefined;
  const started = new Promise<void>((resolve) => {
    markStartedFn = resolve;
  });
  return { promise, resolve: resolveFn, started, markStarted: markStartedFn };
}

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

class InMemoryTokenStorage implements ITokenStoragePort {
  public token: string | null = null;

  public async loadToken(): Promise<string | null> {
    return this.token;
  }

  public async saveToken(token: string): Promise<void> {
    this.token = token;
  }

  public async clearToken(): Promise<void> {
    this.token = null;
  }
}

export class SessionIsolationTestAPI {
  private readonly storage = new InMemoryKeyValueStorage();
  private readonly tokenStorage = new InMemoryTokenStorage();
  private readonly progressByUser = new Map<string, Map<string, FakeRemoteGameProgress>>();
  private readonly tokenToUser = new Map<string, string>();
  private readonly progressGets: { readonly url: string; readonly username: string | null }[] = [];
  private readonly progressWrites: RecordedProgressWrite[] = [];
  private readonly scoreSubmissions: RecordedScoreSubmission[] = [];
  private readonly deferredProgressGets = new Map<string, DeferredResponse>();
  private delayedProgressResponse: DeferredResponse | null = null;
  private readonly homeProgressByUser = new Map<string, Map<string, unknown>>();
  private latestPointsSummary: Awaited<ReturnType<CompositionRoot['loadPointsSummary']>> = [];
  private latestFitLevels: readonly LevelSelectionItemDTO[] = [];
  private restoredSession = false;
  private rejectNextAuthMeWith401 = false;
  private root: CompositionRoot | null = null;

  public async givenAliceHasPreviousProgress(): Promise<this> {
    this.givenAccountProgress('alice', 'hexa-lines', { bestScore: 1500, levels: {} });
    this.givenAccountProgress('alice', 'hexa-merge', { bestScore: 2048, levels: {} });
    this.givenAccountProgress('alice', 'hexa-relic', { bestScore: 800, levels: {} });
    this.givenAccountProgress('alice', 'hexa-fit', {
      bestScore: null,
      levels: {
        'hexa-fit-level-01': { completed: true, stars: 3, bestScore: 500 },
        'hexa-fit-level-02': { completed: true, stars: 2, bestScore: 400 },
      },
    });
    this.givenAccountProgress('alice', 'hexa-sort', {
      bestScore: null,
      levels: { 'hexa-sort-level-01': { completed: true, stars: 0, bestScore: 300 } },
    });
    await this.givenLegacyUnscopedData('lines', 1500);
    await this.givenLegacyUnscopedData('fit', 500, { level: 1, stars: 3 });
    return this;
  }

  public givenAliceAndBobHaveDifferentProgress(): this {
    this.givenAccountProgress('alice', 'hexa-lines', { bestScore: 1500, levels: {} });
    this.givenAccountProgress('bob', 'hexa-lines', { bestScore: 300, levels: {} });
    return this;
  }

  public givenAliceHasSlowProgressLoading(): this {
    this.givenAccountProgress('alice', 'hexa-lines', { bestScore: 9999, levels: {} });
    this.delayedProgressResponse = this.givenDeferredProgressFetch('alice', 'hexa-lines');
    return this;
  }

  public givenGuestHasProgress(): Promise<this> {
    return this.whenGuestRecordsLinesProgress(900);
  }

  public givenAliceReturnsWithAnExpiredSession(): this {
    this.givenAuthMeReturns401();
    this.rebootApp();
    return this;
  }

  public async whenPlayerSignsIn(username: string): Promise<this> {
    return this.whenUserLogsIn(username);
  }

  public async whenNewPlayerRegisters(username: string): Promise<this> {
    return this.whenUserRegisters(username);
  }

  public async whenPlayerSignsOut(): Promise<this> {
    return this.whenUserSignsOut();
  }

  public async whenOpeningHomeScreen(): Promise<this> {
    await this.whenOpeningHome();
    const username = this.getSessionSnapshot().displayName?.toLowerCase() ?? 'guest';
    const modes = this.ensureRoot().homeOutput.current?.modes ?? [];
    this.homeProgressByUser.set(
      username,
      new Map(modes.map((mode) => [mode.id, mode.progress] as const)),
    );
    return this;
  }

  public async whenOpeningPointsScreen(): Promise<this> {
    await this.whenLoadingPointsSummary();
    return this;
  }

  public async whenOpeningFitLevelSelection(): Promise<this> {
    this.latestFitLevels = await this.whenLoadingLevelsFor('fit');
    return this;
  }

  public async whenOpeningAllGames(): Promise<this> {
    return this.whenStartingAllGames();
  }

  public async whenGuestReturnsToTheApp(): Promise<this> {
    await this.whenRestoringBootState();
    return this;
  }

  public async whenHomeLoadingBegins(): Promise<this> {
    this.ensureRoot().initializeHome();
    await Promise.all([...this.deferredProgressGets.values()].map((deferred) => deferred.started));
    return this;
  }

  public async whenDelayedProgressArrives(): Promise<this> {
    this.delayedProgressResponse?.resolve();
    await this.flushAsync();
    return this;
  }

  public async whenRestoringTheSession(): Promise<this> {
    this.restoredSession = await this.whenRestoringSession();
    return this;
  }

  public thenPlayerSeesLinesProgressOnHome(score: number): void {
    expect(this.getHomeModeProgress('lines')).toEqual({ kind: 'BEST', value: score });
  }

  public thenPlayerSeesLinesProgressDuringGameplay(score: number): void {
    expect(this.getControllerBestScores().lines).toBe(score);
  }

  public async thenNewPlayerStartsWithoutPreviousProgress(username: string): Promise<void> {
    expect(this.getSessionSnapshot()).toEqual({ isAuthenticated: true, displayName: username });
    expect(this.getHomeModeProgress('lines')).toEqual({ kind: 'NONE' });
    expect(this.getHomeModeProgress('merge')).toEqual({ kind: 'NONE' });
    expect(this.getHomeModeProgress('relic')).toEqual({ kind: 'NONE' });
    expect(this.getHomeModeProgress('fit')).toEqual({ kind: 'LEVELS', completed: 0, total: 15 });
    expect(this.getHomeModeProgress('sort')).toEqual({ kind: 'LEVELS', completed: 0, total: 10 });
    expect(this.latestPointsSummary.every((entry) =>
      entry.bestScore === 0 && entry.completedLevels === 0 && entry.history.length === 0,
    )).toBe(true);
    expect(this.latestFitLevels[0]).toMatchObject({ levelNumber: 1, status: 'AVAILABLE', stars: 0 });
    expect(this.latestFitLevels[1]).toMatchObject({ levelNumber: 2, status: 'LOCKED', stars: 0 });
    expect(this.getControllerBestScores()).toEqual({ lines: 0, merge: 0, sort: 0, relic: 0 });
    expect(this.scoreSubmissions.filter((submission) => submission.username === username)).toEqual([]);
    expect(this.progressWrites.filter((write) => write.username === username)).toEqual([]);
    expect(await this.getRawStorageItem('hexablock:progress:lines')).toBeNull();
    expect(await this.getRawStorageItem('hexablock:progress:user:alice:lines')).toBeNull();
    expect(await this.getRawStorageItem('hexablock.match_history.v1')).toBeNull();
  }

  public thenGuestProgressIsNotSharedWith(username: string): void {
    expect(this.getHomeModeProgress('lines')).toEqual({ kind: 'NONE' });
    const progress = this.latestPointsSummary.find((entry) => entry.gameId === 'lines');
    expect(progress?.bestScore).toBe(0);
    expect(progress?.history).toEqual([]);
    expect(this.scoreSubmissions.filter((submission) => submission.username === username)).toEqual([]);
  }

  public thenEachPlayerSeesTheirOwnProgress(): void {
    expect(this.homeProgressByUser.get('alice')?.get('lines')).toEqual({ kind: 'BEST', value: 1500 });
    expect(this.homeProgressByUser.get('bob')?.get('lines')).toEqual({ kind: 'BEST', value: 300 });
  }

  public async thenLateProgressDoesNotReachTheNewPlayer(): Promise<void> {
    expect(this.getHomeModeProgress('lines')).toEqual({ kind: 'NONE' });
    const bobProgress = await this.getRawStorageItem('hexablock:progress:user:bob:lines');
    expect(bobProgress ?? '').not.toContain('9999');
  }

  public thenGuestRestoresLocalProgressWithoutRemoteWrites(expectedScore = 900): void {
    expect(this.getHomeModeProgress('lines')).toEqual({ kind: 'BEST', value: expectedScore });
    expect(this.progressGets).toEqual([]);
    expect(this.progressWrites).toEqual([]);
    expect(this.scoreSubmissions).toEqual([]);
  }

  public thenExpiredSessionStartsAsGuest(): void {
    expect(this.restoredSession).toBe(false);
    expect(this.getSessionSnapshot()).toEqual({ isAuthenticated: false, displayName: null });
    expect(this.getHomeModeProgress('lines')).toEqual({ kind: 'NONE' });
  }

  public givenAccountProgress(
    username: string,
    remoteGameId: string,
    progress: FakeRemoteGameProgress,
  ): this {
    const normalized = username.trim().toLowerCase();
    let byGame = this.progressByUser.get(normalized);
    if (!byGame) {
      byGame = new Map<string, FakeRemoteGameProgress>();
      this.progressByUser.set(normalized, byGame);
    }
    byGame.set(remoteGameId, {
      bestScore: progress.bestScore,
      levels: { ...progress.levels },
    });
    return this;
  }

  public givenPersistedTokenFor(username: string): this {
    const normalized = username.trim().toLowerCase();
    const token = `jwt-${normalized}`;
    this.tokenToUser.set(token, normalized);
    this.tokenStorage.token = token;
    return this;
  }

  public givenAuthMeReturns401(): this {
    this.rejectNextAuthMeWith401 = true;
    return this;
  }

  public async givenLegacyUnscopedData(
    variantId: string,
    bestScore: number,
    completedLevel?: { readonly level: number; readonly stars: number },
  ): Promise<this> {
    const starsByLevel: Record<string, number> = completedLevel
      ? { [String(completedLevel.level)]: completedLevel.stars }
      : {};
    await this.storage.setItem(
      `hexablock:progress:${variantId}`,
      JSON.stringify({ bestScore, starsByLevel }),
    );
    await this.storage.setItem(
      'hexablock.match_history.v1',
      JSON.stringify({
        [variantId]: [
          {
            gameId: variantId,
            score: bestScore,
            moves: 15,
            linesCleared: 4,
            maxStreak: 2,
            finishedAtIso: '2026-12-10T10:00:00.000Z',
          },
        ],
      }),
    );
    return this;
  }

  public givenDeferredProgressFetch(username: string, remoteGameId: string): DeferredResponse {
    const key = `${username.trim().toLowerCase()}:${remoteGameId}`;
    const deferred = createDeferred();
    this.deferredProgressGets.set(key, deferred);
    return deferred;
  }

  public buildApp(): this {
    this.root = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      apiBaseUrl: 'https://api.hexablock.test',
      fetchFn: this.createFetchFake(),
      tokenStorage: this.tokenStorage,
      keyValueStorage: this.storage,
    });
    return this;
  }

  public buildOfflineApp(): this {
    this.root = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      apiBaseUrl: '',
      tokenStorage: this.tokenStorage,
      keyValueStorage: this.storage,
    });
    return this;
  }

  public rebootApp(): this {
    return this.buildApp();
  }

  public async whenRestoringBootState(): Promise<this> {
    const root = this.ensureRoot();
    await root.restorePreferences();
    await root.restoreSession();
    await this.flushAsync();
    return this;
  }

  public async whenRestoringSession(): Promise<boolean> {
    const restored = await this.ensureRoot().restoreSession();
    await this.flushAsync();
    return restored;
  }

  public async whenUserLogsIn(username: string, password = 'password123'): Promise<this> {
    const result = await this.ensureRoot().authGateway.login({
      identifier: username,
      password,
    });
    if (!result.ok) {
      throw new Error(`Expected login for ${username} to succeed, got ${result.error}`);
    }
    await this.flushAsync();
    return this;
  }

  public async whenUserRegisters(username: string, password = 'password123'): Promise<this> {
    const result = await this.ensureRoot().authGateway.register({
      identifier: username,
      password,
    });
    if (!result.ok) {
      throw new Error(`Expected register for ${username} to succeed, got ${result.error}`);
    }
    await this.flushAsync();
    return this;
  }

  public async whenUserSignsOut(): Promise<this> {
    this.ensureRoot().sessionActions.signOut();
    await this.flushAsync();
    return this;
  }

  public async whenOpeningHome(): Promise<this> {
    this.ensureRoot().initializeHome();
    await this.flushAsync();
    return this;
  }

  public async whenLoadingPointsSummary() {
    const entries = await this.ensureRoot().loadPointsSummary();
    this.latestPointsSummary = entries;
    await this.flushAsync();
    return entries;
  }

  public async whenLoadingLevelCatalogFor(gameId: GameId) {
    const root = this.ensureRoot();
    const descriptor = root.modeRegistry.findById(gameId);
    if (!descriptor) {
      throw new Error(`Unknown mode: ${gameId}`);
    }
    return root.levelCatalogProvider.loadLevels(descriptor);
  }

  public async whenLoadingLevelsFor(gameId: GameId): Promise<readonly LevelSelectionItemDTO[]> {
    const result = await this.whenLoadingLevelCatalogFor(gameId);
    return result.ok ? result.levels : [];
  }

  public async whenStartingAllGames(): Promise<this> {
    const root = this.ensureRoot();
    await root.gamePlayController.start('lines');
    await root.mergeGamePlayController.start('merge');
    root.sortSessionController.startLevel(1);
    root.roguelikeController.startRun('relic');
    await this.flushAsync();
    return this;
  }

  public async whenGuestRecordsLinesProgress(score: number): Promise<this> {
    await this.storage.setItem(
      'hexablock:progress:guest:lines',
      JSON.stringify({ bestScore: score, starsByLevel: {} }),
    );
    await this.storage.setItem(
      'hexablock.match_history.v1:guest',
      JSON.stringify({
        lines: [
          {
            gameId: 'lines',
            score,
            moves: 12,
            linesCleared: 3,
            maxStreak: 1,
            finishedAtIso: '2026-12-10T11:00:00.000Z',
          },
        ],
      }),
    );
    return this;
  }

  public getHomeModeProgress(gameId: GameId) {
    const modes = this.ensureRoot().homeOutput.current?.modes ?? [];
    return modes.find((mode) => mode.id === gameId)?.progress;
  }

  public getSessionSnapshot() {
    return this.ensureRoot().sessionReader.getSnapshot();
  }

  public getControllerBestScores() {
    const root = this.ensureRoot();
    return {
      lines: root.gamePlayOutput.current?.bestScore ?? 0,
      merge: root.mergePlayOutput.current?.bestScore ?? 0,
      sort: root.sortPlayOutput.current?.bestScore ?? 0,
      relic: root.roguelikeOutput.current?.bestScore ?? 0,
    };
  }

  public getScoreSubmissions(): readonly RecordedScoreSubmission[] {
    return this.scoreSubmissions;
  }

  public getProgressWrites(): readonly RecordedProgressWrite[] {
    return this.progressWrites;
  }

  public getProgressGets(): readonly { readonly url: string; readonly username: string | null }[] {
    return this.progressGets;
  }

  public async getRawStorageItem(key: string): Promise<string | null> {
    return this.storage.getItem(key);
  }

  public async flushAsync(): Promise<void> {
    for (let i = 0; i < 6; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  private ensureRoot(): CompositionRoot {
    if (!this.root) {
      this.buildApp();
    }
    return this.root as CompositionRoot;
  }

  private createFetchFake(): HttpFetch {
    return async (url, init) => {
      const method = (init?.method ?? 'GET').toUpperCase();
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const authHeader = headers.Authorization ?? headers.authorization ?? '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
      const username = token ? (this.tokenToUser.get(token) ?? null) : null;

      if (url.endsWith('/api/v1/health')) {
        return jsonResponse(200, { status: 'ok' });
      }

      if (url.endsWith('/api/v1/auth/login') || url.endsWith('/api/v1/auth/register')) {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as { username?: string };
        const user = (parsed.username ?? '').trim().toLowerCase();
        const issuedToken = `jwt-${user}`;
        this.tokenToUser.set(issuedToken, user);
        return jsonResponse(200, {
          user: { id: `id-${user}`, username: user, role: 'player' },
          accessToken: issuedToken,
          expiresIn: 604800,
        });
      }

      if (url.endsWith('/api/v1/auth/me')) {
        if (this.rejectNextAuthMeWith401 || !username) {
          this.rejectNextAuthMeWith401 = false;
          return jsonResponse(401, { statusCode: 401 });
        }
        return jsonResponse(200, { id: `id-${username}`, username, role: 'player' });
      }

      const levelsMatch = /\/api\/v1\/levels\?gameId=([^&]+)/.exec(url);
      if (levelsMatch && method === 'GET') {
        const remoteGameId = decodeURIComponent(levelsMatch[1]);
        return jsonResponse(200, {
          items: [
            { id: `${remoteGameId}-level-01`, gameId: remoteGameId, order: 1 },
            { id: `${remoteGameId}-level-02`, gameId: remoteGameId, order: 2 },
            { id: `${remoteGameId}-level-03`, gameId: remoteGameId, order: 3 },
          ],
        });
      }

      const progressMatch = /\/api\/v1\/progress\/([^/?]+)/.exec(url);
      if (progressMatch) {
        const remoteGameId = decodeURIComponent(progressMatch[1]);
        if (method === 'GET') {
          this.progressGets.push({ url, username });
          if (!username) {
            return jsonResponse(401, { statusCode: 401 });
          }
          const deferredKey = `${username}:${remoteGameId}`;
          const deferred = this.deferredProgressGets.get(deferredKey);
          if (deferred) {
            this.deferredProgressGets.delete(deferredKey);
            deferred.markStarted();
            await deferred.promise;
          }
          const entry = this.progressByUser.get(username)?.get(remoteGameId);
          return jsonResponse(200, {
            gameId: remoteGameId,
            bestScore: entry?.bestScore ?? null,
            levels: entry?.levels ?? {},
            updatedAt: entry ? '2026-12-10T10:00:00.000Z' : null,
          });
        }

        if (method === 'PUT') {
          if (!username) {
            return jsonResponse(401, { statusCode: 401 });
          }
          const payload = JSON.parse(String(init?.body ?? '{}')) as {
            bestScore: number | null;
            levels: Record<string, FakeRemoteLevelProgress>;
          };
          this.progressWrites.push({
            username,
            remoteGameId,
            bestScore: payload.bestScore,
            levels: payload.levels,
          });
          this.givenAccountProgress(username, remoteGameId, {
            bestScore: payload.bestScore,
            levels: payload.levels,
          });
          return jsonResponse(200, {
            gameId: remoteGameId,
            bestScore: payload.bestScore,
            levels: payload.levels,
            updatedAt: '2026-12-11T12:00:00.000Z',
          });
        }
      }

      if (url.endsWith('/api/v1/scores') && method === 'POST') {
        const payload = JSON.parse(String(init?.body ?? '{}')) as {
          gameId: string;
          score: number;
          levelId?: string;
        };
        this.scoreSubmissions.push({
          username,
          gameId: payload.gameId,
          score: payload.score,
          levelId: payload.levelId,
        });
        return jsonResponse(201, { ok: true });
      }

      return jsonResponse(404, { statusCode: 404 });
    };
  }
}
