import {
  CompositeGameEventSoundPolicy,
  FitEventSoundPolicy,
  GameAudioEventListener,
} from '../../src/adapters/audio';
import { GameModeRegistry } from '../../src/adapters/GameModeRegistry';
import {
  HttpClient,
  HttpProgressRepository,
  HttpVariantLevelSource,
  InMemoryLevelIdRegistry,
  LocalFitLevelSource,
  mapRemoteFitLevel,
  type HttpFetch,
} from '../../src/adapters/http';
import { HexaFitGameController } from '../../src/adapters/presentation';
import { FitPlayOutputStore } from '../../src/adapters/state';
import { STANDARD_SOUND_EFFECTS, type ISoundEffectPlayer } from '../../src/application/ports';
import { HEXA_FIT_LEVELS } from '../../src/domain/variants/hexa-fit';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from '../../src/infrastructure/homeModeRegistrations';

function createRecordingSfxPlayer() {
  const played: string[] = [];
  const player: ISoundEffectPlayer = {
    playSfx: (soundId) => {
      played.push(soundId);
    },
    isSfxEnabled: () => true,
  };
  return { player, played };
}

describe('Hexa Fit controller, audio AOP, and backend alignment (FR-009, FR-011, FR-012, FR-027, FR-029)', () => {
  it('should_emit_tiered_positive_feedback_sounds_through_audio_decorator_when_pieces_fit', async () => {
    // Given (Arrange)
    const { player, played } = createRecordingSfxPlayer();
    const audioListener = new GameAudioEventListener({
      sfxPlayer: player,
      eventSoundPolicy: new CompositeGameEventSoundPolicy([
        new FitEventSoundPolicy({
          nearCompleteSoundId: 'game.combo.super',
        }),
      ]),
    });
    const output = new FitPlayOutputStore();
    const catalog = new GameModeRegistry(DEFAULT_HOME_MODE_REGISTRATIONS.map((r) => r.descriptor));
    let completedStars = 0;
    let nowMs = 10_000;

    const controller = new HexaFitGameController({
      output,
      catalog,
      audioListener,
      sfxPlayer: player,
      clock: { nowMillis: () => nowMs },
      onExitHome: () => undefined,
      onLevelCompleted: (summary) => {
        completedStars = summary.stars;
      },
    });

    // When (Act) — start Level 1 and play its exact solution with rotations
    controller.startLevel(1);
    const level1 = HEXA_FIT_LEVELS[0];
    for (const step of level1.solution ?? []) {
      if (step.rotationSteps > 0) {
        await controller.rotatePiece(step.pieceId, step.rotationSteps);
      }
      nowMs += 2_000;
      expect(await controller.placePiece(step.pieceId, step.anchor.q, step.anchor.r)).toBe(true);
    }

    // Then (Assert)
    expect(output.current?.isWon).toBe(true);
    expect(completedStars).toBe(3);
    expect(played).toContain(STANDARD_SOUND_EFFECTS.PIECE_ROTATE);
    expect(played).toContain(STANDARD_SOUND_EFFECTS.PIECE_PLACE);
    expect(played).toContain(STANDARD_SOUND_EFFECTS.VICTORY);
  });

  it('should_support_removing_placed_piece_and_unlimited_undo_redo_through_controller', async () => {
    // Given (Arrange)
    const output = new FitPlayOutputStore();
    const catalog = new GameModeRegistry(DEFAULT_HOME_MODE_REGISTRATIONS.map((r) => r.descriptor));
    const controller = new HexaFitGameController({
      output,
      catalog,
      onExitHome: () => undefined,
    });
    controller.startLevel(1);
    const step1 = HEXA_FIT_LEVELS[0].solution![0];

    // When (Act)
    await controller.rotatePiece(step1.pieceId, step1.rotationSteps);
    expect(await controller.placePiece(step1.pieceId, step1.anchor.q, step1.anchor.r)).toBe(true);
    expect(output.current?.coveredCells).toBeGreaterThan(0);

    expect(await controller.removePlacedPiece(step1.pieceId)).toBe(true);
    expect(output.current?.coveredCells).toBe(0);

    expect(await controller.undo()).toBe(true);
    expect(output.current?.coveredCells).toBeGreaterThan(0);

    expect(await controller.redo()).toBe(true);
    expect(output.current?.coveredCells).toBe(0);
  });

  it('should_map_backend_fit_level_payload_and_fall_back_to_local_levels_when_offline', async () => {
    // Given (Arrange) — valid backend Fit level JSON per docs/specs/level-format.md
    const remotePayload = {
      schemaVersion: 1,
      id: 'fit-001',
      gameId: 'hexa-fit',
      order: 1,
      name: { es: 'El panal remoto', en: 'Remote Honeycomb' },
      board: {
        topology: 'hex-axial',
        cells: [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
      },
      fit: {
        pieces: [
          { id: 'p1', cells: [[0, 0], [1, 0]] },
          { id: 'p2', cells: [[0, 0]] },
        ],
        stars: [
          { stars: 3, maxMoves: 3, maxSeconds: 20 },
          { stars: 2, maxMoves: 5, maxSeconds: 45 },
        ],
      },
    };

    const registry = new InMemoryLevelIdRegistry();
    const okFetch: HttpFetch = async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({ items: [remotePayload] }),
      }) as Response;
    const source = new HttpVariantLevelSource({
      httpClient: new HttpClient({ baseUrl: 'https://api.example.test', fetchFn: okFetch }),
      variantId: 'fit',
      remoteGameId: 'hexa-fit',
      mapRemoteLevel: mapRemoteFitLevel,
      fallback: new LocalFitLevelSource(),
      levelIdRegistry: registry,
    });

    // When (Act)
    const loaded = await source.loadLevel(1);

    // Then (Assert)
    expect(loaded.id).toBe('fit-001');
    expect(loaded.name.es).toBe('El panal remoto');
    expect(loaded.boardCells).toHaveLength(3);
    expect(loaded.pieces).toHaveLength(2);
    expect(registry.resolveRemoteId('fit', 1)).toBe('fit-001');

    // Given (Arrange) — offline fetch failure
    const failFetch: HttpFetch = async () => {
      throw new Error('offline');
    };
    const offlineSource = new HttpVariantLevelSource({
      httpClient: new HttpClient({ baseUrl: 'https://api.example.test', fetchFn: failFetch }),
      variantId: 'fit',
      remoteGameId: 'hexa-fit',
      mapRemoteLevel: mapRemoteFitLevel,
      fallback: new LocalFitLevelSource(),
    });

    // When (Act)
    const fallbackLevel = await offlineSource.loadLevel(1);
    const fallbackTotal = await offlineSource.getTotalLevels();

    // Then (Assert)
    expect(fallbackLevel.id).toBe('fit-001');
    expect(fallbackTotal).toBe(15);
  });

  it('should_sync_fit_level_completion_and_stars_with_remote_level_id', async () => {
    // Given (Arrange)
    const sentBodies: unknown[] = [];
    const registry = new InMemoryLevelIdRegistry();
    registry.register('fit', 1, 'fit-001');

    const mockFetch: HttpFetch = async (_url, init) => {
      if (init?.method === 'PUT' && typeof init.body === 'string') {
        sentBodies.push(JSON.parse(init.body));
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({}),
      } as Response;
    };

    const progressRepo = new HttpProgressRepository({
      httpClient: new HttpClient({ baseUrl: 'https://api.example.test', fetchFn: mockFetch }),
      remoteGameIdMap: { fit: 'hexa-fit' },
      levelBasedVariants: new Set(['fit']),
      maxStarsByVariant: { fit: 3 },
      levelIdRegistry: registry,
    });

    const output = new FitPlayOutputStore();
    const catalog = new GameModeRegistry(DEFAULT_HOME_MODE_REGISTRATIONS.map((r) => r.descriptor));
    const controller = new HexaFitGameController({
      output,
      catalog,
      progressRepository: progressRepo,
      clock: { nowMillis: () => 5_000 },
      onExitHome: () => undefined,
    });

    // When (Act)
    controller.startLevel(1);
    for (const step of HEXA_FIT_LEVELS[0].solution ?? []) {
      if (step.rotationSteps > 0) {
        await controller.rotatePiece(step.pieceId, step.rotationSteps);
      }
      await controller.placePiece(step.pieceId, step.anchor.q, step.anchor.r);
    }
    await new Promise((resolve) => setTimeout(resolve, 10));

    // Then (Assert)
    expect(sentBodies.length).toBeGreaterThanOrEqual(1);
    const payload = sentBodies[0] as {
      bestScore: unknown;
      levels: Record<string, { completed: boolean; stars: number }>;
    };
    expect(payload.bestScore).toBeNull();
    expect(payload.levels['fit-001']?.completed).toBe(true);
    expect(payload.levels['fit-001']?.stars).toBe(3);
  });
});
