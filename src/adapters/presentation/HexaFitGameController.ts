import {
  HistoryDirection,
  type CellPreviewState,
  type FitCellViewDTO,
  type FitPieceViewDTO,
  type GameId,
} from '../../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type IClockPort,
  type IFitGamePlayOutputPort,
  type IFitHistoryController,
  type IFitMoveActionsController,
  type IFitSessionController,
  type IGameAudioEventListener,
  type IGameModeCatalog,
  type IProgressRepository,
  type ISoundEffectPlayer,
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
import { GameEngine, type MoveOutcome } from '../../domain/engine';
import { GameStatus } from '../../domain/rules/game-status';
import { HexCoord } from '../../domain/topology/hex-coord';
import type { HexDirection } from '../../domain/topology/hex-direction';
import {
  FIT_EVENT_TYPES,
  FitPieceGeometryService,
  HEXA_FIT_LEVELS,
  HexaFitVariantFactory,
  findHexaFitLevel,
  type FitCell,
  type FitMove,
  type FitState,
  type HexaFitLevelConfig,
} from '../../domain/variants/hexa-fit';

export interface FitLevelCompletedSummary {
  readonly gameId: GameId;
  readonly levelNumber: number;
  readonly totalLevels: number;
  readonly score: number;
  readonly moves: number;
  readonly elapsedSeconds: number;
  readonly stars: number;
  readonly finishedAtIso: string;
}

export interface HexaFitGameControllerConfig {
  readonly output: IFitGamePlayOutputPort;
  readonly catalog: IGameModeCatalog;
  readonly levelSource?: IVariantLevelSource<HexaFitLevelConfig>;
  readonly progressRepository?: IProgressRepository;
  readonly audioListener?: IGameAudioEventListener;
  readonly sfxPlayer?: ISoundEffectPlayer;
  readonly clock?: IClockPort;
  readonly onExitHome: () => void;
  readonly onLevelCompleted?: (summary: FitLevelCompletedSummary) => void;
  readonly aspectPipeline?: IUseCaseAspectPipeline;
}

interface FitPreviewState {
  readonly keys: ReadonlySet<string>;
  readonly isValid: boolean;
}

const FIT_GAME_ID: GameId = 'fit';

/**
 * HexaFitGameController (Presentation/Application Adapter)
 *
 * Orchestrates a live Hexa Fit level session on the generic GameEngine using
 * StartGameUseCase, ApplyMoveUseCase (wrapped in AudioFeedbackUseCaseDecorator),
 * UndoRedoUseCase (unlimited Memento history), RecordProgressUseCase, and
 * IVariantLevelSource<HexaFitLevelConfig>.
 */
export class HexaFitGameController
  implements IFitSessionController, IFitMoveActionsController, IFitHistoryController
{
  private readonly output: IFitGamePlayOutputPort;
  private readonly catalog: IGameModeCatalog;
  private readonly loadLevelsUseCase?: IUseCase<
    LoadVariantLevelsRequest,
    LoadVariantLevelsResponse<HexaFitLevelConfig>
  >;
  private readonly recordProgressUseCase?: IUseCase<
    RecordProgressRequest,
    RecordProgressResponse
  >;
  private readonly audioListener?: IGameAudioEventListener;
  private readonly sfxPlayer?: ISoundEffectPlayer;
  private readonly clock?: IClockPort;
  private readonly onExitHome: () => void;
  private readonly onLevelCompleted?: (summary: FitLevelCompletedSummary) => void;
  private readonly aspectPipeline?: IUseCaseAspectPipeline;

  private factory?: HexaFitVariantFactory;
  private geometry?: FitPieceGeometryService;
  private engine?: GameEngine<FitCell, FitMove<HexCoord>, FitState<HexCoord, HexDirection>>;
  private applyMoveUseCase?: IUseCase<
    ApplyMoveRequest<FitMove<HexCoord>>,
    MoveOutcome<FitState<HexCoord, HexDirection>>
  >;
  private undoRedoUseCase?: IUseCase<
    UndoRedoRequest,
    UndoRedoResponse<FitState<HexCoord, HexDirection>>
  >;

  private currentLevel: HexaFitLevelConfig = HEXA_FIT_LEVELS[0];
  private totalLevels: number = HEXA_FIT_LEVELS.length;
  private selectedPieceId: string | null = null;
  private preview: FitPreviewState | null = null;
  private isPaused = false;
  private sessionGeneration = 0;
  private startedAtMs = 0;
  private pausedElapsedMs = 0;
  private pauseStartedAtMs: number | null = null;
  private feedbackBadgeText: string | null = null;
  private feedbackTier: 'normal' | 'combo' | 'super' | 'mega' = 'normal';
  private feedbackNonce = 0;

  public constructor(config: HexaFitGameControllerConfig) {
    this.output = config.output;
    this.catalog = config.catalog;
    if (config.levelSource) {
      const baseLoadLevels = new LoadVariantLevelsUseCase<HexaFitLevelConfig>({
        primary: config.levelSource,
      });
      this.loadLevelsUseCase = config.aspectPipeline
        ? config.aspectPipeline.decorate(baseLoadLevels, 'fit.load_levels')
        : baseLoadLevels;
    }
    if (config.progressRepository) {
      const baseRecordProgress = new RecordProgressUseCase(config.progressRepository);
      this.recordProgressUseCase = config.aspectPipeline
        ? config.aspectPipeline.decorate(baseRecordProgress, 'fit.record_progress')
        : baseRecordProgress;
    }
    this.audioListener = config.audioListener;
    this.sfxPlayer = config.sfxPlayer;
    this.clock = config.clock;
    this.onExitHome = config.onExitHome;
    this.onLevelCompleted = config.onLevelCompleted;
    this.aspectPipeline = config.aspectPipeline;
  }

  public startLevel(levelNumber: number): void {
    const generation = ++this.sessionGeneration;
    const localLevel = findHexaFitLevel(levelNumber);
    this.bootSessionWithLevel(localLevel);
    void this.hydrateRemoteLevel(levelNumber, generation);
  }

  public togglePause(): void {
    if (!this.engine) return;
    if (this.isPaused) {
      if (this.pauseStartedAtMs !== null) {
        this.pausedElapsedMs += this.nowMs() - this.pauseStartedAtMs;
        this.pauseStartedAtMs = null;
      }
      this.isPaused = false;
    } else {
      this.pauseStartedAtMs = this.nowMs();
      this.isPaused = true;
    }
    this.publishView();
  }

  public restartLevel(): void {
    this.startLevel(this.currentLevel.levelNumber);
  }

  public nextLevel(): void {
    const nextNumber = Math.min(this.totalLevels, this.currentLevel.levelNumber + 1);
    this.startLevel(nextNumber);
  }

  public exitToHome(): void {
    this.sessionGeneration += 1;
    this.isPaused = false;
    this.preview = null;
    this.onExitHome();
  }

  public selectPiece(pieceId: string | null): void {
    if (!this.engine || this.isPaused) return;
    const state = this.engine.getState();
    if (pieceId !== null && !state.trayPieces.some((piece) => piece.id === pieceId)) {
      return;
    }
    this.selectedPieceId = pieceId;
    this.preview = null;
    this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.PIECE_SELECT);
    this.publishView();
  }

  public async rotatePiece(pieceId: string, steps = 1): Promise<boolean> {
    if (!this.applyMoveUseCase || !this.engine || this.isPaused) return false;
    const outcome = await this.applyMoveUseCase.execute({
      move: { kind: 'rotate-tray', pieceId, steps },
    });
    if (!outcome.success) return false;
    this.selectedPieceId = pieceId;
    this.preview = null;
    this.publishView();
    return true;
  }

  public previewPlacement(pieceId: string, anchorQ: number, anchorR: number): void {
    if (!this.engine || !this.geometry || this.isPaused) return;
    const state = this.engine.getState();
    const piece = state.trayPieces.find((item) => item.id === pieceId);
    if (!piece) {
      this.clearPreview();
      return;
    }
    const anchor = new HexCoord(anchorQ, anchorR);
    const targetCoords = this.geometry.getTargetCoords(piece, anchor);
    const isValid =
      targetCoords.length > 0 &&
      targetCoords.every((coord) => state.board.hasCell(coord) && state.board.isEmpty(coord));
    this.preview = {
      keys: new Set(targetCoords.map((coord) => coord.key)),
      isValid,
    };
    this.publishView();
  }

  public clearPreview(): void {
    if (!this.preview) return;
    this.preview = null;
    this.publishView();
  }

  public async placePiece(pieceId: string, anchorQ: number, anchorR: number): Promise<boolean> {
    if (!this.applyMoveUseCase || !this.engine || this.isPaused) return false;
    const outcome = await this.applyMoveUseCase.execute({
      move: { kind: 'place', pieceId, anchor: new HexCoord(anchorQ, anchorR) },
    });
    this.preview = null;
    if (!outcome.success) {
      this.publishView();
      return false;
    }
    this.updatePositiveFeedback(outcome);
    this.ensureValidSelection(outcome.state);
    this.publishView();
    if (outcome.state.status === GameStatus.WON) {
      this.handleVictory(outcome.state);
    }
    return true;
  }

  public async removePlacedPiece(pieceId: string): Promise<boolean> {
    if (!this.applyMoveUseCase || !this.engine || this.isPaused) return false;
    const outcome = await this.applyMoveUseCase.execute({
      move: { kind: 'remove', pieceId },
    });
    if (!outcome.success) return false;
    this.selectedPieceId = pieceId;
    this.preview = null;
    this.publishView();
    return true;
  }

  public async undo(): Promise<boolean> {
    if (!this.undoRedoUseCase || !this.engine || this.isPaused) return false;
    const { outcome } = await this.undoRedoUseCase.execute({ direction: HistoryDirection.UNDO });
    if (!outcome.success) return false;
    this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.UNDO);
    this.preview = null;
    this.ensureValidSelection(outcome.state);
    this.publishView();
    return true;
  }

  public async redo(): Promise<boolean> {
    if (!this.undoRedoUseCase || !this.engine || this.isPaused) return false;
    const { outcome } = await this.undoRedoUseCase.execute({ direction: HistoryDirection.REDO });
    if (!outcome.success) return false;
    this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.REDO);
    this.preview = null;
    this.ensureValidSelection(outcome.state);
    this.publishView();
    return true;
  }

  private async hydrateRemoteLevel(levelNumber: number, generation: number): Promise<void> {
    if (!this.loadLevelsUseCase) return;
    try {
      const result = await this.loadLevelsUseCase.execute({
        gameId: FIT_GAME_ID,
        levelNumber,
      });
      if (generation !== this.sessionGeneration) return;
      this.totalLevels = Math.max(1, result.totalLevels);
      const hasStartedPlaying = (this.engine?.getState().moveCount ?? 0) > 0;
      if (!hasStartedPlaying && result.level) {
        this.bootSessionWithLevel(result.level);
      } else {
        this.publishView();
      }
    } catch {
      // Offline fallback already booted synchronously.
    }
  }

  private bootSessionWithLevel(level: HexaFitLevelConfig): void {
    this.currentLevel = level;
    this.isPaused = false;
    this.preview = null;
    this.startedAtMs = this.nowMs();
    this.pausedElapsedMs = 0;
    this.pauseStartedAtMs = null;
    this.feedbackBadgeText = null;
    this.feedbackTier = 'normal';

    this.factory = new HexaFitVariantFactory({
      level,
      getElapsedSeconds: () => this.getElapsedSeconds(),
    });
    this.geometry = new FitPieceGeometryService(this.factory.createTopology());
    this.engine = new GameEngine<FitCell, FitMove<HexCoord>, FitState<HexCoord, HexDirection>>({
      rules: this.factory.createRules(),
      scoring: this.factory.createScoringPolicy(),
      undoLimit: this.factory.createUndoLimit(),
    });

    const baseStart = new StartGameUseCase(this.engine);
    const startUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(baseStart, 'fit.start_game')
      : baseStart;
    const initialState = this.factory.createInitialState();
    void startUseCase.execute({ initialState });

    const baseApply = new ApplyMoveUseCase(this.engine);
    const withAudio = this.audioListener
      ? new AudioFeedbackUseCaseDecorator({ inner: baseApply, audioListener: this.audioListener })
      : baseApply;
    this.applyMoveUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(withAudio, 'fit.apply_move')
      : withAudio;
    const baseUndoRedo = new UndoRedoUseCase(this.engine);
    this.undoRedoUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(baseUndoRedo, 'fit.undo_redo')
      : baseUndoRedo;
    this.selectedPieceId = initialState.trayPieces[0]?.id ?? null;
    this.publishView();
  }

  private updatePositiveFeedback(
    outcome: MoveOutcome<FitState<HexCoord, HexDirection>>,
  ): void {
    const placedEvent = outcome.events.find((e) => e.type === FIT_EVENT_TYPES.PIECE_PLACED);
    if (!placedEvent) return;
    const payload = placedEvent.payload ?? {};
    const prev = Number(payload.previousCoverageRatio ?? 0);
    const curr = Number(payload.currentCoverageRatio ?? 0);
    const contacts = Number(payload.adjacentContacts ?? 0);
    const badge = this.resolveFeedbackBadge(prev, curr, contacts);
    if (badge) {
      this.setFeedback(badge.text, badge.tier);
    }
  }

  private resolveFeedbackBadge(
    prev: number,
    curr: number,
    contacts: number,
  ): { readonly text: string; readonly tier: 'combo' | 'super' | 'mega' } | null {
    if (curr >= 1) return { text: 'PERFECT FIT!', tier: 'mega' };
    if (prev < 0.8 && curr >= 0.8) return { text: 'ALMOST THERE!', tier: 'super' };
    if (prev < 0.5 && curr >= 0.5) return { text: 'HALFWAY!', tier: 'combo' };
    return contacts >= 3 ? { text: 'GREAT FIT!', tier: 'combo' } : null;
  }

  private setFeedback(text: string, tier: 'normal' | 'combo' | 'super' | 'mega'): void {
    this.feedbackBadgeText = text;
    this.feedbackTier = tier;
    this.feedbackNonce += 1;
  }

  private handleVictory(state: FitState<HexCoord, HexDirection>): void {
    const progressModel = this.factory?.createProgressModel();
    const stars = progressModel?.calculateStars(state) ?? 1;
    const elapsedSeconds = this.getElapsedSeconds();

    if (this.recordProgressUseCase) {
      void this.recordProgressUseCase.execute({
        variantId: FIT_GAME_ID,
        status: GameStatus.WON,
        score: state.score,
        level: state.levelNumber,
        stars,
      });
    }

    this.onLevelCompleted?.({
      gameId: FIT_GAME_ID,
      levelNumber: state.levelNumber,
      totalLevels: this.totalLevels,
      score: state.score,
      moves: state.moveCount,
      elapsedSeconds,
      stars,
      finishedAtIso: new Date(this.nowMs()).toISOString(),
    });
  }

  private ensureValidSelection(state: FitState<HexCoord, HexDirection>): void {
    if (
      this.selectedPieceId &&
      state.trayPieces.some((piece) => piece.id === this.selectedPieceId)
    ) {
      return;
    }
    this.selectedPieceId = state.trayPieces[0]?.id ?? null;
  }

  private getElapsedSeconds(): number {
    const activePauseMs =
      this.pauseStartedAtMs !== null ? this.nowMs() - this.pauseStartedAtMs : 0;
    const elapsedMs = Math.max(0, this.nowMs() - this.startedAtMs - this.pausedElapsedMs - activePauseMs);
    return Math.floor(elapsedMs / 1000);
  }

  private nowMs(): number {
    return this.clock ? this.clock.nowMillis() : Date.now();
  }

  private publishView(): void {
    if (!this.engine || !this.geometry) return;
    const state = this.engine.getState();
    const descriptor = this.catalog.findById(FIT_GAME_ID);
    const cells = this.buildCellViews(state);
    const trayPieces = this.buildTrayViews(state);
    const progressModel = this.factory?.createProgressModel();
    const starsEarned =
      state.status === GameStatus.WON ? progressModel?.calculateStars(state) : undefined;

    this.output.present({
      gameId: FIT_GAME_ID,
      accentColor: descriptor?.accentColor ?? 'cyan',
      levelNumber: state.levelNumber,
      totalLevels: this.totalLevels,
      levelNameEs: this.currentLevel.name.es,
      levelNameEn: this.currentLevel.name.en,
      score: state.score,
      moveCount: state.moveCount,
      coveredCells: state.board.occupiedCount,
      totalCells: state.board.cellCount,
      cells,
      trayPieces,
      selectedPieceId: this.selectedPieceId,
      starThresholds: state.starThresholds,
      canUndo: this.engine.canUndo(),
      canRedo: this.engine.canRedo(),
      isPaused: this.isPaused,
      isWon: state.status === GameStatus.WON,
      ...(starsEarned !== undefined ? { starsEarned } : {}),
      feedbackBadgeText: this.feedbackBadgeText,
      feedbackTier: this.feedbackTier,
      feedbackNonce: this.feedbackNonce,
    });
  }

  private buildCellViews(state: FitState<HexCoord, HexDirection>): readonly FitCellViewDTO[] {
    const coords = state.board.shape.allCoords();
    return Object.freeze(
      coords.map((coord) => {
        const content = state.board.getCell(coord);
        const preview = this.resolvePreviewForKey(coord.key);
        return Object.freeze({
          key: coord.key,
          q: coord.q,
          r: coord.r,
          pieceId: content?.pieceId ?? null,
          color: content?.color ?? null,
          preview,
        });
      }),
    );
  }

  private buildTrayViews(state: FitState<HexCoord, HexDirection>): readonly FitPieceViewDTO[] {
    const geometry = this.geometry!;
    return Object.freeze(
      state.trayPieces.map((piece) => ({
        id: piece.id,
        color: piece.color,
        rotationSteps: piece.rotationSteps,
        cells: Object.freeze(
          geometry.getRotatedRelativeCoords(piece).map((coord) => ({ q: coord.q, r: coord.r })),
        ),
        isSelected: piece.id === this.selectedPieceId,
      })),
    );
  }

  private resolvePreviewForKey(key: string): CellPreviewState {
    if (!this.preview || !this.preview.keys.has(key)) {
      return 'NONE';
    }
    return this.preview.isValid ? 'VALID' : 'INVALID';
  }
}
