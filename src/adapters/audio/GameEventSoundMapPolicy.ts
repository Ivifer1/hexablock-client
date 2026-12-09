import type { IGameEventSoundPolicy, SoundEffectId } from '../../application/ports';
import type { GameEvent } from '../../domain/rules/game-event';

export type GameEventSoundMapping = Readonly<
  Record<string, SoundEffectId | readonly SoundEffectId[]>
>;

/**
 * GameEventSoundMapPolicy (GoF Strategy)
 *
 * Declarative policy that maps semantic GameEvent.type keys to one or more
 * SoundEffectIds without conditionals on concrete game variants (OCP).
 */
export class GameEventSoundMapPolicy implements IGameEventSoundPolicy {
  private readonly mappings: GameEventSoundMapping;

  public constructor(mappings: GameEventSoundMapping) {
    this.mappings = mappings;
  }

  public supports(eventType: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.mappings, eventType);
  }

  public resolveSounds(event: GameEvent): readonly SoundEffectId[] {
    if (!this.supports(event.type)) return [];
    const entry = this.mappings[event.type];
    return typeof entry === 'string' ? [entry] : [...entry];
  }
}
