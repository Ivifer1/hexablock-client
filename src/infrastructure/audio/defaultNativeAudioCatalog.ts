import {
  STANDARD_MUSIC_TRACKS,
  STANDARD_SOUND_EFFECTS,
  type AudioResourceSource,
  type MusicTrackId,
  type SoundEffectId,
} from '../../application/ports';
import { EXTENDED_MUSIC_TRACKS, UI_SOUND_EFFECTS } from './defaultSynthAudioCatalog';
import musicGameplayTrack from '../../../assets/audio/music-gameplay.m4a';
import musicMenuTrack from '../../../assets/audio/music-menu.m4a';
import musicRelicTrack from '../../../assets/audio/music-relic.m4a';
import comboSfx from '../../../assets/audio/combo.wav';
import comboMegaSfx from '../../../assets/audio/combo-mega.wav';
import comboSuperSfx from '../../../assets/audio/combo-super.wav';
import defeatSfx from '../../../assets/audio/defeat.wav';
import gameStartSfx from '../../../assets/audio/game-start.wav';
import lineClearSfx from '../../../assets/audio/line-clear.wav';
import moveRejectedSfx from '../../../assets/audio/move-rejected.wav';
import piecePlaceSfx from '../../../assets/audio/piece-place.wav';
import pieceRotateSfx from '../../../assets/audio/piece-rotate.wav';
import pieceSelectSfx from '../../../assets/audio/piece-select.wav';
import redoSfx from '../../../assets/audio/redo.wav';
import trayRefillSfx from '../../../assets/audio/tray-refill.wav';
import uiConfirmSfx from '../../../assets/audio/ui-confirm.wav';
import uiTapSfx from '../../../assets/audio/ui-tap.wav';
import uiToggleSfx from '../../../assets/audio/ui-toggle.wav';
import undoSfx from '../../../assets/audio/undo.wav';
import victorySfx from '../../../assets/audio/victory.wav';

/**
 * Bundled WAV microsound catalog for native iOS/Android playback via ExpoAudioOutputDriver.
 */
export const DEFAULT_NATIVE_SFX_CATALOG: Readonly<Record<SoundEffectId, AudioResourceSource>> = {
  [STANDARD_SOUND_EFFECTS.UI_TAP]: uiTapSfx,
  [STANDARD_SOUND_EFFECTS.UI_CONFIRM]: uiConfirmSfx,
  [UI_SOUND_EFFECTS.UI_TOGGLE]: uiToggleSfx,
  [UI_SOUND_EFFECTS.GAME_START]: gameStartSfx,
  [STANDARD_SOUND_EFFECTS.PIECE_SELECT]: pieceSelectSfx,
  [STANDARD_SOUND_EFFECTS.PIECE_PLACE]: piecePlaceSfx,
  [STANDARD_SOUND_EFFECTS.PIECE_ROTATE]: pieceRotateSfx,
  [STANDARD_SOUND_EFFECTS.MOVE_REJECTED]: moveRejectedSfx,
  [STANDARD_SOUND_EFFECTS.CLEAR]: lineClearSfx,
  [STANDARD_SOUND_EFFECTS.COMBO]: comboSfx,
  [UI_SOUND_EFFECTS.COMBO_SUPER]: comboSuperSfx,
  [UI_SOUND_EFFECTS.COMBO_MEGA]: comboMegaSfx,
  [STANDARD_SOUND_EFFECTS.TRAY_REFILL]: trayRefillSfx,
  [STANDARD_SOUND_EFFECTS.UNDO]: undoSfx,
  [STANDARD_SOUND_EFFECTS.REDO]: redoSfx,
  [STANDARD_SOUND_EFFECTS.VICTORY]: victorySfx,
  [STANDARD_SOUND_EFFECTS.DEFEAT]: defeatSfx,
};

/**
 * Bundled looping background music catalog for native iOS/Android playback via ExpoAudioOutputDriver.
 */
export const DEFAULT_NATIVE_MUSIC_CATALOG: Readonly<Record<MusicTrackId, AudioResourceSource>> = {
  [STANDARD_MUSIC_TRACKS.MENU]: musicMenuTrack,
  [STANDARD_MUSIC_TRACKS.GAMEPLAY]: musicGameplayTrack,
  [EXTENDED_MUSIC_TRACKS.RELIC]: musicRelicTrack,
};
