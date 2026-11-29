import type { LevelSelectionItemDTO } from '../application/value-objects';

function buildSampleLevels(
  total: number,
  completedStars: readonly number[],
): readonly LevelSelectionItemDTO[] {
  const levels: LevelSelectionItemDTO[] = [];
  const nextAvailable = completedStars.length + 1;

  for (let levelNumber = 1; levelNumber <= total; levelNumber += 1) {
    if (levelNumber <= completedStars.length) {
      levels.push({
        levelNumber,
        status: 'COMPLETED',
        stars: completedStars[levelNumber - 1],
        bestScore: null,
      });
    } else if (levelNumber === nextAvailable) {
      levels.push({
        levelNumber,
        status: 'AVAILABLE',
        stars: 0,
        bestScore: null,
      });
    } else {
      levels.push({
        levelNumber,
        status: 'LOCKED',
        stars: 0,
        bestScore: null,
      });
    }
  }

  return levels;
}

/**
 * Sample fixtures matching docs/specs/screens/05-seleccion-niveles.md
 * until the game engine and progress persistence are connected.
 */
export const DEFAULT_LEVEL_SELECTION_FIXTURES: Readonly<
  Record<string, readonly LevelSelectionItemDTO[]>
> = {
  fit: buildSampleLevels(15, [3, 2, 3, 1]),
  sort: buildSampleLevels(10, [0, 0]),
};
