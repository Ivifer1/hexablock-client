import type { IOnlineMatchController } from '../../../src/application/ports/online/match';
import { CompositionRoot } from '../../../src/infrastructure/CompositionRoot';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from '../../../src/infrastructure/homeModeRegistrations';
import { MatchMother } from './MatchMother';

export class OnlineResultTestAPI {
  private readonly match = MatchMother.live();
  private user = 'ana';
  private readonly writes: string[] = [];
  private readonly store = new Map<string, string>();
  private reopened = false;
  private readonly posts: string[] = [];
  private readonly scores: unknown[] = [];
  private readonly root = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
    apiBaseUrl: 'https://example.invalid',
    keyValueStorage: {
      getItem: async key => this.store.get(key) ?? null,
      setItem: async (key, value) => { this.store.set(key, value); this.writes.push(key); },
      removeItem: async key => { this.store.delete(key); this.writes.push(key); },
    },
    fetchFn: async (url, init) => {
      const { match } = this;
      const path = url.replace('https://example.invalid/api/v1', '');
      if (init?.method !== 'GET') this.posts.push(path);
      const responses: Record<string, unknown> = {
        '/auth/login': { user: { id: this.user, username: this.user }, accessToken: 'session' },
        '/auth/me': { id: this.user },
        '/matches': { matches: match.status === 'finished' ? [] : [match] },
        '/levels?gameId=hexa-sort': { items: [match.level] },
      };
      if (path.endsWith('/score')) {
        Object.assign(match.players[0], JSON.parse(String(init?.body)));
        match.revision++;
      }
      if (path.endsWith('/abandon')) {
        match.players[0].abandoned = true;
        match.status = 'finished';
        match.winnerId = 'luis';
        match.revision++;
      }
      if (path === '/scores') {
        this.scores.push({
          method: init?.method, body: JSON.parse(String(init?.body)),
          status: match.status, reopened: this.reopened,
        });
      }
      return { ok: true, status: 200, json: async () => responses[path] ?? match } as Response;
    },
  });
  private readonly sort = this.root.modeRegistry.findById('sort')!;
  private readonly campaignBefore = this.root.progressProvider.getProgress(this.sort);
  private online!: IOnlineMatchController;

  private async join() {
    await this.root.authGateway.login({ identifier: this.user, password: 'test' });
    this.online = this.root.createOnlineSort!();
    await this.online.refresh();
    await this.online.open(this.match.id);
  }

  async givenAClearedStack() {
    await this.join();
    await this.online.play({ q: 0, r: 0 });
    await this.online.play({ q: 1, r: 0 });
  }

  async givenNoMovesLeftWithScore(score: number) {
    this.match.players.reverse();
    await this.join();
    Object.assign(this.match.players[1], { finished: true, sequence: 3, score });
    this.match.status = 'finished';
    this.match.winnerId = 'luis';
    this.match.revision++;
    await this.online.refresh();
  }

  async givenLuisLeadsAna(scores: { luis: number; ana: number }) {
    this.user = 'luis';
    await this.join();
    this.match.players[0].score = scores.ana;
    this.match.players[1].score = scores.luis;
    this.match.winnerId = 'luis';
  }

  async givenBothPlayersAreTiedAt(score: number) {
    await this.join();
    this.match.players[0].score = score;
    this.match.players[1].score = score;
  }

  async whenTimeRunsOutAndThePlayerReopensTheResult() {
    this.match.serverNow = this.match.deadlineAt;
    this.match.status = 'finished';
    this.match.revision++;
    await this.online.refresh();
    await this.online.play({ q: 0, r: 0 });
    await this.online.refresh();
    await this.whenThePlayerReopensTheResult();
  }

  async whenThePlayerAbandons() {
    await this.online.abandon();
  }

  async whenThePlayerReopensTheResult() {
    this.online.close();
    this.reopened = true;
    this.online = this.root.createOnlineSort!();
    await this.online.refresh();
    await this.online.open(this.online.view().lastId!);
  }

  whenThePlayerSignsOut() {
    this.root.sessionActions.signOut();
  }

  thenThePlayerLosesWith(score: number) {
    expect(this.online.view()).toMatchObject({ score, result: 'loss', canPlay: false });
    const path = '/matches/' + this.match.id;
    expect(this.posts).toEqual(['/auth/login', path + '/score', path + '/score', path + '/abandon', '/scores']);
    return this;
  }

  thenTheExhaustedPlayerLosesWith(score: number) {
    expect(this.online.view().finished).toBe(true);
    return this.thenTheFinalResultIs('loss', score);
  }

  thenTheFinalResultIs(result: 'win' | 'loss' | 'draw', score: number) {
    expect(this.online.view()).toMatchObject({ result, score, canPlay: false });
    expect(this.posts).toEqual(['/auth/login', '/scores']);
    return this;
  }

  thenTheSortLeaderboardReceivesOnly(score: number) {
    expect(this.scores).toEqual([{
      method: 'POST', body: { gameId: 'hexa-sort', score },
      status: 'finished', reopened: false,
    }]);
    return this;
  }

  thenTheCampaignIsUnchanged() {
    expect(this.campaignBefore).toMatchObject({ kind: 'LEVELS', completed: 0 });
    expect(this.root.progressProvider.getProgress(this.sort)).toEqual(this.campaignBefore);
    expect(this.root.sortPlayOutput.current).toBeUndefined();
    expect(this.writes.length).toBeGreaterThan(0);
    expect(this.writes.every(key => key.startsWith('online.sort.'))).toBe(true);
  }

  thenTheMatchIsHidden() {
    expect(this.online.view()).toMatchObject({ problem: 'session', canPlay: false });
    expect(this.online.view().matchId).toBeUndefined();
    expect(this.scores).toEqual([]);
  }
}
