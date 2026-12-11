import {
  STANDARD_MUSIC_TRACKS,
  STANDARD_SOUND_EFFECTS,
  type AudioResourceSource,
  type MusicTrackId,
  type SoundEffectId,
} from '../../application/ports';

/**
 * Additional UI & lifecycle microsound identifiers extending STANDARD_SOUND_EFFECTS
 * via open string SoundEffectId (OCP).
 */
export const UI_SOUND_EFFECTS = {
  UI_TOGGLE: 'ui.toggle',
  GAME_START: 'game.start',
  COMBO_SUPER: 'game.combo.super',
  COMBO_MEGA: 'game.combo.mega',
} as const;

/**
 * Additional mode-specific background music track identifiers extending
 * STANDARD_MUSIC_TRACKS via open string MusicTrackId (OCP).
 */
export const EXTENDED_MUSIC_TRACKS = {
  RELIC: 'music.relic',
} as const;

export const DEFAULT_SYNTH_MUSIC_CATALOG: Readonly<Record<MusicTrackId, AudioResourceSource>> = {
  [STANDARD_MUSIC_TRACKS.MENU]: 'synth:music.menu',
  [STANDARD_MUSIC_TRACKS.GAMEPLAY]: 'synth:music.gameplay',
  [EXTENDED_MUSIC_TRACKS.RELIC]: 'synth:music.relic',
};

export const DEFAULT_SYNTH_SFX_CATALOG: Readonly<Record<SoundEffectId, AudioResourceSource>> = {
  [STANDARD_SOUND_EFFECTS.UI_TAP]: 'synth:ui.tap',
  [STANDARD_SOUND_EFFECTS.UI_CONFIRM]: 'synth:ui.confirm',
  [UI_SOUND_EFFECTS.UI_TOGGLE]: 'synth:ui.toggle',
  [UI_SOUND_EFFECTS.GAME_START]: 'synth:game.start',
  [STANDARD_SOUND_EFFECTS.PIECE_SELECT]: 'synth:game.piece.select',
  [STANDARD_SOUND_EFFECTS.PIECE_PLACE]: 'synth:game.piece.place',
  [STANDARD_SOUND_EFFECTS.PIECE_ROTATE]: 'synth:game.piece.rotate',
  [STANDARD_SOUND_EFFECTS.MOVE_REJECTED]: 'synth:game.move.rejected',
  [STANDARD_SOUND_EFFECTS.CLEAR]: 'synth:game.clear',
  [STANDARD_SOUND_EFFECTS.COMBO]: 'synth:game.combo',
  [UI_SOUND_EFFECTS.COMBO_SUPER]: 'synth:game.combo.super',
  [UI_SOUND_EFFECTS.COMBO_MEGA]: 'synth:game.combo.mega',
  [STANDARD_SOUND_EFFECTS.TRAY_REFILL]: 'synth:game.tray.refill',
  [STANDARD_SOUND_EFFECTS.UNDO]: 'synth:game.undo',
  [STANDARD_SOUND_EFFECTS.REDO]: 'synth:game.redo',
  [STANDARD_SOUND_EFFECTS.VICTORY]: 'synth:game.victory',
  [STANDARD_SOUND_EFFECTS.DEFEAT]: 'synth:game.defeat',
};
