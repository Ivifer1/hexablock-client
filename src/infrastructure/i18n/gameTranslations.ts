export const GAME_TEXT_CATALOG: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  'common.score': { es: 'Puntos', en: 'Score' },
  'common.best': { es: 'Mejor', en: 'Best' },
  'common.new_best': { es: '¡Nuevo récord!', en: 'New best!' },
  'common.home': { es: 'Inicio', en: 'Home' },
  'pause.title': { es: 'Pausa', en: 'Paused' },
  'pause.resume': { es: 'Reanudar', en: 'Resume' },
  'pause.restart': { es: 'Reiniciar', en: 'Restart' },
  'pause.exit': { es: 'Salir al menú', en: 'Exit to menu' },
  'defeat.title_lines': { es: 'Partida terminada', en: 'Game over' },
  'defeat.reason_lines': {
    es: 'Ninguna pieza cabe en el tablero',
    en: 'No piece fits on the board',
  },
  'defeat.retry': { es: 'Volver a jugar', en: 'Play again' },
  'points.title': { es: 'Puntos', en: 'Points' },
  'points.guest_label': { es: 'Invitado', en: 'Guest' },
  'points.synced_hint': {
    es: 'Tu progreso se sincroniza con el servidor',
    en: 'Your progress syncs with the server',
  },
  'points.guest_hint': {
    es: 'Inicia sesión para guardar tus récords en la nube',
    en: 'Sign in to save your records to the cloud',
  },
  'points.history_title': { es: 'Historial de partidas', en: 'Match history' },
  'points.matches_label': { es: 'partidas', en: 'matches' },
  'points.no_matches': {
    es: 'Aún no hay partidas registradas. ¡Juega una partida para verla aquí!',
    en: 'No matches recorded yet. Play a game to see it here!',
  },
};
