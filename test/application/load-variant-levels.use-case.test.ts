import { LocalFitLevelSource, LocalSortLevelSource } from '../../src/adapters/http';
import type { IVariantLevelSource } from '../../src/application/ports';
import { LoadVariantLevelsUseCase } from '../../src/application/use-cases';

describe('LoadVariantLevelsUseCase', () => {
  it('should_load_level_and_total_from_primary_source_when_online', async () => {
    // Arrange
    const primary = new LocalFitLevelSource();
    const useCase = new LoadVariantLevelsUseCase({ primary });

    // Act
    const result = await useCase.execute({ gameId: 'fit', levelNumber: 3 });

    // Assert
    expect(result.source).toBe('primary');
    expect(result.gameId).toBe('fit');
    expect(result.totalLevels).toBe(15);
    expect(result.level?.levelNumber).toBe(3);
  });

  it('should_fallback_to_local_json_source_when_primary_source_fails', async () => {
    // Arrange
    const failingPrimary: IVariantLevelSource<{ readonly levelNumber: number }> = {
      loadLevel: async () => {
        throw new Error('HTTP 503');
      },
      getTotalLevels: async () => {
        throw new Error('HTTP 503');
      },
    };
    const fallback = new LocalSortLevelSource();
    const useCase = new LoadVariantLevelsUseCase({
      primary: failingPrimary,
      fallback,
    });

    // Act
    const result = await useCase.execute({ gameId: 'sort', levelNumber: 2 });

    // Assert
    expect(result.source).toBe('fallback');
    expect(result.totalLevels).toBe(10);
    expect(result.level?.levelNumber).toBe(2);
  });
});
