import type { GameId } from '../value-objects/game-hud.dto';

export type GameEntryKind = string;

export interface GameModeDescriptor {
  readonly id: GameId;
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
