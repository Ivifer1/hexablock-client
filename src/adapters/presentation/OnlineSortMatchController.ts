import type { OnlineBoard, OnlineMatch, OnlineMove, OnlineView, Participant, Replay } from '../../application/dtos/online/match';
import type { IClockPort } from '../../application/ports/IClockPort';
import type { IOnlineCheckpoint, IOnlineMatchController, IOnlineMatchGateway } from '../../application/ports/online/match';
import { PlayOnlineMatch } from '../../application/use-cases/online/PlayOnlineMatch';

import { GameEngine } from '../../domain/engine/game-engine';
import { SeededRandom } from '../../domain/random/seeded-random';
import { HexCoord } from '../../domain/topology/hex-coord';
import { HexaSortVariantFactory } from '../../domain/variants/hexa-sort';

function restoreBoard(match: OnlineMatch, player: Participant, replay: Replay | null) {
  const factory = new HexaSortVariantFactory({ level: match.level });
  const random = new SeededRandom(match.level.seed);
  const source = factory.createPieceSource(random);
  const engine = new GameEngine({
    rules: factory.createRules(random, source), scoring: factory.createScoringPolicy(),
    random, undoLimit: factory.createUndoLimit(),
  });
  engine.start(factory.createInitialState(source));
  return new PlayOnlineMatch(engine, cell => ({ target: new HexCoord(cell.q, cell.r) }),
    JSON.stringify(match.level), player, replay);
}

type OnlineGame = ReturnType<typeof restoreBoard>;

interface Config {
  readonly gateway: IOnlineMatchGateway;
  readonly checkpoint: IOnlineCheckpoint;
  readonly clock: IClockPort;
  readonly isCurrent: () => boolean;
  readonly newId: () => string;
  readonly onMatchCompleted?: (matchId: string, score: number) => void;
}

function boardView(game: OnlineGame): OnlineBoard {
  const { currentStack, board, moveCount } = game.state;
  return {
    moveCount, canUndo: game.canUndo,
    cells: board.shape.allCoords().map(coord => ({
      key: coord.key, q: coord.q, r: coord.r, tiles: board.getCell(coord)?.tiles ?? [],
      previewState: 'NONE', justCleared: false,
    })),
    nextStack: {
      tiles: currentStack.tiles, topColor: currentStack.topColor() ?? null, height: currentStack.height,
    },
  };
}

function result(match: OnlineMatch, user: string) {
  if (match.status !== 'finished') return null;
  if (match.winnerId === null) return 'draw';
  return match.winnerId === user ? 'win' : 'loss';
}

function participant(match: OnlineMatch, user: string) {
  const player = match.players.find(p => p.userId === user);
  if (!player) throw new Error('Not a participant');
  return player;
}

export class OnlineSortMatchController implements IOnlineMatchController {
  private user = '';
  private levels: OnlineView['levels'] = [];
  private matches: OnlineView['matches'] = [];
  private lastId?: string;
  private match?: OnlineMatch;
  private game?: OnlineGame;
  private sampleTime = 0;
  private closed = false;
  private busy = false;
  private polling = false;
  private generation = 0;
  private problem?: OnlineView['problem'];
  private invitation?: { id: string; friendship: string; level: string };

  constructor(private readonly config: Config) {}

  private active() { return !this.closed && this.config.isCurrent(); }

  close() {
    this.closed = true;
    this.generation++;
    this.game = undefined;
    this.match = undefined;
  }

  private valid(turn: number) { return this.active() && turn === this.generation; }

  private async run(work: (turn: number) => Promise<void>, poll = false) {
    if (!this.active() || this.busy || (poll && this.polling)) return;
    if (poll) this.polling = true;
    else this.busy = true;
    const turn = ++this.generation;
    try {
      await work(turn);
    } catch {
      if (this.valid(turn)) this.problem = 'network';
    } finally {
      if (poll) this.polling = false;
      else this.busy = false;
    }
  }

  refresh() {
    return this.run(async turn => {
      if (this.match?.status === 'finished') return;
      if (this.match) {
        const match = await this.config.gateway.read(this.match.id);
        await this.accept(match, turn);
      } else {
        await this.lobby(turn);
      }
    }, true);
  }

  private async lobby(turn: number) {
    const { gateway, checkpoint } = this.config;
    if (!this.user) {
      const user = await gateway.userId();
      if (!this.valid(turn)) return;
      this.lastId = await checkpoint.last(user);
      if (!this.valid(turn)) return;
      this.user = user;
    }
    const [matches, levels] = await Promise.all([
      gateway.list(), this.levels.length ? this.levels : gateway.levels(),
    ]);
    if (!this.valid(turn)) return;
    this.levels = levels;
    this.matches = matches.map(match => ({
      id: match.id, order: match.level.levelNumber,
      invitation: !participant(match, this.user).ready && match.players[1].userId === this.user,
    }));
    this.problem = undefined;
  }

  open(id: string) {
    return this.run(async turn => {
      if (this.user && !this.match) await this.accept(await this.config.gateway.read(id), turn);
    });
  }

  invite(friendship: string, level: string) {
    return this.run(async turn => {
      if (!this.user || this.match) return;
      if (this.invitation?.friendship !== friendship || this.invitation.level !== level) {
        this.invitation = { id: this.config.newId(), friendship, level };
      }
      const match = await this.config.gateway.create(this.invitation.id, friendship, level);
      await this.accept(match, turn);
    });
  }

  ready() { return this.command('ready'); }
  abandon() { return this.command('abandon'); }

  private command(action: 'ready' | 'abandon') {
    return this.run(async turn => {
      if (!this.match || this.match.status === 'finished') return;
      const match = await this.config.gateway.update(this.match.id, action);
      await this.accept(match, turn);
    });
  }

  private sampleClock(match: OnlineMatch): OnlineMatch {
    const sampledAt = this.config.clock.nowMillis();
    // A delayed poll must never give the player back time that has elapsed.
    const elapsed = Math.max(0, sampledAt - this.sampleTime);
    const serverNow = this.match ? Math.max(match.serverNow, this.match.serverNow + elapsed) : match.serverNow;
    this.sampleTime = sampledAt;
    return { ...match, serverNow };
  }

  private async accept(match: OnlineMatch, turn: number) {
    if (!this.valid(turn) || (this.match && this.match.revision > match.revision)) return;
    const player = participant(match, this.user);
    const first = !this.match;
    this.match = this.sampleClock(match);
    this.problem = undefined;
    if (first) await this.config.checkpoint.remember(this.user, match.id);
    if (!this.valid(turn)) return;
    if (match.status === 'finished') return this.finish(match.id, player.score);
    if (player.finished || this.game?.confirms(player)) return;
    await this.restore(this.match, player, turn);
  }

  private finish(matchId: string, score: number) {
    this.game = undefined;
    this.config.onMatchCompleted?.(matchId, score);
    return this.config.checkpoint.forget(this.user, matchId);
  }

  private async restore(match: OnlineMatch, player: Participant, turn: number) {
    this.game = undefined;
    try {
      const replay = await this.config.checkpoint.read(this.user, match.id);
      if (!this.valid(turn)) return;
      this.game = restoreBoard(match, player, replay);
    } catch {
      if (this.valid(turn)) this.problem = 'restore';
      return;
    }
    if (!this.game.confirms(player)) await this.submit(match, this.game, turn);
  }

  play(move: OnlineMove) {
    if (!this.view().canPlay) return Promise.resolve();
    return this.run(async turn => {
      const { match, game } = this;
      if (!match || !game?.play(move)) return;
      try {
        await this.config.checkpoint.write(this.user, match.id, game.checkpoint());
      } catch {
        if (this.valid(turn)) {
          this.problem = 'restore';
          this.game = undefined;
        }
        return;
      }
      await this.submit(match, game, turn);
    });
  }

  private async submit(match: OnlineMatch, game: OnlineGame, turn: number) {
    if (!this.valid(turn) || !this.timing(match).live) return;
    const updated = await this.config.gateway.update(match.id, game.submission());
    if (!this.valid(turn)) return;
    if (updated.status !== 'finished' && !game.confirms(participant(updated, this.user))) {
      throw new Error('Score not acknowledged');
    }
    await this.accept(updated, turn);
  }

  private timing(match: OnlineMatch) {
    const now = match.serverNow + Math.max(0, this.config.clock.nowMillis() - this.sampleTime);
    const { startsAt, deadlineAt } = match;
    const countingDown = startsAt !== null && now < startsAt;
    const live = startsAt !== null && deadlineAt !== null && !countingDown && now < deadlineAt;
    const remaining = (countingDown ? startsAt : deadlineAt) ?? now;
    return { live, countingDown, seconds: Math.max(0, Math.ceil((remaining - now) / 1000)) };
  }

  view(): OnlineView {
    if (!this.active()) return { levels: [], matches: [], canPlay: false, busy: false, problem: 'session' };
    const { levels, matches, busy, problem, match, game, lastId } = this;
    const lobby = { levels, matches, busy, problem, lastId };
    if (!match) return { ...lobby, canPlay: false };
    const mine = participant(match, this.user);
    const other = match.players.find(p => p.userId !== this.user)!;
    const { live, seconds, countingDown } = this.timing(match);
    return {
      ...lobby, matchId: match.id, seconds, countingDown, waiting: match.status === 'waiting',
      ready: mine.ready, finished: mine.finished, opponentFinished: other.finished,
      score: mine.score, opponentScore: other.score, result: result(match, this.user),
      canPlay: live && !busy && !problem && !mine.finished && !!game && game.confirms(mine),
      board: game ? boardView(game) : undefined,
    };
  }
}
