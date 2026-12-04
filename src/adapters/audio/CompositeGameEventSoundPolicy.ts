import type { IGameEventSoundPolicy, SoundEffectId } from '../../application/ports';
import type { GameEvent } from '../../domain/rules/game-event';

/**
 * CompositeGameEventSoundPolicy (GoF Composite + Strategy)
 *
 * Aggregates multiple IGameEventSoundPolicy strategies so new game variants
 * can register their own event-to-sound rules without editing existing classes (OCP).
 */
export class CompositeGameEventSoundPolicy implements IGameEventSoundPolicy {
  private readonly policies: IGameEventSoundPolicy[];

  public constructor(initialPolicies: readonly IGameEventSoundPolicy[] = []) {
    this.policies = [...initialPolicies];
  }

  public register(policy: IGameEventSoundPolicy): void {
    this.policies.push(policy);
  }

  public supports(eventType: string): boolean {
    return this.policies.some((policy) => policy.supports(eventType));
  }

  public resolveSounds(event: GameEvent): readonly SoundEffectId[] {
    const resolved: SoundEffectId[] = [];
    for (const policy of this.policies) {
      if (policy.supports(event.type)) {
        resolved.push(...policy.resolveSounds(event));
      }
    }
    return resolved;
  }
}
