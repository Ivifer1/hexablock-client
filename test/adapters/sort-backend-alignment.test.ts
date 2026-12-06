import {
  HttpClient,
  HttpLevelCatalogProvider,
  HttpProgressRepository,
  HttpVariantLevelSource,
  InMemoryLevelIdRegistry,
  LocalSortLevelSource,
  mapRemoteSortLevel,
  type HttpFetch,
} from '../../src/adapters/http';
import { GameModeRegistry } from '../../src/adapters/GameModeRegistry';
import { HexaSortGameController } from '../../src/adapters/presentation/HexaSortGameController';
import type { SortPlayViewDTO } from '../../src/application/dtos';
import type { GameModeDescriptor } from '../../src/application/modes';
import type { ISortGamePlayOutputPort } from '../../src/application/ports';
import { GameProgress } from '../../src/domain/progress';
import { SeededRandom } from '../../src/domain/random/seeded-random';
import {
  HexaSortVariantFactory,
  type HexaSortLevelConfig,
} from '../../src/domain/variants/hexa-sort';

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

const SORT_MODE_DESCRIPTOR: GameModeDescriptor = {
  id: 'sort',
  remoteGameId: 'hexa-sort',
  nameKey: 'game.sort.name',
  descriptionKey: 'game.sort.description',
  entryKind: 'LEVELS',
  progressDescriptor: 'levels',
  totalLevels: 10,
  showsStars: false,
  iconKey: 'sort',
  previewKey: 'sort',
  accentColor: 'emerald',
  hudComponents: [],
  controls: [],
};

const REMOTE_SORT_LEVEL_1 = {
  schemaVersion: 1,
  id: 'sort-001',
  gameId: 'hexa-sort',
  order: 1,
  name: { es: 'Primeros colores', en: 'First colours' },
  board: {
    topology: 'hex-axial',
    cells: [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, -1],
      [-1, 1],
    ],
  },
  sort: {
    goal: { clearedStacks: 4 },
    colors: ['tone-1', 'tone-2', 'tone-3'],
    stackHeight: { min: 2, max: 5 },
    seed: 42,
  },
};

class RecordingSortOutput implements ISortGamePlayOutputPort {
  public current?: SortPlayViewDTO;

  public present(view: SortPlayViewDTO): void {
    this.current = view;
  }
}

describe('Backend–Client Alignment (Sort Levels & Progress)', () => {
  it('should_map_backend_sort_level_with_semantic_colors_and_custom_board_cells', () => {
    const mapped = mapRemoteSortLevel(REMOTE_SORT_LEVEL_1);

    expect(mapped).not.toBeNull();
    expect(mapped?.levelNumber).toBe(1);
    expect(mapped?.clearedStacks).toBe(4);
    expect(mapped?.colors).toEqual(['rose', 'emerald', 'blue']);
    expect(mapped?.minHeight).toBe(2);
    expect(mapped?.maxHeight).toBe(5);
    expect(mapped?.seed).toBe(42);
    expect(mapped?.boardCells).toHaveLength(7);
    expect(mapped?.boardCells?.[0]).toEqual({ q: 0, r: 0 });
  });

  it('should_apply_local_difficulty_holes_and_threshold_when_remote_sort_level_uses_standard_board', () => {
    const fullRadius2Cells: [number, number][] = [];
    for (let q = -2; q <= 2; q += 1) {
      for (let r = -2; r <= 2; r += 1) {
        if (Math.abs(q + r) <= 2) {
          fullRadius2Cells.push([q, r]);
        }
      }
    }

    const mapped = mapRemoteSortLevel({
      ...REMOTE_SORT_LEVEL_1,
      id: 'sort-006',
      order: 6,
      board: {
        topology: 'hex-axial',
        cells: fullRadius2Cells,
      },
    });

    expect(mapped).not.toBeNull();
    expect(mapped?.clearThreshold).toBe(12);
    expect(mapped?.shapeModifiers).toHaveLength(1);

    const factory = new HexaSortVariantFactory({ level: mapped! });
    const shape = factory.createBoardShape();
    // Level 6 carves 3 holes out of the 19-cell radius-2 grid -> 16 cells.
    expect(shape.allCoords()).toHaveLength(16);
  });

  it('should_build_custom_shape_board_when_sort_level_provides_board_cells', () => {
    const level: HexaSortLevelConfig = {
      levelNumber: 1,
      clearedStacks: 3,
      colors: ['rose', 'emerald', 'blue'],
      minHeight: 2,
      maxHeight: 4,
      maxSegmentsPerStack: 2,
      seed: 99,
      boardCells: [
        { q: 0, r: 0 },
        { q: 1, r: 0 },
        { q: -1, r: 0 },
        { q: 0, r: 1 },
        { q: 0, r: -1 },
        { q: 1, r: -1 },
        { q: -1, r: 1 },
      ],
    };

    const factory = new HexaSortVariantFactory({ level });
    const shape = factory.createBoardShape();
    const pieceSource = factory.createPieceSource(new SeededRandom(level.seed));
    const initialState = factory.createInitialState(pieceSource);

    expect(shape.allCoords()).toHaveLength(7);
    expect(initialState.board.shape.allCoords()).toHaveLength(7);
  });

  it('should_fall_back_to_local_sort_levels_when_backend_is_unreachable_or_empty', async () => {
    const failingFetch: jest.MockedFunction<HttpFetch> = jest
      .fn()
      .mockRejectedValue(new Error('Connection refused'));
    const fallback = new LocalSortLevelSource();
    const source = new HttpVariantLevelSource<HexaSortLevelConfig>({
      httpClient: new HttpClient({ baseUrl: 'http://localhost:3000', fetchFn: failingFetch }),
      variantId: 'sort',
      remoteGameId: 'hexa-sort',
      mapRemoteLevel: mapRemoteSortLevel,
      fallback,
    });

    const level = await source.loadLevel(1);
    const total = await source.getTotalLevels();

    expect(level.levelNumber).toBe(1);
    expect(level.clearedStacks).toBe(4);
    expect(total).toBe(10);
  });

  it('should_send_null_bestScore_and_remote_level_ids_when_syncing_level_based_progress', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest.fn().mockResolvedValue(
      mockJsonResponse(200, {
        gameId: 'hexa-sort',
        bestScore: null,
        levels: {
          'sort-001': { completed: true, stars: 0, bestScore: 450 },
        },
        updatedAt: '2026-12-03T12:00:00.000Z',
      }),
    );

    const levelIdRegistry = new InMemoryLevelIdRegistry();
    levelIdRegistry.register('sort', 1, 'sort-001');

    const repo = new HttpProgressRepository({
      httpClient: new HttpClient({ baseUrl: 'http://localhost:3000', fetchFn }),
      remoteGameIdMap: { sort: 'hexa-sort' },
      levelBasedVariants: new Set(['sort']),
      maxStarsByVariant: { sort: 0 },
      levelIdRegistry,
    });

    const progress = GameProgress.initial('sort').withHighScore(450).withCompletedLevel(1, 0);
    await repo.save(progress);

    expect(fetchFn).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/progress/hexa-sort',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({
          bestScore: null,
          levels: {
            'sort-001': { completed: true, stars: 0, bestScore: 450 },
          },
        }),
      }),
    );
  });

  it('should_decode_remote_level_ids_into_domain_level_numbers_when_loading_progress', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          items: [REMOTE_SORT_LEVEL_1],
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          gameId: 'hexa-sort',
          bestScore: null,
          levels: {
            'sort-001': { completed: true, stars: 0, bestScore: 520 },
          },
          updatedAt: '2026-12-03T12:00:00.000Z',
        }),
      );

    const httpClient = new HttpClient({ baseUrl: 'http://localhost:3000', fetchFn });
    const levelIdRegistry = new InMemoryLevelIdRegistry();

    const catalogProvider = new HttpLevelCatalogProvider({
      httpClient,
      levelIdRegistry,
    });
    await catalogProvider.loadLevels(SORT_MODE_DESCRIPTOR);

    const repo = new HttpProgressRepository({
      httpClient,
      remoteGameIdMap: { sort: 'hexa-sort' },
      levelBasedVariants: new Set(['sort']),
      maxStarsByVariant: { sort: 0 },
      levelIdRegistry,
    });

    const loaded = await repo.findByVariant('sort');
    expect(loaded).toBeDefined();
    expect(loaded?.hasCompleted(1)).toBe(true);
    expect(loaded?.starsFor(1)).toBe(0);
    expect(loaded?.bestScore).toBe(520);
  });

  it('should_start_sort_session_using_level_loaded_from_injected_level_source', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest.fn().mockResolvedValue(
      mockJsonResponse(200, {
        items: [REMOTE_SORT_LEVEL_1],
      }),
    );

    const levelIdRegistry = new InMemoryLevelIdRegistry();
    const levelSource = new HttpVariantLevelSource<HexaSortLevelConfig>({
      httpClient: new HttpClient({ baseUrl: 'http://localhost:3000', fetchFn }),
      variantId: 'sort',
      remoteGameId: 'hexa-sort',
      mapRemoteLevel: mapRemoteSortLevel,
      fallback: new LocalSortLevelSource(),
      levelIdRegistry,
    });

    const output = new RecordingSortOutput();
    const controller = new HexaSortGameController({
      output,
      catalog: new GameModeRegistry([SORT_MODE_DESCRIPTOR]),
      levelSource,
      onExitHome: jest.fn(),
    });

    controller.startLevel(1);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(output.current).toBeDefined();
    expect(output.current?.levelNumber).toBe(1);
    expect(output.current?.goalTarget).toBe(4);
    expect(output.current?.totalLevels).toBe(1);
    expect(output.current?.cells).toHaveLength(7);
    expect(levelIdRegistry.resolveRemoteId('sort', 1)).toBe('sort-001');
  });

  it('should_unlock_next_level_and_mark_completed_levels_in_catalog_from_saved_progress', async () => {
    const fetchFn: jest.MockedFunction<HttpFetch> = jest
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          items: [
            { id: 'sort-001', gameId: 'hexa-sort', order: 1 },
            { id: 'sort-002', gameId: 'hexa-sort', order: 2 },
            { id: 'sort-003', gameId: 'hexa-sort', order: 3 },
            { id: 'sort-004', gameId: 'hexa-sort', order: 4 },
          ],
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          gameId: 'hexa-sort',
          bestScore: null,
          levels: {
            'sort-001': { completed: true, stars: 0, bestScore: 500 },
            'sort-002': { completed: true, stars: 0, bestScore: 725 },
          },
          updatedAt: '2026-12-04T04:13:29.444Z',
        }),
      );

    const httpClient = new HttpClient({ baseUrl: 'http://localhost:3000', fetchFn });
    const levelIdRegistry = new InMemoryLevelIdRegistry();
    const progressRepository = new HttpProgressRepository({
      httpClient,
      remoteGameIdMap: { sort: 'hexa-sort' },
      levelBasedVariants: new Set(['sort']),
      maxStarsByVariant: { sort: 0 },
      levelIdRegistry,
    });
    const catalogProvider = new HttpLevelCatalogProvider({
      httpClient,
      levelIdRegistry,
      progressRepository,
    });

    const result = await catalogProvider.loadLevels(SORT_MODE_DESCRIPTOR);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.levels.map((l) => [l.levelNumber, l.status])).toEqual([
        [1, 'COMPLETED'],
        [2, 'COMPLETED'],
        [3, 'AVAILABLE'],
        [4, 'LOCKED'],
      ]);
    }
  });
});
