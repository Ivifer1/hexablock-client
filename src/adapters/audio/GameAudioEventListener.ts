import {
  STANDARD_SOUND_EFFECTS,
  type IGameAudioEventListener,
  type IGameEventSoundPolicy,
  type ISoundEffectPlayer,
} from '../../application/ports';
import type { MoveOutcome } from '../../domain/engine/move-outcome';
import type { GameEvent } from '../../domain/rules/game-event';
import type { BaseGameState } from '../../domain/rules/game-state';
import { GameStatus } from '../../domain/rules/game-status';

export interface GameAudioEventListenerDeps {
  readonly sfxPlayer: ISoundEffectPlayer;
  readonly eventSoundPolicy: IGameEventSoundPolicy;
}

/**
 * GameAudioEventListener (GoF Observer)
 *
 * Translates gameplay MoveOutcomes and domain GameEvents into sound effects.
 * Depends only on ISoundEffectPlayer (ISP) and IGameEventSoundPolicy (OCP/DIP).
 */
export class GameAudioEventListener implements IGameAudioEventListener {
  private readonly sfxPlayer: ISoundEffectPlayer;
  private readonly eventSoundPolicy: IGameEventSoundPolicy;

  public constructor(deps: GameAudioEventListenerDeps) {
    this.sfxPlayer = deps.sfxPlayer;
    this.eventSoundPolicy = deps.eventSoundPolicy;
  }

  public onMoveOutcome(outcome: MoveOutcome<BaseGameState<unknown>>): void {
    if (!outcome.success) {
      this.sfxPlayer.playSfx(STANDARD_SOUND_EFFECTS.MOVE_REJECTED);
      return;
    }

    this.sfxPlayer.playSfx(STANDARD_SOUND_EFFECTS.PIECE_PLACE);

    for (const event of outcome.events) {
      this.onGameEvent(event);
    }

    this.playTerminalCue(outcome.state.status);
  }

  public onGameEvent(event: GameEvent): void {
    if (!this.eventSoundPolicy.supports(event.type)) return;
    for (const soundId of this.eventSoundPolicy.resolveSounds(event)) {
      this.sfxPlayer.playSfx(soundId);
    }
  }

  private playTerminalCue(status: GameStatus): void {
    if (status === GameStatus.WON) {
      this.sfxPlayer.playSfx(STANDARD_SOUND_EFFECTS.VICTORY);
    } else if (status === GameStatus.LOST) {
      this.sfxPlayer.playSfx(STANDARD_SOUND_EFFECTS.DEFEAT);
    }
  }
}
