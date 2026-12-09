import { GameModeRegistry } from '../../../src/adapters/GameModeRegistry';
import {
  InMemoryHomeSessionReader,
  LeaderboardController,
  LeaderboardPresenter,
} from '../../../src/adapters/presentation';
import { LeaderboardOutputStore } from '../../../src/adapters/state';
import type { GameModeDescriptor } from '../../../src/application/modes';
import type {
  ILeaderboardGateway,
  ILevelCatalogProvider,
} from '../../../src/application/ports';

function buildDescriptors(): readonly GameModeDescriptor[] {
  return [
    {
      id: 'alpha',
      remoteGameId: 'hexa-alpha',
      nameKey: 'game.alpha.name',
      shortNameKey: 'game.alpha.short_name',
      descriptionKey: 'game.alpha.desc',
      entryKind: 'DIRECT',
      progressDescriptor: 'best',
      previewKey: 'alpha',
      iconKey: 'alpha',
      accentColor: 'cyan',
      hudComponents: ['score'],
      controls: ['pause'],
    },
    {
      id: 'beta',
      remoteGameId: 'hexa-beta',
      nameKey: 'game.beta.name',
      shortNameKey: 'game.beta.short_name',
      descriptionKey: 'game.beta.desc',
      entryKind: 'LEVELS',
      progressDescriptor: 'levels',
      totalLevels: 3,
      previewKey: 'beta',
      iconKey: 'beta',
      accentColor: 'emerald',
      hudComponents: ['score'],
      controls: ['pause'],
    },
  ];
}

describe('LeaderboardController', () => {
  it('should_emit_unauthenticated_without_calling_gateway_when_user_is_guest', async () => {
    const catalog = new GameModeRegistry(buildDescriptors());
    const output = new LeaderboardOutputStore();
    const presenter = new LeaderboardPresenter(output, catalog);
    const sessionReader = new InMemoryHomeSessionReader();
    const gateway: jest.Mocked<ILeaderboardGateway> = {
      fetchTop: jest.fn(),
      submitScore: jest.fn(),
    };
    const controller = new LeaderboardController({
      catalog,
      gateway,
      sessionReader,
      presenter,
    });

    await controller.load();

    expect(gateway.fetchTop).not.toHaveBeenCalled();
    expect(output.current?.status).toBe('UNAUTHENTICATED');
    expect(output.current?.selectedGameId).toBe('alpha');
    expect(output.current?.modes).toHaveLength(2);
  });

  it('should_load_global_entries_for_first_mode_when_authenticated', async () => {
    const catalog = new GameModeRegistry(buildDescriptors());
    const output = new LeaderboardOutputStore();
    const presenter = new LeaderboardPresenter(output, catalog);
    const sessionReader = new InMemoryHomeSessionReader();
    sessionReader.setSnapshot({ isAuthenticated: true, displayName: 'leo' });
    const gateway: jest.Mocked<ILeaderboardGateway> = {
      fetchTop: jest.fn().mockResolvedValue({
        status: 'OK',
        entries: [
          {
            rank: 1,
            username: 'leo',
            score: 2500,
            achievedAtIso: '2026-12-05T10:00:00.000Z',
          },
        ],
      }),
      submitScore: jest.fn(),
    };
    const controller = new LeaderboardController({
      catalog,
      gateway,
      sessionReader,
      presenter,
    });

    await controller.load();

    expect(gateway.fetchTop).toHaveBeenCalledWith({
      gameId: 'alpha',
      levelNumber: undefined,
      limit: 20,
    });
    expect(output.current?.status).toBe('READY');
    expect(output.current?.currentUsername).toBe('leo');
    expect(output.current?.entries).toHaveLength(1);
  });

  it('should_load_levels_and_query_selected_level_when_switching_to_level_based_mode', async () => {
    const catalog = new GameModeRegistry(buildDescriptors());
    const output = new LeaderboardOutputStore();
    const presenter = new LeaderboardPresenter(output, catalog);
    const sessionReader = new InMemoryHomeSessionReader();
    sessionReader.setSnapshot({ isAuthenticated: true, displayName: 'ana' });
    const gateway: jest.Mocked<ILeaderboardGateway> = {
      fetchTop: jest.fn().mockResolvedValue({ status: 'OK', entries: [] }),
      submitScore: jest.fn(),
    };
    const levelCatalogProvider: ILevelCatalogProvider = {
      loadLevels: jest.fn().mockResolvedValue({
        ok: true,
        levels: [
          { levelNumber: 1, status: 'COMPLETED', stars: 3 },
          { levelNumber: 2, status: 'UNLOCKED', stars: 0 },
        ],
        isOffline: false,
      }),
    };
    const controller = new LeaderboardController({
      catalog,
      gateway,
      sessionReader,
      levelCatalogProvider,
      presenter,
    });

    await controller.selectGame('beta');
    expect(output.current?.selectedLevelNumber).toBe(1);
    expect(output.current?.levels).toEqual([{ levelNumber: 1 }, { levelNumber: 2 }]);
    expect(gateway.fetchTop).toHaveBeenLastCalledWith({
      gameId: 'beta',
      levelNumber: 1,
      limit: 20,
    });

    await controller.selectLevel(2);
    expect(output.current?.selectedLevelNumber).toBe(2);
    expect(gateway.fetchTop).toHaveBeenLastCalledWith({
      gameId: 'beta',
      levelNumber: 2,
      limit: 20,
    });
  });
});
