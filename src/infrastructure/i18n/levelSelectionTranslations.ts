export const LEVEL_SELECTION_TEXT_CATALOG: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  'common.retry': { es: 'Reintentar', en: 'Retry' },
  'common.levels': { es: 'Niveles', en: 'Levels' },
  'common.level_n': { es: 'Nivel {n}', en: 'Level {n}' },
  'common.levels_progress': {
    es: 'Niveles: {done} de {total}',
    en: 'Levels: {done} of {total}',
  },
  'levels.locked': { es: 'Bloqueado', en: 'Locked' },
  'levels.locked_hint': {
    es: 'Completa el nivel {n} para desbloquearlo',
    en: 'Complete level {n} to unlock it',
  },
  'levels.completed': { es: 'Completado', en: 'Completed' },
  'levels.stars': { es: '{n} de 3 estrellas', en: '{n} of 3 stars' },
  'levels.loading': { es: 'Cargando niveles…', en: 'Loading levels…' },
  'levels.error_load': {
    es: 'No se pudieron cargar los niveles',
    en: "Levels couldn't be loaded",
  },
  'levels.offline': {
    es: 'Mostrando los niveles incluidos en la app',
    en: 'Showing the levels included in the app',
  },
  'levels.empty': {
    es: 'No hay niveles disponibles',
    en: 'No levels available',
  },
};
