import {
  AudioFeedbackUseCaseDecorator,
  type IUseCaseAspectPipeline,
} from '../../application/aspects';
import {
  HistoryDirection,
  type GameId,
  type MergePlayViewDTO,
  type MergeSlideDirectionDTO,
  type MergeTurnTransitionDTO,
  type NumericTileVisualDTO,
} from '../../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type IClockPort,
  type IGameAudioEventListener,
  type IGameModeCatalog,
  type IMergeGamePlayController,
  type IProgressRepository,
  type ISessionResettable,
  type ISoundEffectPlayer,
  type IUseCase,
} from '../../application/ports';
import type { IMergeGamePlayOutputPort } from '../../application/ports/output/IMergeGamePlayOutputPort';
import {
  ApplyMoveUseCase,
  type ApplyMoveRequest,
} from '../../application/use-cases/apply-move.use-case';
import {
  RecordProgressUseCase,
  type RecordProgressRequest,
  type RecordProgressResponse,
} from '../../application/use-cases/record-progress.use-case';
import { StartGameUseCase } from '../../application/use-cases/start-game.use-case';
import {
  UndoRedoUseCase,
  type UndoRedoRequest,
  type UndoRedoResponse,
} from '../../application/use-cases/undo-redo.use-case';
import type { Board } from '../../domain/board/board';
import { GameEngine, type MoveOutcome } from '../../domain/engine';
import { SeededRandom } from '../../domain/random/seeded-random';
import { GameStatus } from '../../domain/rules/game-status';
import type { HexCoord } from '../../domain/topology/hex-coord';
import { HexDirection } from '../../domain/topology/hex-direction';
import {
  HexaMergeVariantFactory,
  type MergeMove,
  type MergeState,
  type MergeTile,
} from '../../domain/variants/hexa-merge';
import { BoardPresenter } from '../board/BoardPresenter';
import { HexGridLayout } from '../board/HexGridLayout';
import { MergeTileVisualMapper } from '../board/MergeTileVisualMapper';
import { MergeTurnTransitionMapper } from '../board/MergeTurnTransitionMapper';
import { BoardOutputStore } from '../state/BoardOutputStore';
import type { MatchCompletedSummary } from './HexaLinesGameController';

export interface HexaMergeGameControllerConfig {
  readonly output: IMergeGamePlayOutputPort;
  readonly catalog: IGameModeCatalog;
  readonly progressRepository?: IProgressRepository;
  readonly audioListener?: IGameAudioEventListener;
  readonly sfxPlayer?: ISoundEffectPlayer;
  readonly onExitHome: () => void;
  readonly onBestScoreUpdated?: (gameId: GameId, bestScore: number) => void;
  readonly onMatchCompleted?: (summary: MatchCompletedSummary) => void;
  readonly seedProvider?: () => number;
  readonly aspectPipeline?: IUseCaseAspectPipeline;
  readonly clock?: IClockPort;
}

const MERGE_DIRECTION_MAP: Readonly<Record<MergeSlideDirectionDTO, HexDirection>> = Object.freeze({
  EAST: HexDirection.EAST,
  NORTHEAST: HexDirection.NORTHEAST,
  NORTHWEST: HexDirection.NORTHWEST,
  WEST: HexDirection.WEST,
  SOUTHWEST: HexDirection.SOUTHWEST,
  SOUTHEAST: HexDirection.SOUTHEAST,
});

/**
 * HexaMergeGameController (Adapters Layer)
 *
 * Orchestrates a live Hexa Merge session over the generic GameEngine,
 * StartGameUseCase, ApplyMoveUseCase (wrapped in AudioFeedbackUseCaseDecorator),
 * UndoRedoUseCase (1-move undo), RecordProgressUseCase, and BoardPresenter.
 */
export class HexaMergeGameController
  implements IMergeGamePlayController, ISessionResettable
{
  private readonly factory = new HexaMergeVariantFactory();
  private readonly visualMapper = new MergeTileVisualMapper();
  private readonly transitionMapper = new MergeTurnTransitionMapper(this.visualMapper);
  private readonly boardOutput = new BoardOutputStore<NumericTileVisualDTO>();
  private readonly boardPresenter: BoardPresenter<
    MergeTile,
    HexCoord,
    HexDirection,
    NumericTileVisualDTO
  >;
  private readonly output: IMergeGamePlayOutputPort;
  private readonly catalog: IGameModeCatalog;
  private readonly progressRepository?: IProgressRepository;
  private readonly recordProgressUseCase?: IUseCase<
    RecordProgressRequest,
    RecordProgressResponse
  >;
  private readonly audioListener?: IGameAudioEventListener;
  private readonly sfxPlayer?: ISoundEffectPlayer;
  private readonly clock?: IClockPort;
  private readonly onExitHome: () => void;
  private readonly onBestScoreUpdated?: (gameId: GameId, bestScore: number) => void;
  private readonly onMatchCompleted?: (summary: MatchCompletedSummary) => void;
  private readonly seedProvider: () => number;
  private readonly aspectPipeline?: IUseCaseAspectPipeline;

  private engine?: GameEngine<
    MergeTile,
    MergeMove<HexDirection>,
    MergeState<HexCoord, HexDirection>
  >;
  private applyMoveUseCase?: IUseCase<
    ApplyMoveRequest<MergeMove<HexDirection>>,
    MoveOutcome<MergeState<HexCoord, HexDirection>>
  >;
  private undoRedoUseCase?: IUseCase<
    UndoRedoRequest,
    UndoRedoResponse<MergeState<HexCoord, HexDirection>>
  >;

  private activeGameId: GameId = '';
  private titleKey = 'game.merge.name';
  private accentColor = 'cyan';
  private bestScore = 0;
  private bestScoreEpoch = 0;
  private isPaused = false;
  private isNewBest = false;
  private lastPointsEarned: number | null = null;
  private milestoneBannerValue: number | null = null;
  private turnTransition: MergeTurnTransitionDTO | null = null;
  private transitionSequence = 0;
  private matchRecorded = false;
  private sessionCounter = 1;

  public constructor(config: HexaMergeGameControllerConfig) {
    this.output = config.output;
    this.catalog = config.catalog;
    this.progressRepository = config.progressRepository;
    this.aspectPipeline = config.aspectPipeline;
    if (config.progressRepository) {
      const baseRecordProgress = new RecordProgressUseCase(config.progressRepository);
      this.recordProgressUseCase = this.aspectPipeline
        ? this.aspectPipeline.decorate(baseRecordProgress, 'merge.record_progress')
        : baseRecordProgress;
    }
    this.audioListener = config.audioListener;
    this.sfxPlayer = config.sfxPlayer;
    this.clock = config.clock;
    this.onExitHome = config.onExitHome;
    this.onBestScoreUpdated = config.onBestScoreUpdated;
    this.onMatchCompleted = config.onMatchCompleted;
    this.seedProvider = config.seedProvider ?? (() => this.nextSeed());
    this.boardPresenter = new BoardPresenter<
      MergeTile,
      HexCoord,
      HexDirection,
      NumericTileVisualDTO
    >({
      layout: new HexGridLayout('pointy-top'),
      visualMapper: this.visualMapper,
      outputPort: this.boardOutput,
    });
  }

  public async start(gameId: GameId): Promise<void> {
    this.activeGameId = gameId;
    const descriptor = this.catalog.findById(gameId);
    if (descriptor) {
      this.titleKey = descriptor.nameKey;
      this.accentColor = descriptor.accentColor;
    }

    await this.bootFreshEngine();
    await this.loadStoredBestScore(gameId);
  }

  public async slide(direction: MergeSlideDirectionDTO): Promise<void> {
    if (!this.canInteract() || !this.applyMoveUseCase) {
      return;
    }

    const domainDirection = MERGE_DIRECTION_MAP[direction];
    const outcome = await this.applyMoveUseCase.execute({
      move: { direction: domainDirection },
    });

    if (!outcome.success) {
      if (!this.audioListener) {
        this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.MOVE_REJECTED);
      }
      return;
    }

    this.syncAfterSlide(outcome.state, outcome.scoreResult?.pointsEarned ?? null);
    this.presentCurrentState();
    await this.persistScoreIfImproved(outcome.state);
    if (outcome.state.status !== GameStatus.PLAYING) {
      this.recordMatchHistoryOnce(outcome.state);
    }
  }

  public async undo(): Promise<void> {
    if (!this.canInteract() || !this.undoRedoUseCase || !this.engine) {
      return;
    }

    const stateBeforeUndo = this.engine.getState();
    const response = await this.undoRedoUseCase.execute({
      direction: HistoryDirection.UNDO,
    });

    if (!response.outcome.success) {
      return;
    }

    this.lastPointsEarned = null;
    this.milestoneBannerValue = null;
    const nextSequence = this.transitionSequence + 1;
    const reverseTransition = this.transitionMapper.mapReverseUndo(nextSequence, stateBeforeUndo);
    if (reverseTransition) {
      this.transitionSequence = nextSequence;
    }
    this.turnTransition = reverseTransition;
    this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.UNDO);
    this.presentCurrentState();
  }

  public async restart(): Promise<void> {
    const previousState = this.engine?.getState();
    if (previousState) {
      this.recordMatchHistoryOnce(previousState);
      void this.persistScoreIfImproved(previousState);
    }
    await this.bootFreshEngine();
  }

  public exitToHome(): void {
    if (this.engine) {
      const state = this.engine.getState();
      void this.persistScoreIfImproved(state);
      this.recordMatchHistoryOnce(state);
    }
    this.engine = undefined;
    this.isPaused = false;
    this.onExitHome();
  }

  private canInteract(): boolean {
    return Boolean(
      this.engine && !this.isPaused && this.engine.getState().status === GameStatus.PLAYING,
    );
  }

  private syncAfterSlide(
    state: MergeState<HexCoord, HexDirection>,
    pointsEarned: number | null,
  ): void {
    this.lastPointsEarned = pointsEarned && pointsEarned > 0 ? pointsEarned : null;
    this.milestoneBannerValue = state.lastMilestoneReached;
    this.transitionSequence += 1;
    this.turnTransition = this.transitionMapper.mapForwardSlide(this.transitionSequence, state);

    if (state.score > this.bestScore) {
      this.bestScore = state.score;
      this.isNewBest = true;
      this.onBestScoreUpdated?.(this.activeGameId, this.bestScore);
    }
  }

  private async bootFreshEngine(): Promise<void> {
    const random = new SeededRandom(this.seedProvider());
    const tileSource = this.factory.createPieceSource(random);
    this.engine = new GameEngine({
      rules: this.factory.createRules(random, tileSource),
      scoring: this.factory.createScoringPolicy(),
      random,
      undoLimit: this.factory.createUndoLimit(),
    });

    const baseStart = new StartGameUseCase(this.engine);
    const startUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(baseStart, 'merge.start_game')
      : baseStart;
    const baseApplyMove = new ApplyMoveUseCase(this.engine);
    const withAudio = this.audioListener
      ? new AudioFeedbackUseCaseDecorator({
          inner: baseApplyMove,
          audioListener: this.audioListener,
        })
      : baseApplyMove;
    this.applyMoveUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(withAudio, 'merge.apply_move')
      : withAudio;
    const baseUndoRedo = new UndoRedoUseCase(this.engine);
    this.undoRedoUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(baseUndoRedo, 'merge.undo_redo')
      : baseUndoRedo;

    const initialState = this.factory.createInitialState(random, tileSource);
    await startUseCase.execute({ initialState });

    this.isPaused = false;
    this.isNewBest = false;
    this.lastPointsEarned = null;
    this.milestoneBannerValue = null;
    this.turnTransition = null;
    this.matchRecorded = false;
    this.presentCurrentState();
  }

  public resetSessionProgress(): void {
    this.bestScoreEpoch += 1;
    this.bestScore = 0;
    this.isNewBest = false;
  }

  private async loadStoredBestScore(gameId: GameId): Promise<void> {
    if (!this.progressRepository) return;
    const epoch = this.bestScoreEpoch;
    try {
      const stored = await this.progressRepository.findByVariant(gameId);
      if (epoch !== this.bestScoreEpoch) return;
      const nextBest = stored?.bestScore ?? 0;
      if (nextBest > this.bestScore) {
        this.bestScore = nextBest;
        this.presentCurrentState();
      }
    } catch {
      // Keep local bestScore when offline or unauthenticated.
    }
  }

  private async persistScoreIfImproved(
    state: MergeState<HexCoord, HexDirection>,
  ): Promise<void> {
    if (!this.recordProgressUseCase || !this.activeGameId || state.score <= 0) return;
    try {
      await this.recordProgressUseCase.execute({
        variantId: this.activeGameId,
        status: state.status,
        score: state.score,
        isCheckpoint: true,
      });
    } catch {
      // Offline/guest persistence failures never crash gameplay.
    }
  }

  private recordMatchHistoryOnce(state: MergeState<HexCoord, HexDirection>): void {
    if (this.matchRecorded || state.moveCount === 0 || !this.activeGameId) return;
    this.matchRecorded = true;
    this.onMatchCompleted?.({
      gameId: this.activeGameId,
      score: state.score,
      moves: state.moveCount,
      linesCleared: 0,
      maxStreak: 0,
      finishedAtIso: new Date(this.clock ? this.clock.nowMillis() : Date.now()).toISOString(),
    });
  }

  private nextSeed(): number {
    this.sessionCounter += 1;
    return this.sessionCounter * 7919 + 2048;
  }

  private presentCurrentState(): void {
    if (!this.engine) return;
    const state = this.engine.getState();
    const boardView = this.boardPresenter.present(
      state.board as Board<MergeTile, HexCoord, HexDirection>,
      { interactive: false },
    );

    const view: MergePlayViewDTO = Object.freeze({
      gameId: this.activeGameId,
      titleKey: this.titleKey,
      accentColor: this.accentColor,
      board: boardView,
      score: state.score,
      bestScore: this.bestScore,
      highestTile: state.highestTile,
      moveCount: state.moveCount,
      canUndo: this.engine.canUndo(),
      isPaused: this.isPaused,
      isGameOver: state.status !== GameStatus.PLAYING,
      isNewBest: this.isNewBest,
      lastPointsEarned: this.lastPointsEarned,
      mergeChainCount: state.mergeChainCount,
      milestoneBannerValue: this.milestoneBannerValue,
      turnTransition: this.turnTransition,
    });

    this.output.present(view);
  }
}
