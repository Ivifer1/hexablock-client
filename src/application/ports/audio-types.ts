/**
 * Semantic identifier for a short sound effect cue (open string for OCP).
 * New variants can register additional IDs without modifying inner ports.
 */
export type SoundEffectId = string;

/**
 * Semantic identifier for a background music track (open string for OCP).
 */
export type MusicTrackId = string;

/**
 * Platform-agnostic reference to an audio asset (URI string or bundled module ID).
 */
export type AudioResourceSource = string | number;

/**
 * Standard variant-agnostic sound effect cues shared across the game suite.
 */
export const STANDARD_SOUND_EFFECTS = {
  UI_CONFIRM: 'ui.confirm',
  UI_TAP: 'ui.tap',
  PIECE_SELECT: 'game.piece.select',
  PIECE_PLACE: 'game.piece.place',
  PIECE_ROTATE: 'game.piece.rotate',
  MOVE_REJECTED: 'game.move.rejected',
  CLEAR: 'game.clear',
  COMBO: 'game.combo',
  TRAY_REFILL: 'game.tray.refill',
  UNDO: 'game.undo',
  REDO: 'game.redo',
  VICTORY: 'game.victory',
  DEFEAT: 'game.defeat',
} as const;

/**
 * Standard variant-agnostic background music track identifiers.
 */
export const STANDARD_MUSIC_TRACKS = {
  MENU: 'music.menu',
  GAMEPLAY: 'music.gameplay',
} as const;
