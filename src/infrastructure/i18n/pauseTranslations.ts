export const PAUSE_TEXT_CATALOG: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  'game.pause': { es: 'Pausa', en: 'Pause' },
  'pause.title': { es: 'Pausa', en: 'Paused' },
  'pause.resume': { es: 'Reanudar', en: 'Resume' },
  'pause.restart': { es: 'Reiniciar', en: 'Restart' },
  'pause.settings': { es: 'Ajustes', en: 'Settings' },
  'pause.sfx': { es: 'Sonidos', en: 'Sounds' },
  'pause.music': { es: 'Música', en: 'Music' },
  'pause.exit': { es: 'Salir al menú', en: 'Exit to menu' },
  'pause.exit_action': { es: 'Salir', en: 'Exit' },
  'pause.exit_levels': { es: 'Volver a niveles', en: 'Back to levels' },
  'pause.exit_levels_action': { es: 'Niveles', en: 'Levels' },
  'pause.keep_playing': { es: 'Seguir', en: 'Continue' },
  'pause.restart_confirm': {
    es: '¿Reiniciar? Perderás el avance actual.',
    en: "Restart? You'll lose your current progress.",
  },
  'pause.exit_confirm': {
    es: '¿Salir al menú? Perderás el avance actual.',
    en: "Exit to menu? You'll lose your current progress.",
  },
  'pause.exit_save_confirm': {
    es: '¿Salir al menú? Se guardará tu puntuación actual.',
    en: 'Exit to menu? Your current score will be saved.',
  },
  'pause.exit_levels_confirm': {
    es: '¿Volver a niveles? Perderás el avance actual.',
    en: "Back to levels? You'll lose your current progress.",
  },
};
