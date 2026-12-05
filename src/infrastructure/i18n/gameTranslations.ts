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
  'defeat.reason_merge': {
    es: 'No quedan fusiones ni movimientos válidos',
    en: 'No valid slides or merges remain',
  },
  'defeat.retry': { es: 'Volver a jugar', en: 'Play again' },
  'merge.undo': { es: 'Deshacer', en: 'Undo' },
  'merge.show_controls': { es: 'Controles', en: 'Controls' },
  'merge.hide_controls': { es: 'Ocultar', en: 'Hide' },
  'merge.highest_tile': { es: 'Máx. ficha', en: 'Max tile' },
  'merge.milestone_banner': {
    es: '¡Alcanzaste {value}! Sigue jugando',
    en: 'Reached {value}! Keep playing',
  },
  'merge.dir.east': { es: 'Deslizar al este', en: 'Slide east' },
  'merge.dir.northeast': { es: 'Deslizar al noreste', en: 'Slide northeast' },
  'merge.dir.northwest': { es: 'Deslizar al noroeste', en: 'Slide northwest' },
  'merge.dir.west': { es: 'Deslizar al oeste', en: 'Slide west' },
  'merge.dir.southwest': { es: 'Deslizar al suroeste', en: 'Slide southwest' },
  'merge.dir.southeast': { es: 'Deslizar al sureste', en: 'Slide southeast' },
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
