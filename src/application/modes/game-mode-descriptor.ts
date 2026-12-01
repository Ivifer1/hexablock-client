import type { GameId } from '../dtos/game-hud.dto';

export type GameEntryKind = string;

export interface GameModeDescriptor {
  readonly id: GameId;
  /** Optional identifier used by remote backend endpoints when different from local id. */
  readonly remoteGameId?: string;
  readonly nameKey: string;
  readonly shortNameKey?: string;
  readonly descriptionKey: string;
  readonly entryKind: GameEntryKind;
  readonly entryLabelKey?: string;
  readonly progressDescriptor: string;
  readonly totalLevels?: number;
  readonly showsStars?: boolean;
  readonly previewKey: string;
  /** Key resolved by the home icon catalog to an SVG (or image) component. */
  readonly iconKey: string;
  readonly accentColor: string;
  readonly hudComponents: readonly string[];
  readonly controls: readonly string[];
}
