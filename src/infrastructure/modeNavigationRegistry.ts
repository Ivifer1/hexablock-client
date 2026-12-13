import type { GameId, LevelNumber } from '../application/dtos';

export const PLAY_SCREEN_KEYS = {
  GAME: 'GAME',
  MERGE_GAME: 'MERGE_GAME',
  SORT_GAME: 'SORT_GAME',
  FIT_GAME: 'FIT_GAME',
  ROGUELIKE: 'ROGUELIKE',
} as const;

export type PlayScreenKey = string;

export interface ModeNavigationHandler {
  readonly screen: PlayScreenKey;
  readonly openGame?: (gameId: GameId) => void;
  readonly openLevel?: (levelNumber: LevelNumber) => void;
  readonly restart: (gameId: GameId) => void;
  readonly nextLevel?: () => void;
  readonly exitToHome?: () => void;
}

/**
 * ModeNavigationRegistry (OCP Registry in infrastructure)
 *
 * Maps registered GameIds (and optional remote aliases) to their screen
 * lifecycle handlers so App navigators dispatch without `if (gameId === ...)`
 * branches.
 */
export class ModeNavigationRegistry {
  private readonly handlers = new Map<GameId, ModeNavigationHandler>();

  public register(
    gameId: GameId,
    handler: ModeNavigationHandler,
    aliases: readonly GameId[] = [],
  ): this {
    this.handlers.set(gameId, handler);
    for (const alias of aliases) {
      this.handlers.set(alias, handler);
    }
    return this;
  }

  public resolve(gameId: GameId): ModeNavigationHandler | null {
    return this.handlers.get(gameId) ?? null;
  }
}
