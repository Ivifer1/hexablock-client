export const GAME_TEXT_CATALOG: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  'common.score': { es: 'Puntos', en: 'Score' },
  'common.best': { es: 'Mejor', en: 'Best' },
  'common.record_short': { es: 'Récord', en: 'Record' },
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
  'merge.milestone_title': {
    es: '¡Meta {value} alcanzada!',
    en: '{value} milestone reached!',
  },
  'merge.milestone_subtitle': {
    es: 'Sigue jugando en modo infinito',
    en: 'Keep playing in endless mode',
  },
  'merge.single_merge': { es: 'FUSIÓN', en: 'MERGE' },
  'lines.single_clear': { es: '¡LÍNEA!', en: 'LINE!' },
  'game.combo_label': { es: 'COMBO', en: 'COMBO' },
  'game.super_combo_label': { es: 'SUPER', en: 'SUPER' },
  'game.mega_combo_label': { es: 'MEGA', en: 'MEGA' },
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
  'points.tab.global': {
    es: 'Global',
    en: 'Global',
  },
  'points.tab.mine': {
    es: 'Mi puntuación',
    en: 'My score',
  },
  'points.leaderboard.top_title': {
    es: 'Clasificación global',
    en: 'Global leaderboard',
  },
  'points.leaderboard.refresh': {
    es: 'Actualizar',
    en: 'Refresh',
  },
  'points.leaderboard.loading': {
    es: 'Cargando puntuaciones globales...',
    en: 'Loading global leaderboard...',
  },
  'points.leaderboard.empty': {
    es: 'Aún no hay puntuaciones registradas en este modo. ¡Sé el primero!',
    en: 'No scores recorded for this mode yet. Be the first!',
  },
  'points.leaderboard.auth_title': {
    es: 'Ranking global',
    en: 'Global ranking',
  },
  'points.leaderboard.auth_hint': {
    es: 'Inicia sesión para consultar las puntuaciones globales y competir con otros jugadores.',
    en: 'Sign in to view global rankings and compete with other players.',
  },
  'points.leaderboard.unavailable_title': {
    es: 'Ranking no disponible',
    en: 'Ranking unavailable',
  },
  'points.leaderboard.unavailable_hint': {
    es: 'Este modo aún no cuenta con clasificación global en el servidor.',
    en: 'This mode does not have a global leaderboard on the server yet.',
  },
  'points.leaderboard.error_title': {
    es: 'No se pudo cargar',
    en: 'Could not load',
  },
  'points.leaderboard.error': {
    es: 'Hubo un problema al conectar con el servidor. Intenta de nuevo.',
    en: 'There was a problem connecting to the server. Please try again.',
  },
  'points.leaderboard.level_prefix': {
    es: 'Nivel',
    en: 'Level',
  },
  'points.leaderboard.you_badge': {
    es: 'Tú',
    en: 'You',
  },
  'sort.level_badge': { es: 'NIVEL {n}', en: 'LEVEL {n}' },
  'sort.goal_short': { es: 'Meta', en: 'Goal' },
  'sort.level_short': { es: 'Nivel', en: 'Level' },
  'sort.goal_badge': { es: 'META {done} / {target} PILAS', en: 'GOAL {done} / {target} STACKS' },
  'sort.rule_hint': {
    es: 'PILA COMPLETA ({n}) = +1 META',
    en: 'FULL STACK ({n}) = +1 GOAL',
  },
  'sort.next_stack': { es: 'SIGUIENTE PILA', en: 'NEXT STACK' },
  'sort.subtitle_hint': {
    es: 'Apila fichas y fusiona pilas del mismo color',
    en: 'Stack tiles and merge matching top colors',
  },
  'sort.undo': { es: 'Deshacer', en: 'Undo' },
  'sort.redo': { es: 'Rehacer', en: 'Redo' },
  'sort.stack_cleared': { es: '¡PILA COMPLETA!', en: 'STACK CLEARED!' },
  'sort.cascade_single': { es: 'CASCADA', en: 'CASCADE' },
  'sort.cascade_combo': { es: '¡CASCADA ×{n}!', en: 'CASCADE ×{n}!' },
};
