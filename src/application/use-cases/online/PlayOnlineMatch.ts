import type { GameEngine, MoveOutcome } from '../../../domain/engine';
import type { BaseGameState } from '../../../domain/rules/game-state';
import { GameStatus } from '../../../domain/rules/game-status';
import type {
  OnlineBoardSnapshot,
  OnlineMove,
  Participant,
  Replay,
  Submission,
} from '../../dtos/online/match';

/** Online match: replay accepted turns and at most one unacknowledged turn on an isolated engine. */
export class PlayOnlineMatch<TCell, TMove, TState extends BaseGameState<TCell>> {
  private readonly moves: OnlineMove[] = [];
  private lastTurnOutcome: MoveOutcome<TState> | null = null;

  constructor(
    private readonly engine: GameEngine<TCell, TMove, TState>,
    private readonly toMove: (cell: Exclude<OnlineMove, 'undo'>) => TMove,
    private readonly challenge: string,
    player: Participant,
    replay: Replay | null,
  ) {
    if (replay && replay.challenge !== challenge) throw new Error('Different challenge');
    this.replay(player, replay?.moves ?? []);
  }

  private replay(player: Participant, moves: readonly OnlineMove[]) {
    if (moves.length < player.sequence || moves.length > player.sequence + 1) {
      throw new Error('Missing accepted moves');
    }
    for (const move of moves.slice(0, player.sequence)) {
      if (!this.play(move)) throw new Error('Invalid checkpoint move');
    }
    if (!this.confirms(player)) throw new Error('Different accepted score');
    // At most one durable local turn may still need acknowledgement.
    if (moves.length > player.sequence && !this.play(moves[player.sequence])) {
      throw new Error('Invalid pending move');
    }
    this.lastTurnOutcome = null;
  }

  get state() { return this.engine.getState(); }
  get canUndo() { return this.engine.canUndo(); }
  get lastOutcome(): MoveOutcome<TState> | null { return this.lastTurnOutcome; }

  play(move: OnlineMove): boolean {
    if (this.state.status !== GameStatus.PLAYING) return false;
    const turn = move === 'undo'
      ? this.engine.undo()
      : this.engine.applyMove(this.toMove(move));
    this.lastTurnOutcome = turn;
    if (turn.success) this.moves.push(move);
    return turn.success;
  }

  checkpoint(): Replay {
    return { challenge: this.challenge, moves: [...this.moves] };
  }

  confirms(player: Participant): boolean {
    const local = this.submission();
    return local.sequence === player.sequence && local.score === player.score &&
      local.finished === player.finished;
  }

  submission(board?: OnlineBoardSnapshot): Submission {
    return {
      sequence: this.moves.length,
      score: this.state.score,
      finished: this.state.status !== GameStatus.PLAYING,
      ...(board ? { board } : {}),
    };
  }
}
