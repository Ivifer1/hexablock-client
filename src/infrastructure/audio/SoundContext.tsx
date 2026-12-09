import { createContext, useContext, type ReactNode } from 'react';
import type { ISoundEffectPlayer, SoundEffectId } from '../../application/ports';

const SILENT_SOUND_PLAYER: ISoundEffectPlayer = {
  playSfx(_soundId: SoundEffectId): void {
    // Safe silent fallback when no SoundProvider is mounted (e.g. isolated unit tests).
  },
  isSfxEnabled(): boolean {
    return false;
  },
};

const SoundContext = createContext<ISoundEffectPlayer>(SILENT_SOUND_PLAYER);

export interface SoundProviderProps {
  readonly player: ISoundEffectPlayer;
  readonly children: ReactNode;
}

/**
 * SoundProvider (Infrastructure)
 *
 * Injects the single-scope ISoundEffectPlayer from CompositionRoot into UI
 * components without coupling components to any concrete audio library (DIP).
 */
export function SoundProvider({ player, children }: SoundProviderProps) {
  return <SoundContext.Provider value={player}>{children}</SoundContext.Provider>;
}

export function useSoundEffects(): ISoundEffectPlayer {
  return useContext(SoundContext);
}
