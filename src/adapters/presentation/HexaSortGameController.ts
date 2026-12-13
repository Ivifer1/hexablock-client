import {
  HistoryDirection,
  type CellPreviewState,
  type GameId,
  type SortCellViewDTO,
  type SortPlayViewDTO,
} from '../../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type IGameAudioEventListener,
  type IGameModeCatalog,
  type IProgressRepository,
  type ISessionResettable,
  type ISortGamePlayOutputPort,
  type ISortMoveActionsController,
  type ISortSessionController,
  type ISoundEffectPlayer,
  type IClockPort,
  type IUseCase,
  type IVariantLevelSource,
} from '../../application/ports';
import {
  AudioFeedbackUseCaseDecorator,
  type IUseCaseAspectPipeline,
} from '../../application/aspects';
import {
  ApplyMoveUseCase,
  LoadVariantLevelsUseCase,
  type ApplyMoveRequest,
  type LoadVariantLevelsRequest,
  type LoadVariantLevelsResponse,
} from '../../application/use-cases';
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
import type { IBoard } from '../../domain/board/iboard';
import { GameEngine, type MoveOutcome } from '../../domain/engine';
import { SeededRandom } from '../../domain/random/seeded-random';
import type { GameEvent } from '../../domain/rules/game-event';
import { GameStatus } from '../../domain/rules/game-status';
import { HexCoord } from '../../domain/topology/hex-coord';
import type { HexDirection } from '../../domain/topology/hex-direction';
import {
  HEXA_SORT_LEVELS,
  HexaSortVariantFactory,
  findHexaSortLevel,
  type ColorStack,
  type HexaSortLevelConfig,
  type SortMove,
  type SortState,
} from '../../domain/variants/hexa-sort';
import {
  playSortCascadeAnimation,
  type CascadeAnimationFrame,
} from './sort-cascade-animator';
import { playSortUndoAnimation } from './sort-undo-animator';

export interface SortLevelCompletedSummary {
  readonly gameId: GameId;
  readonly levelNumber: number;
  readonly totalLevels: number;
  readonly score: number;
  readonly moves: number;
  readonly goalsCompleted: number;
  readonly goalTarget: number;
  readonly won: boolean;
  readonly finishedAtIso: string;
}

export interface HexaSortGameControllerConfig {
  readonly output: ISortGamePlayOutputPort;
  readonly catalog: IGameModeCatalog;
  readonly levelSource?: IVariantLevelSource<HexaSortLevelConfig>;
  readonly progressRepository?: IProgressRepository;
  readonly audioListener?: IGameAudioEventListener;
  readonly sfxPlayer?: ISoundEffectPlayer;
  readonly animationStepDelayMs?: number;
  readonly onExitHome: () => void;
  readonly onLevelCompleted?: (summary: SortLevelCompletedSummary) => void;
  readonly onLevelFailed?: (summary: SortLevelCompletedSummary) => void;
  readonly aspectPipeline?: IUseCaseAspectPipeline;
  readonly clock?: IClockPort;
}

interface PreviewTarget {
  readonly key: string;
  readonly isValid: boolean;
}

interface SortTurnTrace {
  readonly placedCoord: HexCoord;
  readonly placedTiles: readonly string[];
  readonly events: readonly GameEvent[];
  readonly moveNumber: number;
  readonly afterBoard: IBoard<ColorStack, HexCoord, HexDirection>;
  readonly afterGoalsCompleted: number;
}

const SORT_GAME_ID: GameId = 'sort';
const DEFAULT_ANIMATION_STEP_DELAY_MS = 165;

function hasSortLevelConfigChanged(
  local: HexaSortLevelConfig,
  remote: HexaSortLevelConfig,
): boolean {
  const localSignature = [
    local.levelNumber,
    local.clearedStacks,
    local.seed,
    local.clearThreshold ?? '',
    local.boardCells?.length ?? 0,
    local.colors.length,
  ].join(':');
  const remoteSignature = [
    remote.levelNumber,
    remote.clearedStacks,
    remote.seed,
    remote.clearThreshold ?? '',
    remote.boardCells?.length ?? 0,
    remote.colors.length,
  ].join(':');
  return localSignature !== remoteSignature;
}

/**
 * HexaSortGameController (Presentation/Application Adapter)
 *
 * Orchestrates a live Hexa Sort level session using the generic GameEngine,
 * StartGameUseCase, ApplyMoveUseCase (wrapped in AudioFeedbackUseCaseDecorator),
 * UndoRedoUseCase (single-move GoF Memento without redo), and RecordProgressUseCase.
 */
export class HexaSortGameController
  implements ISortSessionController, ISortMoveActionsController, ISessionResettable
{
  private readonly output: ISortGamePlayOutputPort;
  private readonly catalog: IGameModeCatalog;
  private readonly levelSource?: IVariantLevelSource<HexaSortLevelConfig>;
  private readonly loadLevelsUseCase?: IUseCase<
    LoadVariantLevelsRequest,
    LoadVariantLevelsResponse<HexaSortLevelConfig>
  >;
  private readonly progressRepository?: IProgressRepository;
  private readonly recordProgressUseCase?: IUseCase<
    RecordProgressRequest,
    RecordProgressResponse
  >;
  private readonly audioListener?: IGameAudioEventListener;
  private readonly sfxPlayer?: ISoundEffectPlayer;
  private readonly clock?: IClockPort;
  private readonly animationStepDelayMs: number;
  private readonly onExitHome: () => void;
  private readonly onLevelCompleted?: (summary: SortLevelCompletedSummary) => void;
  private readonly onLevelFailed?: (summary: SortLevelCompletedSummary) => void;
  private readonly aspectPipeline?: IUseCaseAspectPipeline;

  private engine?: GameEngine<
    ColorStack,
    SortMove<HexCoord>,
    SortState<HexCoord, HexDirection>
  >;
  private applyMoveUseCase?: IUseCase<
    ApplyMoveRequest<SortMove<HexCoord>>,
    MoveOutcome<SortState<HexCoord, HexDirection>>
  >;
  private undoRedoUseCase?: IUseCase<
    UndoRedoRequest,
    UndoRedoResponse<SortState<HexCoord, HexDirection>>
  >;

  private currentLevelNumber = 1;
  private totalLevels = HEXA_SORT_LEVELS.length;
  private bestScore = 0;
  private bestScoreEpoch = 0;
  private isPaused = false;
  private isAnimating = false;
  private animationFrame: CascadeAnimationFrame | null = null;
  private animationBaseGoals = 0;
  private sessionGeneration = 0;
  private preview: PreviewTarget | null = null;
  private lastPointsEarned: number | null = null;
  private outcomeNotified = false;
  private lastTurnTrace: SortTurnTrace | null = null;

  public constructor(config: HexaSortGameControllerConfig) {
    this.output = config.output;
    this.catalog = config.catalog;
    this.levelSource = config.levelSource;
    if (config.levelSource) {
      const baseLoadLevels = new LoadVariantLevelsUseCase<HexaSortLevelConfig>({
        primary: config.levelSource,
      });
      this.loadLevelsUseCase = config.aspectPipeline
        ? config.aspectPipeline.decorate(baseLoadLevels, 'sort.load_levels')
        : baseLoadLevels;
    }
    this.progressRepository = config.progressRepository;
    if (config.progressRepository) {
      const baseRecordProgress = new RecordProgressUseCase(config.progressRepository);
      this.recordProgressUseCase = config.aspectPipeline
        ? config.aspectPipeline.decorate(baseRecordProgress, 'sort.record_progress')
        : baseRecordProgress;
    }
    this.audioListener = config.audioListener;
    this.sfxPlayer = config.sfxPlayer;
    this.clock = config.clock;
    this.animationStepDelayMs =
      config.animationStepDelayMs ?? DEFAULT_ANIMATION_STEP_DELAY_MS;
    this.onExitHome = config.onExitHome;
    this.onLevelCompleted = config.onLevelCompleted;
    this.onLevelFailed = config.onLevelFailed;
    this.aspectPipeline = config.aspectPipeline;
  }

  public startLevel(levelNumber: number): void {
    this.sessionGeneration += 1;
    const generation = this.sessionGeneration;

    if (!this.levelSource) {
      this.initializeSession(findHexaSortLevel(levelNumber), HEXA_SORT_LEVELS.length);
      return;
    }

    const levelResult = this.levelSource.loadLevel(levelNumber);
    const totalResult = this.levelSource.getTotalLevels();
    const isAsync =
      typeof (levelResult as Promise<HexaSortLevelConfig>)?.then === 'function' ||
      typeof (totalResult as Promise<number>)?.then === 'function';

    if (!isAsync) {
      this.initializeSession(
        levelResult as HexaSortLevelConfig,
        totalResult as number,
      );
      return;
    }

    if (this.loadLevelsUseCase) {
      const localLevel = findHexaSortLevel(levelNumber);
      this.initializeSession(localLevel, this.totalLevels);
      void this.loadLevelsUseCase
        .execute({ gameId: SORT_GAME_ID, levelNumber })
        .then(
          (result) => this.applyRemoteLevelResult(generation, localLevel, result),
          () => {
            // Local level is already booted synchronously; keep playing offline.
          },
        );
      return;
    }
  }

  private applyRemoteLevelResult(
    generation: number,
    localLevel: HexaSortLevelConfig,
    result: LoadVariantLevelsResponse<HexaSortLevelConfig>,
  ): void {
    if (generation !== this.sessionGeneration) {
      return;
    }
    const remoteLevel = result.level ?? localLevel;
    const nextTotal = Math.max(1, result.totalLevels);
    const hasNotMoved = (this.engine?.getState().moveCount ?? 0) === 0;
    if (hasNotMoved && hasSortLevelConfigChanged(localLevel, remoteLevel)) {
      this.initializeSession(remoteLevel, nextTotal, true);
      return;
    }
    if (nextTotal !== this.totalLevels) {
      this.totalLevels = nextTotal;
      this.publishView();
    }
  }

  private initializeSession(
    level: HexaSortLevelConfig,
    totalLevels: number,
    silent = false,
  ): void {
    this.currentLevelNumber = level.levelNumber;
    this.totalLevels = Math.max(1, totalLevels);
    this.isPaused = false;
    this.isAnimating = false;
    this.animationFrame = null;
    this.preview = null;
    this.lastPointsEarned = null;
    this.outcomeNotified = false;
    this.lastTurnTrace = null;

    const factory = new HexaSortVariantFactory({ level });
    const random = new SeededRandom(level.seed);
    const pieceSource = factory.createPieceSource(random);
    const rules = factory.createRules(random, pieceSource);
    const scoring = factory.createScoringPolicy();

    const engine = new GameEngine<
      ColorStack,
      SortMove<HexCoord>,
      SortState<HexCoord, HexDirection>
    >({
      rules,
      scoring,
      random,
      undoLimit: factory.createUndoLimit(),
    });

    const baseStart = new StartGameUseCase(engine);
    const startUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(baseStart, 'sort.start_game')
      : baseStart;
    void startUseCase.execute({ initialState: factory.createInitialState(pieceSource) });

    const baseApplyMove = new ApplyMoveUseCase(engine);
    const moveAudioListener = this.createMoveAudioListener();
    const withAudio = moveAudioListener
      ? new AudioFeedbackUseCaseDecorator({
          inner: baseApplyMove,
          audioListener: moveAudioListener,
        })
      : baseApplyMove;
    this.applyMoveUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(withAudio, 'sort.apply_move')
      : withAudio;
    const baseUndoRedo = new UndoRedoUseCase(engine);
    this.undoRedoUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(baseUndoRedo, 'sort.undo_redo')
      : baseUndoRedo;
    this.engine = engine;

    if (!silent) {
      this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
    }
    void this.hydrateBestScore();
    this.publishView();
  }

  public previewCell(q: number, r: number): void {
    if (!this.engine || this.isPaused || this.isAnimating) {
      return;
    }
    const state = this.engine.getState();
    if (state.status !== GameStatus.PLAYING) {
      return;
    }
    const coord = new HexCoord(q, r);
    if (!state.board.hasCell(coord)) {
      this.clearPreview();
      return;
    }
    const isValid = state.board.isEmpty(coord);
    if (this.preview && this.preview.key === coord.key && this.preview.isValid === isValid) {
      return;
    }
    this.preview = { key: coord.key, isValid };
    this.publishView();
  }

  public clearPreview(): void {
    if (!this.preview) {
      return;
    }
    this.preview = null;
    this.publishView();
  }

  public async placeAt(q: number, r: number): Promise<boolean> {
    if (!this.canExecuteMove()) {
      return false;
    }

    const beforeState = this.engine!.getState();
    const coord = new HexCoord(q, r);
    const generation = this.sessionGeneration;
    const outcome = await this.applyMoveUseCase!.execute({ move: { target: coord } });

    this.preview = null;
    if (!outcome.success) {
      this.publishView();
      return false;
    }

    this.recordTurnScore(outcome);
    this.lastTurnTrace = {
      placedCoord: coord,
      placedTiles: [...beforeState.currentStack.tiles],
      events: outcome.events,
      moveNumber: outcome.state.moveCount,
      afterBoard: outcome.state.board,
      afterGoalsCompleted: outcome.state.goalsCompleted,
    };
    const completed = await this.runCascadeAnimation(beforeState, coord, outcome, generation);
    if (!completed) {
      return true;
    }

    if (this.animationStepDelayMs > 0) {
      this.playDeferredTerminalCue(outcome.state.status);
    }
    this.publishView();
    await this.notifyOutcomeIfTerminal(outcome.state);
    return true;
  }

  private createMoveAudioListener(): IGameAudioEventListener | undefined {
    const listener = this.audioListener;
    if (!listener || this.animationStepDelayMs <= 0) {
      return listener;
    }
    return {
      onMoveOutcome: (outcome) => {
        if (!outcome.success) {
          listener.onMoveOutcome(outcome);
          return;
        }
        listener.onMoveOutcome({
          ...outcome,
          events: [],
          state: { ...outcome.state, status: GameStatus.PLAYING },
        });
      },
      onGameEvent: (event) => listener.onGameEvent(event),
    };
  }

  private playDeferredTerminalCue(status: GameStatus): void {
    if (status === GameStatus.WON) {
      this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.VICTORY);
    } else if (status === GameStatus.LOST) {
      this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.DEFEAT);
    }
  }

  private canExecuteMove(): boolean {
    return Boolean(this.engine && this.applyMoveUseCase && !this.isPaused && !this.isAnimating);
  }

  private recordTurnScore(outcome: MoveOutcome<SortState<HexCoord, HexDirection>>): void {
    this.lastPointsEarned = outcome.scoreResult?.pointsEarned ?? null;
    if (outcome.state.score > this.bestScore) {
      this.bestScore = outcome.state.score;
    }
  }

  private async runCascadeAnimation(
    beforeState: SortState<HexCoord, HexDirection>,
    coord: HexCoord,
    outcome: MoveOutcome<SortState<HexCoord, HexDirection>>,
    generation: number,
  ): Promise<boolean> {
    if (this.animationStepDelayMs <= 0) {
      return true;
    }
    this.isAnimating = true;
    this.animationBaseGoals = beforeState.goalsCompleted;
    await playSortCascadeAnimation({
      beforeBoard: beforeState.board,
      placedCoord: coord,
      placedTiles: beforeState.currentStack.tiles,
      events: outcome.events,
      moveNumber: outcome.state.moveCount,
      stepDelayMs: this.animationStepDelayMs,
      isCancelled: () => this.sessionGeneration !== generation,
      onFrame: (frame) => {
        this.animationFrame = frame;
        this.publishView();
      },
      onEvent: (event) => {
        this.audioListener?.onGameEvent(event);
      },
    });
    if (this.sessionGeneration !== generation) {
      return false;
    }
    this.isAnimating = false;
    this.animationFrame = null;
    return true;
  }

  public async undo(): Promise<boolean> {
    if (!this.undoRedoUseCase || !this.engine || this.isPaused || this.isAnimating) {
      return false;
    }
    const trace = this.lastTurnTrace;
    const generation = this.sessionGeneration;
    const response = await this.undoRedoUseCase.execute({
      direction: HistoryDirection.UNDO,
    });
    if (!response.outcome.success) {
      return false;
    }
    this.lastTurnTrace = null;
    this.preview = null;
    this.lastPointsEarned = null;
    this.outcomeNotified = false;
    this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.UNDO);

    if (trace && this.animationStepDelayMs > 0) {
      this.isAnimating = true;
      this.animationBaseGoals = trace.afterGoalsCompleted;
      await playSortUndoAnimation({
        afterBoard: trace.afterBoard,
        placedCoord: trace.placedCoord,
        placedTiles: trace.placedTiles,
        events: trace.events,
        moveNumber: trace.moveNumber,
        stepDelayMs: this.animationStepDelayMs,
        isCancelled: () => this.sessionGeneration !== generation,
        onFrame: (frame) => {
          this.animationFrame = frame;
          this.publishView();
        },
      });
      if (this.sessionGeneration !== generation) {
        return true;
      }
      this.isAnimating = false;
      this.animationFrame = null;
    }

    this.publishView();
    return true;
  }

  public togglePause(): void {
    this.isPaused = !this.isPaused;
    this.preview = null;
    this.publishView();
  }

  public restartLevel(): void {
    this.startLevel(this.currentLevelNumber);
  }

  public nextLevel(): void {
    const next = Math.min(this.totalLevels, this.currentLevelNumber + 1);
    this.startLevel(next);
  }

  public exitToHome(): void {
    this.sessionGeneration += 1;
    this.engine = undefined;
    this.isPaused = false;
    this.isAnimating = false;
    this.animationFrame = null;
    this.preview = null;
    this.onExitHome();
  }

  private async notifyOutcomeIfTerminal(
    state: SortState<HexCoord, HexDirection>,
  ): Promise<void> {
    if (this.outcomeNotified) {
      return;
    }
    if (state.status === GameStatus.WON) {
      this.outcomeNotified = true;
      await this.persistLevelWin(state);
      this.onLevelCompleted?.(this.buildSummary(state, true));
      return;
    }
    if (state.status === GameStatus.LOST) {
      this.outcomeNotified = true;
      this.onLevelFailed?.(this.buildSummary(state, false));
    }
  }

  public resetSessionProgress(): void {
    this.bestScoreEpoch += 1;
    this.bestScore = 0;
  }

  private async hydrateBestScore(): Promise<void> {
    if (!this.progressRepository) {
      return;
    }
    const epoch = this.bestScoreEpoch;
    try {
      const progress = await this.progressRepository.findByVariant(SORT_GAME_ID);
      if (epoch !== this.bestScoreEpoch) {
        return;
      }
      const nextBest = progress?.bestScore ?? 0;
      if (nextBest > this.bestScore) {
        this.bestScore = nextBest;
        this.publishView();
      }
    } catch {
      // Offline / guest safe: keep local best score
    }
  }

  private async persistLevelWin(state: SortState<HexCoord, HexDirection>): Promise<void> {
    if (!this.recordProgressUseCase) {
      return;
    }
    try {
      await this.recordProgressUseCase.execute({
        variantId: SORT_GAME_ID,
        status: state.status,
        score: state.score,
        level: this.currentLevelNumber,
      });
    } catch {
      // Progress save failure must not block victory presentation
    }
  }

  private buildSummary(
    state: SortState<HexCoord, HexDirection>,
    won: boolean,
  ): SortLevelCompletedSummary {
    return {
      gameId: SORT_GAME_ID,
      levelNumber: state.levelNumber,
      totalLevels: this.totalLevels,
      score: state.score,
      moves: state.moveCount,
      goalsCompleted: state.goalsCompleted,
      goalTarget: state.goalTarget,
      won,
      finishedAtIso: new Date(this.clock ? this.clock.nowMillis() : Date.now()).toISOString(),
    };
  }

  private buildCellViews(
    state: SortState<HexCoord, HexDirection>,
    frame: CascadeAnimationFrame | null,
  ): SortCellViewDTO[] {
    const clearedKeys = frame
      ? frame.clearedKeys
      : new Set(state.clearedStackCoords.map((c) => c.key));

    return state.board.shape.allCoords().map((coord) => {
      const tiles = frame
        ? (frame.tilesByKey.get(coord.key) ?? [])
        : [...(state.board.getCell(coord)?.tiles ?? [])];
      const previewState = this.resolveCellPreview(coord.key, frame !== null);
      return {
        key: coord.key,
        q: coord.q,
        r: coord.r,
        tiles,
        previewState,
        justCleared: clearedKeys.has(coord.key),
      };
    });
  }

  private resolveCellPreview(coordKey: string, animating: boolean): CellPreviewState {
    if (animating || !this.preview || this.preview.key !== coordKey) {
      return 'NONE';
    }
    return this.preview.isValid ? 'VALID' : 'INVALID';
  }

  private resolveModeMeta(): { readonly titleKey: string; readonly accentColor: string } {
    const descriptor = this.catalog.findById(SORT_GAME_ID);
    return {
      titleKey: descriptor ? descriptor.nameKey : 'game.sort.name',
      accentColor: descriptor ? descriptor.accentColor : 'cyan',
    };
  }

  private resolveDisplayedGoals(
    state: SortState<HexCoord, HexDirection>,
    frame: CascadeAnimationFrame | null,
  ): number {
    return frame ? this.animationBaseGoals + frame.goalsDelta : state.goalsCompleted;
  }

  private publishView(): void {
    if (!this.engine) {
      return;
    }
    const state = this.engine.getState();
    const meta = this.resolveModeMeta();
    const frame = this.animationFrame;
    const settled = !this.isAnimating;

    const view: SortPlayViewDTO = {
      gameId: SORT_GAME_ID,
      titleKey: meta.titleKey,
      accentColor: meta.accentColor,
      levelNumber: state.levelNumber,
      totalLevels: this.totalLevels,
      goalsCompleted: this.resolveDisplayedGoals(state, frame),
      goalTarget: state.goalTarget,
      clearThreshold: state.clearThreshold,
      score: state.score,
      bestScore: Math.max(this.bestScore, state.score),
      moveCount: state.moveCount,
      isPaused: this.isPaused,
      isWon: settled && state.status === GameStatus.WON,
      isLost: settled && state.status === GameStatus.LOST,
      canUndo: settled && this.engine.canUndo(),
      isAnimating: this.isAnimating,
      cells: this.buildCellViews(state, frame),
      nextStack: {
        tiles: [...state.currentStack.tiles],
        topColor: state.currentStack.topColor() ?? null,
        height: state.currentStack.height,
      },
      activePlacement: frame ? frame.activePlacement : null,
      activeTransfer: frame ? frame.activeTransfer : null,
      activeClear: frame ? frame.activeClear : null,
      lastPointsEarned: this.lastPointsEarned,
      lastStacksCleared: state.lastStacksCleared,
      lastCascadeDepth: state.lastCascadeDepth,
    };

    this.output.present(view);
  }
}
