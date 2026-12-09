import type { GameId } from '../dtos';
import type { IUseCase } from '../ports/IUseCase';
import type { IVariantLevelSource } from '../ports/IVariantLevelSource';

export interface LoadVariantLevelsRequest {
  readonly gameId: GameId;
  readonly levelNumber?: number;
}

export interface LoadVariantLevelsResponse<TLevelConfig> {
  readonly gameId: GameId;
  readonly totalLevels: number;
  readonly level?: TLevelConfig;
  readonly source: 'primary' | 'fallback';
}

export interface LoadVariantLevelsConfig<TLevelConfig> {
  readonly primary: IVariantLevelSource<TLevelConfig>;
  readonly fallback?: IVariantLevelSource<TLevelConfig>;
}

/**
 * LoadVariantLevelsUseCase<TLevelConfig> (Application Service - Generic Level Loader)
 *
 * Loads level catalog count and an optional target level definition for any
 * level-based variant by gameId, delegating to an injected primary source
 * (e.g. remote HTTP) with transparent fallback to a local JSON source.
 */
export class LoadVariantLevelsUseCase<TLevelConfig>
  implements IUseCase<LoadVariantLevelsRequest, LoadVariantLevelsResponse<TLevelConfig>>
{
  private readonly primary: IVariantLevelSource<TLevelConfig>;
  private readonly fallback?: IVariantLevelSource<TLevelConfig>;

  public constructor(config: LoadVariantLevelsConfig<TLevelConfig>) {
    this.primary = config.primary;
    this.fallback = config.fallback;
  }

  public async execute(
    request: LoadVariantLevelsRequest,
  ): Promise<LoadVariantLevelsResponse<TLevelConfig>> {
    try {
      return await this.loadFromSource(this.primary, request, 'primary');
    } catch (error) {
      if (!this.fallback) {
        throw error;
      }
      return this.loadFromSource(this.fallback, request, 'fallback');
    }
  }

  private async loadFromSource(
    source: IVariantLevelSource<TLevelConfig>,
    request: LoadVariantLevelsRequest,
    origin: 'primary' | 'fallback',
  ): Promise<LoadVariantLevelsResponse<TLevelConfig>> {
    const totalLevels = await source.getTotalLevels();
    const level =
      request.levelNumber !== undefined
        ? await source.loadLevel(request.levelNumber)
        : undefined;
    return Object.freeze({
      gameId: request.gameId,
      totalLevels,
      level,
      source: origin,
    });
  }
}
