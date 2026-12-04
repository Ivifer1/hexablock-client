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
  'pause.restart_confirm': {
    es: '¿Reiniciar? Perderás el avance actual.',
    en: "Restart? You'll lose your current progress.",
  },
  'pause.exit_confirm': {
    es: '¿Salir al menú? Perderás el avance actual.',
    en: "Exit to menu? You'll lose your current progress.",
  },
};
