import type {
  OnlineMatch,
  OnlineMove,
  OnlineView,
  Participant,
  Replay,
} from '../../application/dtos/online/match';
import {
  STANDARD_SOUND_EFFECTS,
  type IClockPort,
  type IGameAudioEventListener,
  type ISoundEffectPlayer,
} from '../../application/ports';
import type { IOnlineCheckpoint, IOnlineMatchController, IOnlineMatchGateway } from '../../application/ports/online/match';
import { PlayOnlineMatch } from '../../application/use-cases/online/PlayOnlineMatch';

import type { IBoard } from '../../domain/board/iboard';
import { GameEngine, type MoveOutcome } from '../../domain/engine';
import { SeededRandom } from '../../domain/random/seeded-random';
import type { GameEvent } from '../../domain/rules/game-event';
import { HexCoord } from '../../domain/topology/hex-coord';
import type { HexDirection } from '../../domain/topology/hex-direction';
import {
  HexaSortVariantFactory,
  type ColorStack,
  type SortState,
} from '../../domain/variants/hexa-sort';
import {
  buildOnlineBoardView,
  buildOpponentBoardView,
  findMatchParticipant,
  resolveOnlineResult,
  serializeSortBoard,
} from './online-sort-view-mapper';
import {
  playSortCascadeAnimation,
  type CascadeAnimationFrame,
} from './sort-cascade-animator';
import { playSortUndoAnimation } from './sort-undo-animator';

function restoreBoard(match: OnlineMatch, player: Participant, replay: Replay | null) {
  const factory = new HexaSortVariantFactory({ level: match.level });
  const random = new SeededRandom(match.level.seed);
  const source = factory.createPieceSource(random);
  const engine = new GameEngine({
    rules: factory.createRules(random, source), scoring: factory.createScoringPolicy(),
    random, undoLimit: factory.createUndoLimit(),
  });
  engine.start(factory.createInitialState(source));
  return new PlayOnlineMatch(
    engine,
    cell => ({ target: new HexCoord(cell.q, cell.r) }),
    JSON.stringify(match.level),
    player,
    replay,
  );
}

type OnlineGame = ReturnType<typeof restoreBoard>;

interface TurnTrace {
  readonly placedCoord: HexCoord;
  readonly placedTiles: readonly string[];
  readonly events: readonly GameEvent[];
  readonly moveNumber: number;
  readonly afterBoard: IBoard<ColorStack, HexCoord, HexDirection>;
  readonly afterGoalsCompleted: number;
}

interface Config {
  readonly gateway: IOnlineMatchGateway;
  readonly checkpoint: IOnlineCheckpoint;
  readonly clock: IClockPort;
  readonly isCurrent: () => boolean;
  readonly newId: () => string;
  readonly onMatchCompleted?: (matchId: string, score: number) => void;
  readonly audioListener?: IGameAudioEventListener;
  readonly sfxPlayer?: ISoundEffectPlayer;
  readonly animationStepDelayMs?: number;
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
  private isAnimating = false;
  private animationFrame: CascadeAnimationFrame | null = null;
  private lastPointsEarned: number | null = null;
  private lastTurnTrace: TurnTrace | null = null;
  private outcomeCuePlayed = false;
  private startCuePlayed = false;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly config: Config) {}

  private get animationStepDelayMs(): number {
    return this.config.animationStepDelayMs ?? 0;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private active() { return !this.closed && this.config.isCurrent(); }

  close() {
    this.closed = true;
    this.generation++;
    this.game = undefined;
    this.match = undefined;
    this.isAnimating = false;
    this.animationFrame = null;
    this.lastTurnTrace = null;
    this.listeners.clear();
  }

  private valid(turn: number) { return this.active() && turn === this.generation; }

  private async run(work: (turn: number) => Promise<void>, poll = false) {
    if (!this.active() || this.busy || (poll && this.polling)) return;
    if (poll) this.polling = true;
    else this.busy = true;
    const turn = ++this.generation;
    this.notify();
    try {
      await work(turn);
    } catch {
      if (this.valid(turn)) this.problem = 'network';
    } finally {
      if (poll) this.polling = false;
      else this.busy = false;
      this.notify();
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
    this.matches = matches.map(match => {
      const other = match.players.find(p => p.userId !== this.user);
      return {
        id: match.id,
        order: match.level.levelNumber,
        invitation: !findMatchParticipant(match, this.user).ready && match.players[1].userId === this.user,
        opponentUserId: other?.userId,
      };
    });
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

  ready() {
    this.config.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
    return this.command('ready');
  }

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
    const elapsed = Math.max(0, sampledAt - this.sampleTime);
    const serverNow = this.match ? Math.max(match.serverNow, this.match.serverNow + elapsed) : match.serverNow;
    this.sampleTime = sampledAt;
    return { ...match, serverNow };
  }

  private playStartCueIfLive(match: OnlineMatch) {
    if (this.timing(match).live && !this.startCuePlayed) {
      this.startCuePlayed = true;
      this.config.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
    }
  }

  private async accept(match: OnlineMatch, turn: number) {
    if (!this.valid(turn) || (this.match && this.match.revision > match.revision)) return;
    const player = findMatchParticipant(match, this.user);
    const first = !this.match;
    this.match = this.sampleClock(match);
    this.problem = undefined;
    if (first) await this.config.checkpoint.remember(this.user, match.id);
    if (!this.valid(turn)) return;
    this.playStartCueIfLive(this.match);
    if (match.status === 'finished') return this.finish(match, player.score);
    if (player.finished || this.game?.confirms(player)) return;
    await this.restore(this.match, player, turn);
  }

  private playOutcomeCue(match: OnlineMatch) {
    if (this.outcomeCuePlayed) return;
    this.outcomeCuePlayed = true;
    const outcome = resolveOnlineResult(match, this.user);
    if (outcome === 'win') this.config.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.VICTORY);
    else if (outcome === 'loss') this.config.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.DEFEAT);
    else if (outcome === 'draw') this.config.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
  }

  private finish(match: OnlineMatch, score: number) {
    this.game = undefined;
    this.isAnimating = false;
    this.animationFrame = null;
    this.lastTurnTrace = null;
    this.playOutcomeCue(match);
    this.config.onMatchCompleted?.(match.id, score);
    return this.config.checkpoint.forget(this.user, match.id);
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

  private recordMoveFeedback(
    move: OnlineMove,
    beforeState: SortState<HexCoord, HexDirection>,
    outcome: MoveOutcome<SortState<HexCoord, HexDirection>> | null,
  ) {
    if (move === 'undo') {
      this.lastTurnTrace = null;
      this.lastPointsEarned = null;
      this.config.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.UNDO);
      return;
    }
    this.config.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.PIECE_PLACE);
    const earned = outcome?.scoreResult?.pointsEarned ?? 0;
    this.lastPointsEarned = earned > 0 ? earned : null;
    this.lastTurnTrace = outcome
      ? {
          placedCoord: new HexCoord(move.q, move.r),
          placedTiles: [...beforeState.currentStack.tiles],
          events: outcome.events,
          moveNumber: outcome.state.moveCount,
          afterBoard: outcome.state.board,
          afterGoalsCompleted: outcome.state.goalsCompleted,
        }
      : null;
  }

  private runMoveAnimation(
    move: OnlineMove,
    beforeState: SortState<HexCoord, HexDirection>,
    traceBeforeUndo: TurnTrace | null,
    game: OnlineGame,
    turn: number,
  ): Promise<void> {
    if (move === 'undo') {
      return this.runUndoAnimation(traceBeforeUndo, turn);
    }
    return this.runCascadeAnimation(
      beforeState,
      new HexCoord(move.q, move.r),
      game.lastOutcome?.events ?? [],
      game.state.moveCount,
      turn,
    );
  }

  private async persistCheckpoint(match: OnlineMatch, game: OnlineGame, turn: number): Promise<boolean> {
    try {
      await this.config.checkpoint.write(this.user, match.id, game.checkpoint());
      return true;
    } catch {
      if (this.valid(turn)) {
        this.problem = 'restore';
        this.game = undefined;
      }
      return false;
    }
  }

  play(move: OnlineMove) {
    if (!this.view().canPlay) return Promise.resolve();
    return this.run(async turn => {
      const { match, game } = this;
      if (!match || !game) return;
      const beforeState = game.state;
      const traceBeforeUndo = move === 'undo' ? this.lastTurnTrace : null;
      if (!game.play(move)) {
        this.config.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.MOVE_REJECTED);
        return;
      }
      this.recordMoveFeedback(move, beforeState, game.lastOutcome);
      if (!(await this.persistCheckpoint(match, game, turn))) return;
      await Promise.all([
        this.runMoveAnimation(move, beforeState, traceBeforeUndo, game, turn),
        this.submit(match, game, turn),
      ]);
    });
  }

  private async runCascadeAnimation(
    beforeState: SortState<HexCoord, HexDirection>,
    coord: HexCoord,
    events: readonly GameEvent[],
    moveNumber: number,
    turn: number,
  ): Promise<void> {
    if (this.animationStepDelayMs <= 0) {
      for (const event of events) this.config.audioListener?.onGameEvent(event);
      return;
    }
    this.isAnimating = true;
    this.notify();
    await playSortCascadeAnimation({
      beforeBoard: beforeState.board,
      placedCoord: coord,
      placedTiles: beforeState.currentStack.tiles,
      events,
      moveNumber,
      stepDelayMs: this.animationStepDelayMs,
      isCancelled: () => !this.valid(turn),
      onFrame: frame => {
        this.animationFrame = frame;
        this.notify();
      },
      onEvent: event => this.config.audioListener?.onGameEvent(event),
    });
    if (!this.valid(turn)) return;
    this.isAnimating = false;
    this.animationFrame = null;
    this.notify();
  }

  private async runUndoAnimation(trace: TurnTrace | null, turn: number): Promise<void> {
    if (!trace || this.animationStepDelayMs <= 0) return;
    this.isAnimating = true;
    this.notify();
    await playSortUndoAnimation({
      afterBoard: trace.afterBoard,
      placedCoord: trace.placedCoord,
      placedTiles: trace.placedTiles,
      events: trace.events,
      moveNumber: trace.moveNumber,
      stepDelayMs: this.animationStepDelayMs,
      isCancelled: () => !this.valid(turn),
      onFrame: frame => {
        this.animationFrame = frame;
        this.notify();
      },
    });
    if (!this.valid(turn)) return;
    this.isAnimating = false;
    this.animationFrame = null;
    this.notify();
  }

  private async submit(match: OnlineMatch, game: OnlineGame, turn: number) {
    if (!this.valid(turn) || !this.timing(match).live) return;
    const payload = game.submission(serializeSortBoard(game.state));
    const updated = await this.config.gateway.update(match.id, payload);
    if (!this.valid(turn)) return;
    if (updated.status !== 'finished' && !game.confirms(findMatchParticipant(updated, this.user))) {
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
    const mine = findMatchParticipant(match, this.user);
    const other = match.players.find(p => p.userId !== this.user)!;
    const { live, seconds, countingDown } = this.timing(match);
    return {
      ...lobby,
      matchId: match.id,
      levelNumber: match.level.levelNumber,
      opponentUserId: other.userId,
      opponentBoard: buildOpponentBoardView(match, other),
      seconds,
      countingDown,
      waiting: match.status === 'waiting',
      ready: mine.ready,
      opponentReady: other.ready,
      finished: mine.finished,
      opponentFinished: other.finished,
      abandoned: mine.abandoned,
      opponentAbandoned: other.abandoned,
      score: mine.score,
      opponentScore: other.score,
      result: resolveOnlineResult(match, this.user),
      canPlay: live && !busy && !this.isAnimating && !problem && !mine.finished && !!game && game.confirms(mine),
      board: game
        ? buildOnlineBoardView(game.state, game.canUndo, this.animationFrame, this.isAnimating, this.lastPointsEarned)
        : undefined,
    };
  }
}
