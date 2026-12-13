import {
  AudioFeedbackUseCaseDecorator,
  type IUseCaseAspectPipeline,
} from '../../application/aspects';
import type { GameId } from '../../application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type IGameAudioEventListener,
  type IGameModeCatalog,
  type IProgressRepository,
  type IRoguelikeActionsController,
  type IRoguelikeController,
  type IRoguelikePackController,
  type IRoguelikeShopController,
  type ISessionResettable,
  type ISoundEffectPlayer,
  type IUseCase,
} from '../../application/ports';
import type { IRoguelikeOutputPort } from '../../application/ports/output';
import {
  ApplyMoveUseCase,
  RecordProgressUseCase,
  StartGameUseCase,
  type ApplyMoveRequest,
  type RecordProgressRequest,
  type RecordProgressResponse,
} from '../../application/use-cases';
import { GameEngine, type MoveOutcome } from '../../domain/engine';
import { SeededRandom } from '../../domain/random/seeded-random';
import { GameStatus } from '../../domain/rules/game-status';
import { HexCoord } from '../../domain/topology/hex-coord';
import {
  HexaRelicVariantFactory,
  RELIC_POWERUP_IDS,
  type HexaRelicCell,
  type HexaRelicMove,
  type HexaRelicState,
} from '../../domain/variants/hexa-relic';
import { mapHexaRelicToViewDTO } from './HexaRelicViewMapper';

export interface HexaRelicGameControllerConfig {
  readonly output: IRoguelikeOutputPort;
  readonly catalog: IGameModeCatalog;
  readonly progressRepository?: IProgressRepository;
  readonly audioListener?: IGameAudioEventListener;
  readonly sfxPlayer?: ISoundEffectPlayer;
  readonly aspectPipeline?: IUseCaseAspectPipeline;
  readonly onExitHome: () => void;
  readonly onBestScoreUpdated?: (gameId: GameId, bestScore: number) => void;
  readonly seedProvider?: () => number;
}

export class HexaRelicGameController
  implements
    IRoguelikeController,
    IRoguelikeActionsController,
    IRoguelikeShopController,
    IRoguelikePackController,
    ISessionResettable
{
  private readonly factory = new HexaRelicVariantFactory();
  private readonly output: IRoguelikeOutputPort;
  private readonly catalog: IGameModeCatalog;
  private readonly progressRepository?: IProgressRepository;
  private readonly recordProgressUseCase?: IUseCase<
    RecordProgressRequest,
    RecordProgressResponse
  >;
  private readonly audioListener?: IGameAudioEventListener;
  private readonly sfxPlayer?: ISoundEffectPlayer;
  private readonly aspectPipeline?: IUseCaseAspectPipeline;
  private readonly onExitHome: () => void;
  private readonly onBestScoreUpdated?: (gameId: GameId, bestScore: number) => void;
  private readonly seedProvider: () => number;

  private engine?: GameEngine<HexaRelicCell, HexaRelicMove, HexaRelicState>;
  private applyMoveUseCase?: IUseCase<
    ApplyMoveRequest<HexaRelicMove>,
    MoveOutcome<HexaRelicState>
  >;
  private activeGameId: GameId = '';
  private titleKey = 'game.relic.name';
  private accentColor = 'rose';
  private bestScore = 0;
  private bestScoreEpoch = 0;
  private selectedHandIndex = 0;
  private activePowerUpId: string | null = null;
  private sessionCounter = 1;

  public constructor(config: HexaRelicGameControllerConfig) {
    this.output = config.output;
    this.catalog = config.catalog;
    this.progressRepository = config.progressRepository;
    if (config.progressRepository) {
      const baseRecordProgress = new RecordProgressUseCase(config.progressRepository);
      this.recordProgressUseCase = config.aspectPipeline
        ? config.aspectPipeline.decorate(baseRecordProgress, 'relic.record_progress')
        : baseRecordProgress;
    }
    this.audioListener = config.audioListener;
    this.sfxPlayer = config.sfxPlayer;
    this.aspectPipeline = config.aspectPipeline;
    this.onExitHome = config.onExitHome;
    this.onBestScoreUpdated = config.onBestScoreUpdated;
    this.seedProvider = config.seedProvider ?? (() => this.nextSeed());
  }

  public startRun(gameId: GameId): void {
    const descriptor = this.catalog.findById(gameId);
    this.activeGameId = gameId;
    this.titleKey = descriptor?.nameKey ?? 'game.relic.name';
    this.accentColor = descriptor?.accentColor ?? 'rose';
    this.selectedHandIndex = 0;
    this.activePowerUpId = null;

    this.bootFreshEngine();
    this.publish();
    void this.loadStoredBestScore(gameId);
  }

  public restartRun(): void {
    if (!this.activeGameId) return;
    this.startRun(this.activeGameId);
  }

  public selectHandTile(index: number): void {
    this.selectedHandIndex = index;
    this.sfxPlayer?.playSfx(STANDARD_SOUND_EFFECTS.PIECE_SELECT);
    this.publish();
  }

  public pressBoardCell(q: number, r: number): void {
    if (!this.engine) return;
    const coord = new HexCoord(q, r);
    const state = this.engine.getState();

    if (this.activePowerUpId === RELIC_POWERUP_IDS.FROST_BREAKER) {
      const powerUpId = this.activePowerUpId;
      this.activePowerUpId = null;
      this.publish();
      this.apply({ type: 'USE_POWERUP', powerUpId, coord });
      return;
    }

    const cell = state.board.getCell(coord);
    if (cell?.pendingTile) {
      if (cell.handIndex !== null) {
        this.selectedHandIndex = cell.handIndex;
      }
      this.apply({ type: 'RECALL_TILE', coord });
      return;
    }

    this.apply(
      {
        type: 'PLACE_TILE',
        handIndex: this.selectedHandIndex,
        coord,
      },
      () => {
        this.advanceHandSelection();
      },
    );
  }

  public playHand(): void {
    this.activePowerUpId = null;
    this.apply({ type: 'PLAY_HAND' }, () => {
      this.selectedHandIndex = 0;
      this.syncBestScore();
    });
  }

  public exitToHome(): void {
    if (this.engine) {
      const score = this.engine.getState().score;
      this.syncBestScore();
      if (score > 0 && score < this.bestScore) {
        void this.persistBestScore(score);
      }
    }
    this.engine = undefined;
    this.applyMoveUseCase = undefined;
    this.onExitHome();
  }

  public recallAll(): void {
    this.activePowerUpId = null;
    this.selectedHandIndex = 0;
    this.apply({ type: 'RECALL_ALL' });
    this.publish();
  }

  public discardSelected(): void {
    this.activePowerUpId = null;
    this.apply({ type: 'DISCARD_TILE', handIndex: this.selectedHandIndex });
  }

  public activatePowerUp(powerUpId: string): void {
    if (powerUpId === RELIC_POWERUP_IDS.FROST_BREAKER) {
      this.activePowerUpId = this.activePowerUpId === powerUpId ? null : powerUpId;
      this.publish();
      return;
    }
    this.activePowerUpId = null;
    this.apply({
      type: 'USE_POWERUP',
      powerUpId,
      handIndex: this.selectedHandIndex,
    });
  }

  public cancelPowerUp(): void {
    this.activePowerUpId = null;
    this.publish();
  }

  public buyRelic(offerIndex: number): void {
    this.apply({ type: 'BUY_RELIC', offerIndex });
  }

  public sellRelic(slotIndex: number): void {
    this.apply({ type: 'SELL_RELIC', slotIndex });
  }

  public swapRelic(offerIndex: number, replaceSlotIndex: number): void {
    this.apply({ type: 'SWAP_RELIC', offerIndex, replaceSlotIndex });
  }

  public openPack(packIndex: number): void {
    this.apply({ type: 'OPEN_PACK', packIndex });
  }

  public pickPackOption(optionIndex: number, replaceSlotIndex?: number): void {
    this.apply({ type: 'PICK_PACK_OPTION', optionIndex, replaceSlotIndex });
  }

  public skipPack(): void {
    this.apply({ type: 'SKIP_PACK' });
  }

  public rerollShop(): void {
    this.apply({ type: 'REROLL_SHOP' });
  }

  public nextRound(): void {
    this.selectedHandIndex = 0;
    this.activePowerUpId = null;
    this.apply({ type: 'NEXT_ROUND' });
  }

  private bootFreshEngine(): void {
    const random = new SeededRandom(this.seedProvider());
    this.engine = new GameEngine<HexaRelicCell, HexaRelicMove, HexaRelicState>({
      rules: this.factory.createRules(random),
      scoring: this.factory.createScoringPolicy(),
      random,
      undoLimit: this.factory.createUndoLimit(),
    });

    const baseStart = new StartGameUseCase(this.engine);
    const startUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(baseStart, 'relic.start_game')
      : baseStart;
    const initialState = this.factory.createInitialState(random);
    void startUseCase.execute({ initialState });

    const baseApply = new ApplyMoveUseCase(this.engine);
    const withAudio = this.audioListener
      ? new AudioFeedbackUseCaseDecorator({
          inner: baseApply,
          audioListener: this.audioListener,
        })
      : baseApply;
    this.applyMoveUseCase = this.aspectPipeline
      ? this.aspectPipeline.decorate(withAudio, 'relic.apply_move')
      : withAudio;
  }

  private apply(move: HexaRelicMove, onSuccess?: () => void): void {
    void this.executeMove(move, onSuccess);
  }

  private async executeMove(
    move: HexaRelicMove,
    onSuccess?: () => void,
  ): Promise<boolean> {
    if (!this.applyMoveUseCase) return false;
    const outcome = await this.applyMoveUseCase.execute({ move });
    if (outcome.success) {
      onSuccess?.();
      this.publish();
    }
    return outcome.success;
  }

  private advanceHandSelection(): void {
    if (!this.engine) return;
    const state = this.engine.getState();
    const placed = new Set<number>();
    for (const { content } of state.board.getOccupiedCells()) {
      if (content.handIndex !== null) {
        placed.add(content.handIndex);
      }
    }
    const nextIdx = state.hand.findIndex((_, idx) => !placed.has(idx));
    if (nextIdx !== -1) {
      this.selectedHandIndex = nextIdx;
    }
  }

  private syncBestScore(): void {
    if (!this.engine) return;
    const score = this.engine.getState().score;
    if (score > this.bestScore) {
      this.bestScore = score;
      this.onBestScoreUpdated?.(this.activeGameId, this.bestScore);
      void this.persistBestScore(score);
    }
  }

  public resetSessionProgress(): void {
    this.bestScoreEpoch += 1;
    this.bestScore = 0;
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
        this.publish();
      }
    } catch {
      // Offline or unauthenticated sessions keep local bestScore.
    }
  }

  private async persistBestScore(score: number): Promise<void> {
    if (!this.recordProgressUseCase || !this.activeGameId || score <= 0) return;
    try {
      await this.recordProgressUseCase.execute({
        variantId: this.activeGameId,
        status: this.engine?.getState().status ?? GameStatus.PLAYING,
        score,
        isCheckpoint: true,
      });
    } catch {
      // Offline or guest persistence failures never interrupt gameplay.
    }
  }

  private publish(): void {
    if (!this.engine) return;
    this.output.presentRoguelike(
      mapHexaRelicToViewDTO({
        state: this.engine.getState(),
        gameId: this.activeGameId,
        titleKey: this.titleKey,
        accentColor: this.accentColor,
        bestScore: this.bestScore,
        selectedHandIndex: this.selectedHandIndex,
        activePowerUpId: this.activePowerUpId,
      }),
    );
  }

  private nextSeed(): number {
    this.sessionCounter += 1;
    return 1009 * this.sessionCounter + 37;
  }
}
