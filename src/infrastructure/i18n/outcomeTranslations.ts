export const OUTCOME_TEXT_CATALOG: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  'common.home': { es: 'Inicio', en: 'Home' },
  'common.levels': { es: 'Niveles', en: 'Levels' },
  'common.score': { es: 'Puntuación', en: 'Score' },
  'common.pts': { es: 'PTS', en: 'PTS' },
  'common.best': { es: 'Récord', en: 'Best' },
  'common.best_value': { es: 'Récord: {value}', en: 'Best: {value}' },
  'common.best_personal_value': {
    es: 'Récord personal: {value}',
    en: 'Personal best: {value}',
  },
  'common.new_best': { es: '¡Nuevo récord!', en: 'New best!' },
  'common.new_tag': { es: 'NUEVO', en: 'NEW' },
  'common.moves': { es: 'Movimientos', en: 'Moves' },
  'common.time': { es: 'Tiempo', en: 'Time' },
  'common.goals': { es: 'Metas', en: 'Goals' },
  'common.goals_ratio': { es: '{done} de {total}', en: '{done} of {total}' },
  'common.goals_progress': {
    es: 'Metas: {done} de {total}',
    en: 'Goals: {done} of {total}',
  },
  'victory.title_level': {
    es: '¡Nivel completado!',
    en: 'Level complete!',
  },
  'victory.title_merge': {
    es: '¡Lo lograste!',
    en: 'You did it!',
  },
  'victory.target_tile': {
    es: 'Ficha alcanzada: {value}',
    en: 'Tile reached: {value}',
  },
  'victory.next_level': {
    es: 'Siguiente nivel',
    en: 'Next level',
  },
  'victory.replay_level': {
    es: 'Repetir nivel',
    en: 'Replay level',
  },
  'victory.new_game': {
    es: 'Nueva partida',
    en: 'New game',
  },
  'victory.keep_playing': {
    es: 'Seguir jugando',
    en: 'Keep playing',
  },
  'victory.all_done': {
    es: 'Has completado todos los niveles disponibles',
    en: "You've completed all available levels",
  },
  'victory.new_best_delta': {
    es: '+{value} pts nuevo récord personal',
    en: '+{value} pts new personal best',
  },
  'victory.moves_target': {
    es: 'Meta: ≤ {value}',
    en: 'Goal: ≤ {value}',
  },
  'victory.optimal_pace': {
    es: 'Ritmo óptimo',
    en: 'Optimal pace',
  },
  'victory.merges': {
    es: 'Fusiones',
    en: 'Merges',
  },
  'defeat.title_lines': {
    es: 'Partida terminada',
    en: 'Game over',
  },
  'defeat.reason_lines': {
    es: 'Ninguna pieza cabe en el tablero',
    en: 'No piece fits on the board',
  },
  'defeat.title_sort': {
    es: 'Tablero lleno',
    en: 'Board full',
  },
  'defeat.reason_sort': {
    es: 'No quedan movimientos posibles',
    en: 'No possible moves remain',
  },
  'defeat.title_merge': {
    es: 'Sin movimientos',
    en: 'No moves left',
  },
  'defeat.reason_merge': {
    es: 'Ninguna dirección cambia el tablero',
    en: 'No direction changes the board',
  },
  'defeat.retry': {
    es: 'Reintentar',
    en: 'Try again',
  },
  'defeat.play_again': {
    es: 'Volver a jugar',
    en: 'Play again',
  },
  'defeat.lines_cleared': {
    es: 'Líneas',
    en: 'Lines',
  },
  'defeat.close_to_best': {
    es: '¡A sólo {value} pts de tu récord personal!',
    en: 'Only {value} pts away from your personal best!',
  },
  'defeat.sort_remaining': {
    es: 'Faltaron {n} pilas por ordenar',
    en: '{n} stacks left to sort',
  },
  'defeat.sort_tip': {
    es: '¡Estuviste cerca! Despejar las columnas centrales al inicio te dará más margen de maniobra.',
    en: 'You were close! Clearing the center columns early gives you more room to maneuver.',
  },
  'defeat.grid_summary': {
    es: 'Resumen de cuadrícula',
    en: 'Grid summary',
  },
  'temp_match.badge': {
    es: 'Vista previa temporal',
    en: 'Temporary preview',
  },
  'temp_match.subtitle': {
    es: 'Motor del juego en construcción. Elige qué pantalla de resultado quieres probar.',
    en: 'Game engine under construction. Choose which outcome screen to preview.',
  },
  'temp_match.view_victory': {
    es: 'Ver victoria',
    en: 'View victory',
  },
  'temp_match.view_defeat': {
    es: 'Ver derrota',
    en: 'View defeat',
  },
  'temp_match.victory_unavailable': {
    es: 'Este modo no tiene pantalla de victoria.',
    en: 'This mode does not have a victory screen.',
  },
  'temp_match.defeat_unavailable': {
    es: 'Este modo no tiene pantalla de derrota.',
    en: 'This mode does not have a defeat screen.',
  },
};
