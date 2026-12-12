import type { OnlineBoard } from '../../../src/application/dtos/online/match';
import type { SoundEffectId } from '../../../src/application/ports';
import { HttpClient } from '../../../src/adapters/http/http-client';
import { HttpOnlineMatchGateway } from '../../../src/adapters/http/HttpOnlineMatchGateway';
import { InMemoryKeyValueStorage } from '../../../src/adapters/persistence/InMemoryKeyValueStorage';
import { OnlineReplayStore } from '../../../src/adapters/persistence/online/OnlineReplayStore';
import { OnlineSortMatchController } from '../../../src/adapters/presentation/OnlineSortMatchController';
import { MatchMother } from './MatchMother';

export class MatchTestAPI {
  private match = MatchMother.live();
  private priorBoard?: OnlineBoard;
  private token = 'session';
  private now = 0;
  private storage = new InMemoryKeyValueStorage();
  private failScore = false;
  private delay: Promise<void> | undefined;
  private user = 'ana';
  private playedSfx: SoundEffectId[] = [];
  private requests: { path: string; method?: string; body: unknown; headers?: HeadersInit }[] = [];
  private readonly http = new HttpClient({
    baseUrl: 'https://example.invalid', getToken: () => this.token,
    fetchFn: async (url, init) => {
      const path = url.replace('https://example.invalid/api/v1', '');
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      this.requests.push({ path, method: init?.method, body, headers: init?.headers });
      if (path.endsWith('/score')) {
        if (this.failScore) throw new Error('Offline');
        Object.assign(this.match.players.find(p => p.userId === this.user)!, body);
        if (body.finished) {
          this.match.status = 'finished';
          this.match.winnerId = 'luis';
        }
        this.match.revision++;
      }
      if (path.endsWith('/ready')) {
        this.match.players[0].ready = true;
        this.match.revision++;
      }
      if (path.endsWith('/abandon')) {
        this.match.status = 'finished';
        this.match.winnerId = 'luis';
        this.match.players[0].abandoned = true;
        this.match.revision++;
      }
      const responses: Record<string, unknown> = {
        '/auth/me': { id: this.user },
        '/matches': init?.method === 'GET' ? { matches: [this.match] } : this.match,
        '/levels?gameId=hexa-sort': { items: [this.match.level] },
      };
      const data = JSON.parse(JSON.stringify(responses[path] ?? this.match));
      if (this.delay && init?.method === 'GET') await this.delay;
      return { ok: true, status: 200, json: async () => data } as Response;
    },
  });
  private create() {
    const original = this.token;
    return new OnlineSortMatchController({
      gateway: new HttpOnlineMatchGateway(this.http, 'hexa-sort'),
      checkpoint: new OnlineReplayStore(this.storage),
      clock: { nowMillis: () => this.now },
      sfxPlayer: {
        playSfx: (id) => { this.playedSfx.push(id); },
        isSfxEnabled: () => true,
      },
      isCurrent: () => this.token === original,
      newId: () => this.match.id,
    });
  }

  controller = this.create();

  givenOpponent() {
    this.user = 'luis';
    return this;
  }

  givenOpponentInTheSameMatch() {
    const opponent = new MatchTestAPI().givenOpponent();
    opponent.match = this.match;
    return opponent;
  }

  givenOpponentBoard(cells: readonly { key: string; tokens: readonly string[] }[]) {
    const rival = this.match.players.find(p => p.userId !== this.user)!;
    Object.assign(rival, { board: { cells } });
    return this;
  }

  givenWin() {
    this.match.status = 'finished';
    this.match.winnerId = this.user;
    return this;
  }

  thenLastScoreIncludedBoardSnapshot() {
    const scoreReq = [...this.requests].reverse().find(r => r.path.endsWith('/score'));
    expect(scoreReq).toBeDefined();
    const body = scoreReq?.body as { board?: { cells?: unknown[] } } | undefined;
    expect(Array.isArray(body?.board?.cells)).toBe(true);
    expect((body?.board?.cells?.length ?? 0) > 0).toBe(true);
  }

  thenOpponentBoardHasCell(key: string, expectedTokens: readonly string[]) {
    const board = this.controller.view().opponentBoard;
    expect(board).toBeDefined();
    const cell = board?.find(c => c.key === key);
    expect(cell?.tiles).toEqual(expectedTokens);
  }

  thenPlayedSfx(id: SoundEffectId) {
    expect(this.playedSfx).toContain(id);
  }

  givenWaiting() {
    this.match.status = 'waiting';
    this.match.players[0].ready = false;
    Object.assign(this.match, { startsAt: null, deadlineAt: null });
    return this;
  }

  givenCountdown() {
    this.match.status = 'countdown';
    this.match.serverNow = '2026-12-11T11:59:57Z';
    return this;
  }

  givenOneCell() {
    this.match = MatchMother.singleCell();
    return this;
  }

  givenDraw() {
    this.match.status = 'finished';
    return this;
  }

  givenUnavailableStorage() {
    this.storage.setItem = async () => undefined;
    return this;
  }

  givenMissingReplay() {
    this.match.players[0].sequence = 1;
    return this;
  }

  async whenJoined() {
    await this.controller.refresh();
    await this.controller.open(this.match.id);
  }

  async whenResultArrives() {
    await this.controller.refresh();
  }

  async whenInvited() {
    await this.controller.refresh();
    await this.controller.invite('friendship', 'sort-1');
  }

  async whenFirstMove() {
    await this.controller.play({ q: 0, r: 0 });
  }

  async whenCleared() {
    await this.whenFirstMove();
    await this.controller.play({ q: 1, r: 0 });
  }

  async whenUndoneTwice() {
    this.priorBoard = this.controller.view().board;
    await this.controller.play('undo');
    await this.controller.play('undo');
  }

  async whenReady() {
    await this.controller.ready();
  }

  async whenPollArrivesAfterMove() {
    let release = () => {};
    this.delay = new Promise<void>(resolve => { release = resolve; });
    const poll = this.controller.refresh();
    await this.whenCleared();
    release();
    await poll;
  }

  async whenOldClockReturned() {
    this.priorBoard = this.controller.view().board;
    this.now = 180_000;
    await this.controller.refresh();
    await this.controller.play({ q: 1, r: 0 });
  }

  async whenExpired() {
    this.now = 180_000;
    await this.whenFirstMove();
  }

  async whenReconnected() {
    this.failScore = true;
    await this.whenFirstMove();
    this.priorBoard = this.controller.view().board;
    this.failScore = false;
    this.match.serverNow = '2026-12-11T12:01:00Z';
    this.controller.close();
    this.controller = this.create();
    await this.whenJoined();
  }

  async whenIdentityChangesDuringPersistence() {
    const turn = this.controller.play({ q: 0, r: 0 });
    this.token = 'someone-else';
    await turn;
  }

  async whenAbandoned() {
    await this.controller.abandon();
  }

  thenReadyOnly() {
    expect(this.requests).toContainEqual(expect.objectContaining({
      path: '/matches/' + this.match.id + '/ready', method: 'PUT', body: undefined,
    }));
    expect(this.controller.view()).toMatchObject({ ready: true, waiting: true, canPlay: false });
    this.thenScores();
  }

  thenInvitationSent() {
    expect(this.requests).toContainEqual(expect.objectContaining({
      path: '/matches', method: 'POST',
      headers: expect.objectContaining({ Authorization: 'Bearer session' }),
      body: { matchId: this.match.id, friendshipId: 'friendship', levelId: 'sort-1' },
    }));
  }

  thenScores(...expected: number[]) {
    const sent = this.requests.filter(r => r.path.endsWith('/score'));
    expect(sent.map(r => r.body)).toEqual(expected.map((score, index) => (
      expect.objectContaining({ sequence: index + 1, score, finished: false })
    )));
    expect(this.requests.every(r => /^\/(auth\/me|matches|levels)/.test(r.path))).toBe(true);
  }

  thenCanContinue() {
    expect(this.controller.view()).toMatchObject({ canPlay: true, score: 150 });
  }

  thenWinsWithoutAnotherMove() {
    expect(this.controller.view()).toMatchObject({ canPlay: false, opponentFinished: true, result: 'win' });
    expect(this.controller.view().board).toBeUndefined();
    this.thenScores();
  }

  thenExpiredWithFirstMove() {
    expect(this.controller.view()).toMatchObject({ seconds: 0, canPlay: false, board: { moveCount: 1 } });
    expect(this.controller.view().board).toEqual(this.priorBoard);
    this.thenScores(0);
  }

  thenLosesWithoutMoves() {
    expect(this.controller.view().board).toBeUndefined();
    expect(this.controller.view()).toMatchObject({
      canPlay: false, finished: true, result: 'loss', score: 0,
    });
    expect(this.requests.filter(r => r.path.endsWith('/score')).map(r => r.body)).toEqual([
      expect.objectContaining({ sequence: 1, score: 0, finished: true }),
    ]);
  }

  thenResumed() {
    expect(this.controller.view().board).toEqual(this.priorBoard);
    expect(this.controller.view()).toMatchObject({ seconds: 120, canPlay: true, board: { moveCount: 1 } });
    expect(this.requests.filter(r => r.path.endsWith('/score')).map(r => r.body)).toEqual([
      expect.objectContaining({ sequence: 1, score: 0, finished: false }),
      expect.objectContaining({ sequence: 1, score: 0, finished: false }),
    ]);
  }

  thenLocked(seconds: number) {
    expect(this.controller.view()).toMatchObject({ seconds, canPlay: false, board: { moveCount: 0 } });
    this.thenScores();
  }

  thenNoBoard(problem: string) {
    expect(this.controller.view()).toMatchObject({ problem, canPlay: false });
    expect(this.controller.view().board).toBeUndefined();
    this.thenScores();
  }

  thenResult(result: string) {
    expect(this.controller.view()).toMatchObject({ result, canPlay: false });
  }

  thenSharedChallenge(opponent: MatchTestAPI) {
    expect(this.controller.view().board).toEqual(opponent.controller.view().board);
    expect(this.controller.view().board?.nextStack.tiles).toEqual(Array(5).fill('rose'));
  }
}
