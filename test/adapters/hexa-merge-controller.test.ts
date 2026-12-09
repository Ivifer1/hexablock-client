import { GameAudioEventListener, MergeEventSoundPolicy } from '../../src/adapters/audio';
import { GameModeRegistry } from '../../src/adapters/GameModeRegistry';
import { HexaMergeGameController } from '../../src/adapters/presentation/HexaMergeGameController';
import { MergePlayOutputStore } from '../../src/adapters/state/MergePlayOutputStore';
import {
  STANDARD_SOUND_EFFECTS,
  type ISoundEffectPlayer,
  type SoundEffectId,
} from '../../src/application/ports';
import { HexDirection } from '../../src/domain/topology/hex-direction';
import { InMemoryProgressRepository } from '../_support/application/in-memory-progress-repository';

class RecordingSfxPlayer implements ISoundEffectPlayer {
  public readonly played: SoundEffectId[] = [];
  private enabled = true;

  public playSfx(soundId: SoundEffectId): void {
    if (this.enabled) {
      this.played.push(soundId);
    }
  }

  public isSfxEnabled(): boolean {
    return this.enabled;
  }

  public setSfxEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }
}

function createTestHarness(seed = 42) {
  const output = new MergePlayOutputStore();
  const catalog = new GameModeRegistry([
    {
      id: 'merge',
      remoteGameId: 'hexa-merge',
      nameKey: 'game.merge.name',
      descriptionKey: 'game.merge.desc',
      entryKind: 'DIRECT',
      progressDescriptor: 'best',
      previewKey: 'merge',
      iconKey: 'merge',
      accentColor: 'emerald',
      hudComponents: ['score'],
      controls: ['pause'],
    },
  ]);
  const sfxPlayer = new RecordingSfxPlayer();
  const audioListener = new GameAudioEventListener({
    sfxPlayer,
    eventSoundPolicy: new MergeEventSoundPolicy(),
  });
  const progressRepository = new InMemoryProgressRepository();
  let exited = false;

  const controller = new HexaMergeGameController({
    output,
    catalog,
    progressRepository,
    audioListener,
    sfxPlayer,
    onExitHome: () => {
      exited = true;
    },
    seedProvider: () => seed,
  });

  return {
    controller,
    output,
    sfxPlayer,
    progressRepository,
    hasExited: () => exited,
  };
}

describe('HexaMergeGameController & MergeEventSoundPolicy (UC-001..UC-003, AOP Audio)', () => {
  it('should_start_session_and_present_19_cell_board_view_with_2_numeric_tiles_when_started', async () => {
    // Given (Arrange)
    const { controller, output } = createTestHarness(42);

    // When (Act)
    await controller.start('merge');

    // Then (Assert)
    const view = output.current;
    expect(view).toBeDefined();
    expect(view?.gameId).toBe('merge');
    expect(view?.titleKey).toBe('game.merge.name');
    expect(view?.board.cellCount).toBe(19);
    expect(view?.board.occupiedCount).toBe(2);
    expect(view?.score).toBe(0);
    expect(view?.canUndo).toBe(false);
    expect(view?.isGameOver).toBe(false);

    const occupied = view?.board.cells.filter((cell) => cell.occupied) ?? [];
    expect(occupied).toHaveLength(2);
    expect(occupied.every((cell) => cell.visual && (cell.visual.value === 2 || cell.visual.value === 4))).toBe(true);
  });

  it('should_emit_merge_sound_events_through_audio_decorator_when_slide_resolves', async () => {
    // Given (Arrange)
    const { controller, output, sfxPlayer } = createTestHarness(42);
    await controller.start('merge');

    // When (Act): try slides until one succeeds
    const directions = [
      HexDirection.EAST,
      HexDirection.WEST,
      HexDirection.NORTHEAST,
      HexDirection.SOUTHEAST,
    ];
    for (const dir of directions) {
      await controller.slide(dir);
      if ((output.current?.moveCount ?? 0) > 0) {
        break;
      }
    }

    // Then (Assert)
    expect(output.current?.moveCount).toBeGreaterThan(0);
    const piecePlaceCount = sfxPlayer.played.filter(
      (id) => id === STANDARD_SOUND_EFFECTS.PIECE_PLACE,
    ).length;
    expect(piecePlaceCount).toBe(1);
    expect(
      sfxPlayer.played.some(
        (id) =>
          id === STANDARD_SOUND_EFFECTS.PIECE_PLACE ||
          id === STANDARD_SOUND_EFFECTS.CLEAR ||
          id === STANDARD_SOUND_EFFECTS.COMBO,
      ),
    ).toBe(true);
  });

  it('should_emit_move_rejected_only_once_when_slide_does_not_move_any_tile', async () => {
    // Given (Arrange): slide repeatedly in one direction until tiles hit the edge
    const { controller, sfxPlayer } = createTestHarness(42);
    await controller.start('merge');
    for (let i = 0; i < 6; i += 1) {
      await controller.slide(HexDirection.EAST);
    }

    // When (Act): slide again in the same blocked direction
    sfxPlayer.played.length = 0;
    await controller.slide(HexDirection.EAST);

    // Then (Assert): MOVE_REJECTED fires exactly once (via AOP audio listener, no duplicate)
    expect(sfxPlayer.played).toEqual([STANDARD_SOUND_EFFECTS.MOVE_REJECTED]);
  });

  it('should_support_1_move_undo_through_undo_redo_use_case_and_update_can_undo_flag', async () => {
    // Given (Arrange)
    const { controller, output, sfxPlayer } = createTestHarness(42);
    await controller.start('merge');
    const initialOccupied = output.current?.board.cells
      .filter((c) => c.occupied)
      .map((c) => `${c.coordKey}:${c.visual?.value}`)
      .sort();

    // When (Act): execute one valid slide, then undo it
    for (const dir of [HexDirection.EAST, HexDirection.WEST, HexDirection.SOUTHEAST]) {
      await controller.slide(dir);
      if ((output.current?.moveCount ?? 0) === 1) {
        break;
      }
    }
    expect(output.current?.canUndo).toBe(true);

    await controller.undo();

    // Then (Assert)
    expect(output.current?.moveCount).toBe(0);
    expect(output.current?.canUndo).toBe(false);
    expect(sfxPlayer.played).toContain(STANDARD_SOUND_EFFECTS.UNDO);
    const restoredOccupied = output.current?.board.cells
      .filter((c) => c.occupied)
      .map((c) => `${c.coordKey}:${c.visual?.value}`)
      .sort();
    expect(restoredOccupied).toEqual(initialOccupied);
  });

  it('should_persist_best_score_via_record_progress_use_case_when_score_improves', async () => {
    // Given (Arrange)
    const { controller, output, progressRepository } = createTestHarness(17);
    await controller.start('merge');

    // When (Act): play several slides across directions until at least one merge scores points
    const cycle = [
      HexDirection.EAST,
      HexDirection.SOUTHEAST,
      HexDirection.WEST,
      HexDirection.NORTHWEST,
      HexDirection.NORTHEAST,
      HexDirection.SOUTHWEST,
    ];
    for (let i = 0; i < 18 && (output.current?.score ?? 0) === 0; i += 1) {
      await controller.slide(cycle[i % cycle.length]);
    }

    // Then (Assert)
    expect(output.current?.score ?? 0).toBeGreaterThan(0);
    const stored = await progressRepository.findByVariant('merge');
    expect(stored?.bestScore).toBe(output.current?.bestScore);
  });

  it('should_publish_turn_transition_telemetry_on_slide_and_reverse_it_on_undo', async () => {
    // Given (Arrange)
    const { controller, output } = createTestHarness(42);
    await controller.start('merge');
    expect(output.current?.turnTransition).toBeNull();

    // When (Act): execute one valid slide
    for (const dir of [HexDirection.EAST, HexDirection.WEST, HexDirection.SOUTHEAST]) {
      await controller.slide(dir);
      if ((output.current?.moveCount ?? 0) === 1) {
        break;
      }
    }

    // Then (Assert): transition contains slides and spawnedKey with monotonic sequenceId
    const forward = output.current?.turnTransition;
    expect(forward).toBeDefined();
    expect(forward?.sequenceId).toBe(1);
    expect((forward?.slides.length ?? 0)).toBeGreaterThan(0);
    expect(forward?.spawnedKey).not.toBeNull();

    // When (Act): undo emits reverse slides and despawns the spawned tile
    await controller.undo();

    // Then (Assert)
    const reverse = output.current?.turnTransition;
    expect(reverse).toBeDefined();
    expect(reverse?.sequenceId).toBe(2);
    expect(reverse?.mergedKeys).toEqual([]);
    expect(reverse?.spawnedKey).toBeNull();
    expect(reverse?.despawnedTile?.coordKey).toBe(forward?.spawnedKey);
    expect(
      reverse?.slides.map((s) => ({ fromKey: s.fromKey, toKey: s.toKey, value: s.value })),
    ).toEqual(
      forward?.slides.map((s) => ({ fromKey: s.toKey, toKey: s.fromKey, value: s.value })),
    );

    // When (Act): restart clears turnTransition
    await controller.restart();
    expect(output.current?.turnTransition).toBeNull();
  });

  it('should_escalate_merge_sound_cues_based_on_consecutive_merge_chain', () => {
    // Given (Arrange)
    const policy = new MergeEventSoundPolicy({
      singleMergeSoundId: STANDARD_SOUND_EFFECTS.CLEAR,
      comboSoundId: STANDARD_SOUND_EFFECTS.COMBO,
      superComboSoundId: 'game.combo.super',
      megaComboSoundId: 'game.combo.mega',
    });

    // When / Then (Assert)
    expect(
      policy.resolveSounds({
        type: 'merge:tiles-merged',
        payload: { mergeCount: 1, mergeChain: 1 },
      }),
    ).toEqual([STANDARD_SOUND_EFFECTS.CLEAR]);
    expect(
      policy.resolveSounds({
        type: 'merge:tiles-merged',
        payload: { mergeCount: 1, mergeChain: 2 },
      }),
    ).toEqual([STANDARD_SOUND_EFFECTS.COMBO]);
    expect(
      policy.resolveSounds({
        type: 'merge:tiles-merged',
        payload: { mergeCount: 1, mergeChain: 3 },
      }),
    ).toEqual(['game.combo.super']);
    expect(
      policy.resolveSounds({
        type: 'merge:tiles-merged',
        payload: { mergeCount: 1, mergeChain: 4 },
      }),
    ).toEqual(['game.combo.mega']);
  });
});
