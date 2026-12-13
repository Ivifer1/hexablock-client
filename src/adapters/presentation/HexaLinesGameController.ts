import type {
  CellPreviewState,
  GameId,
  GamePlayCellDTO,
  GamePlayViewDTO,
  TrayPieceViewDTO,
} from '../../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type IClockPort,
  type IGameAudioEventListener,
  type IGameModeCatalog,
  type IGamePieceActionsController,
  type IGamePlayController,
  type IProgressRepository,
  type ISessionResettable,
  type ISoundEffectPlayer,
  type IUseCase,
} from '../../application/ports';
import type { IGamePlayOutputPort } from '../../application/ports/output/IGamePlayOutputPort';
import {
  AudioFeedbackUseCaseDecorator,
  type IUseCaseAspectPipeline,
} from '../../application/aspects';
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
import { GameEngine, type MoveOutcome } from '../../domain/engine';
import { SeededRandom } from '../../domain/random/seeded-random';
import { GameStatus } from '../../domain/rules/game-status';
import { PiecePlacementValidationService } from '../../domain/services/piece-placement-validation.service';
import { HexCoord } from '../../domain/topology/hex-coord';
import type { HexDirection } from '../../domain/topology/hex-direction';
import {
  HexaLinesVariantFactory,
  HexLinesGeometryStrategy,
  LINES_EVENT_TYPES,
  type HexaLinesColor,
  type LinesMove,
  type LinesPiece,
  type LinesState,
} from '../../domain/variants/hexa-lines';

export interface MatchCompletedSummary {
  readonly gameId: GameId;
  readonly score: number;
  readonly moves: number;
  readonly linesCleared: number;
  readonly maxStreak: number;
  readonly finishedAtIso: string;
}

export interface HexaLinesGameControllerConfig {
  readonly output: IGamePlayOutputPort;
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

interface PreviewSnapshot {
  readonly keys: ReadonlySet<string>;
  readonly isValid: boolean;
}

/**
 * Presentation/Application adapter orchestrating a live Hexa Lines session
 * with drag-and-drop preview, 60-degree piece rotation, and live progress sync.
 */
export class HexaLinesGameController
  implements IGamePlayController, IGamePieceActionsController, ISessionResettable
{
  private readonly factory = new HexaLinesVariantFactory();
  private readonly geometry = new HexLinesGeometryStrategy();
  private readonly placementValidator = new PiecePlacementValidationService<
    HexaLinesColor,
    HexCoord,
    HexDirection
  >();
  private readonly output: IGamePlayOutputPort;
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
    HexaLinesColor,
    LinesMove<HexCoord>,
    LinesState<HexCoord, HexDirection>
  >;
  private applyMoveUseCase?: IUseCase<
    ApplyMoveRequest<LinesMove<HexCoord>>,
    MoveOutcome<LinesState<HexCoord, HexDirection>>
  >;
  private activeGameId: GameId = '';
  private titleKey = 'game.lines.name';
  private accentColor = 'cyan';
  private bestScore = 0;
  private bestScoreEpoch = 0;
  private isPaused = false;
  private isNewBest = false;
  private selectedTrayIndex: number | null = null;
  private trayRotations: number[] = [0, 0, 0];
  private preview: PreviewSnapshot | null = null;
  private lastPointsEarned: number | null = null;
  private lastLinesCleared = 0;
  private lastClearedKeys: ReadonlySet<string> = new Set();
  private totalLinesCleared = 0;
  private maxStreak = 0;
  private matchRecorded = false;
  private sessionCounter = 1;

  public constructor(config: HexaLinesGameControllerConfig) {
    this.output = config.output;
    this.catalog = config.catalog;
    this.progressRepository = config.progressRepository;
    this.aspectPipeline = config.aspectPipeline;
    if (config.progressRepository) {
      const baseRecordProgress = new RecordProgressUseCase(config.progressRepository);
      this.recordProgressUseCase = this.aspectPipeline
        ? this.aspectPipeline.decorate(baseRecordProgress, 'lines.record_progress')
        : baseRecordProgress;
    }
    this.audioListener = config.audioListener;
    this.sfxPlayer = config.sfxPlayer;
    this.clock = config.clock;
    this.onExitHome = config.onExitHome;
    this.onBestScoreUpdated = config.onBestScoreUpdated;
    this.onMatchCompleted = config.onMatchCompleted;
    this.seedProvider = config.seedProvider ?? (() => this.nextSeed());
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

  public selectTrayPiece(trayIndex: number): void {
    if (!this.canInteract()) return;
    if (!this.engine?.getState().tray[trayIndex]) return;

    if (this.selectedTrayIndex === trayIndex) {
      this.rotateTrayPiece(trayIndex);
      return;
    }

    this.selectedTrayIndex = trayIndex;
    this.preview = null;
    this.lastClearedKeys = new Set();
    this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.PIECE_SELECT);
    this.presentCurrentState();
  }

  public rotateTrayPiece(trayIndex: number): void {
    if (!this.canInteract()) return;
    if (!this.engine?.getState().tray[trayIndex]) return;

    this.trayRotations[trayIndex] = ((this.trayRotations[trayIndex] ?? 0) + 1) % 6;
    this.selectedTrayIndex = trayIndex;
    this.preview = null;
    this.lastClearedKeys = new Set();
    this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.PIECE_ROTATE);
    this.presentCurrentState();
  }

  public previewPlacement(trayIndex: number, q: number, r: number): void {
    if (!this.canInteract() || !this.engine) return;
    this.lastClearedKeys = new Set();
    const state = this.engine.getState();
    const piece = state.tray[trayIndex];
    if (!piece) {
      this.clearPreview();
      return;
    }

    const coords = this.computeTargetCoords(piece, trayIndex, new HexCoord(q, r));
    const isValid = this.placementValidator.execute(state.board, coords);
    this.preview = {
      keys: new Set(coords.map((c) => c.key)),
      isValid,
    };
    this.presentCurrentState();
  }

  public clearPreview(): void {
    if (!this.preview) return;
    this.preview = null;
    this.presentCurrentState();
  }

  public async placeAtCell(q: number, r: number): Promise<void> {
    if (this.selectedTrayIndex === null) return;
    await this.placePieceAt(this.selectedTrayIndex, q, r);
  }

  public async placePieceAt(trayIndex: number, q: number, r: number): Promise<void> {
    if (!this.canInteract() || !this.applyMoveUseCase) return;

    this.preview = null;
    const outcome = await this.applyMoveUseCase.execute({
      move: {
        trayIndex,
        anchor: new HexCoord(q, r),
        rotationSteps: this.trayRotations[trayIndex] ?? 0,
      },
    });
    if (!outcome.success) {
      this.presentCurrentState();
      return;
    }

    this.syncAfterMove(outcome.state, outcome.scoreResult?.pointsEarned ?? null, outcome.events);
    this.presentCurrentState();
    await this.persistScoreIfImproved(outcome.state);
    if (outcome.state.status !== GameStatus.PLAYING) {
      this.recordMatchHistoryOnce(outcome.state);
    }
  }

  public togglePause(): void {
    if (!this.engine) return;
    if (this.engine.getState().status !== GameStatus.PLAYING) return;
    this.isPaused = !this.isPaused;
    this.preview = null;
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
    this.preview = null;
    this.onExitHome();
  }

  private canInteract(): boolean {
    return Boolean(
      this.engine && !this.isPaused && this.engine.getState().status === GameStatus.PLAYING,
    );
  }

  private syncAfterMove(
    state: LinesState<HexCoord, HexDirection>,
    pointsEarned: number | null,
    events: readonly { readonly type: string; readonly payload?: Readonly<Record<string, unknown>> }[],
  ): void {
    this.lastPointsEarned = pointsEarned;
    this.applyLineClearEvents(events, state.streak);
    if (events.some((e) => e.type === LINES_EVENT_TYPES.TRAY_REFILLED)) {
      this.trayRotations = [0, 0, 0];
    }
    this.selectedTrayIndex = this.findFirstAvailableTrayIndex(state);
    if (state.score > this.bestScore) {
      this.bestScore = state.score;
      this.isNewBest = true;
      this.onBestScoreUpdated?.(this.activeGameId, this.bestScore);
    }
  }

  private applyLineClearEvents(
    events: readonly { readonly type: string; readonly payload?: Readonly<Record<string, unknown>> }[],
    streak: number,
  ): void {
    const clearedEvent = events.find((e) => e.type === LINES_EVENT_TYPES.LINES_CLEARED);
    const rawLines = clearedEvent?.payload?.linesCleared;
    this.lastLinesCleared = typeof rawLines === 'number' ? rawLines : 0;
    const rawKeys = clearedEvent?.payload?.clearedKeys;
    this.lastClearedKeys = Array.isArray(rawKeys)
      ? new Set(rawKeys.filter((k): k is string => typeof k === 'string'))
      : new Set();
    this.totalLinesCleared += this.lastLinesCleared;
    this.maxStreak = Math.max(this.maxStreak, streak);
  }

  private async bootFreshEngine(): Promise<void> {
    const random = new SeededRandom(this.seedProvider());
    const pieceSource = this.factory.createPieceSource(random);
    this.engine = new GameEngine({
      rules: this.factory.createRules(random, pieceSource),
      scoring: this.factory.createScoringPolicy(),
      random,
      undoLimit: this.factory.createUndoLimit(),
    });
    const baseStart = new StartGameUseCase(this.engine);
    const startUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(baseStart, 'lines.start_game')
      : baseStart;
    const baseApplyMove = new ApplyMoveUseCase(this.engine);
    const withAudio = this.audioListener
      ? new AudioFeedbackUseCaseDecorator({
          inner: baseApplyMove,
          audioListener: this.audioListener,
        })
      : baseApplyMove;
    this.applyMoveUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(withAudio, 'lines.apply_move')
      : withAudio;

    const initialState = this.factory.createInitialState(pieceSource);
    await startUseCase.execute({ initialState });

    this.isPaused = false;
    this.isNewBest = false;
    this.trayRotations = [0, 0, 0];
    this.preview = null;
    this.lastPointsEarned = null;
    this.lastLinesCleared = 0;
    this.lastClearedKeys = new Set();
    this.totalLinesCleared = 0;
    this.maxStreak = 0;
    this.matchRecorded = false;
    this.selectedTrayIndex = this.findFirstAvailableTrayIndex(initialState);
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
    state: LinesState<HexCoord, HexDirection>,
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

  private computeTargetCoords(
    piece: LinesPiece<HexCoord>,
    trayIndex: number,
    anchor: HexCoord,
  ): readonly HexCoord[] {
    const rotated = this.rotatedOffsets(piece.relativeCoords, this.trayRotations[trayIndex] ?? 0);
    return this.geometry.translatePiece(anchor, rotated);
  }

  private rotatedOffsets(
    offsets: readonly HexCoord[],
    steps: number,
  ): readonly HexCoord[] {
    let current = offsets;
    for (let i = 0; i < steps % 6; i += 1) {
      current = this.geometry.rotatePiece(current);
    }
    return current;
  }

  private findFirstAvailableTrayIndex(
    state: LinesState<HexCoord, HexDirection>,
  ): number | null {
    const index = state.tray.findIndex((piece) => piece !== null);
    return index >= 0 ? index : null;
  }

  private nextSeed(): number {
    this.sessionCounter += 1;
    return this.sessionCounter * 7919 + 1337;
  }

  private resolvePreviewState(key: string): CellPreviewState {
    if (!this.preview || !this.preview.keys.has(key)) return 'NONE';
    return this.preview.isValid ? 'VALID' : 'INVALID';
  }

  private recordMatchHistoryOnce(state: LinesState<HexCoord, HexDirection>): void {
    if (this.matchRecorded || state.moveCount === 0 || !this.activeGameId) return;
    this.matchRecorded = true;
    this.onMatchCompleted?.({
      gameId: this.activeGameId,
      score: state.score,
      moves: state.moveCount,
      linesCleared: this.totalLinesCleared,
      maxStreak: this.maxStreak,
      finishedAtIso: new Date(this.clock ? this.clock.nowMillis() : Date.now()).toISOString(),
    });
  }

  private presentCurrentState(): void {
    if (!this.engine) return;
    const state = this.engine.getState();
    const cells: GamePlayCellDTO[] = state.board.shape.allCoords().map((coord) => ({
      key: coord.key,
      q: coord.q,
      r: coord.r,
      color: state.board.getCell(coord) ?? null,
      previewState: this.resolvePreviewState(coord.key),
      justCleared: this.lastClearedKeys.has(coord.key),
    }));
    const tray: (TrayPieceViewDTO | null)[] = state.tray.map((piece, idx) => {
      if (!piece) return null;
      const rotated = this.rotatedOffsets(piece.relativeCoords, this.trayRotations[idx] ?? 0);
      return {
        trayIndex: idx,
        id: piece.id,
        color: piece.color,
        cells: rotated.map((c) => ({ q: c.q, r: c.r })),
        isSelected: idx === this.selectedTrayIndex,
      };
    });

    const view: GamePlayViewDTO = {
      gameId: this.activeGameId,
      titleKey: this.titleKey,
      accentColor: this.accentColor,
      score: state.score,
      bestScore: this.bestScore,
      streak: state.streak,
      isPaused: this.isPaused,
      isGameOver: state.status !== GameStatus.PLAYING,
      isNewBest: this.isNewBest,
      cells,
      tray,
      selectedTrayIndex: this.selectedTrayIndex,
      lastPointsEarned: this.lastPointsEarned,
      lastLinesCleared: this.lastLinesCleared,
      moveCount: state.moveCount,
    };
    this.output.present(view);
  }
}
