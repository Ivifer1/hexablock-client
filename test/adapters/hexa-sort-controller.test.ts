import {
  CompositeGameEventSoundPolicy,
  GameAudioEventListener,
  SortEventSoundPolicy,
} from '../../src/adapters/audio';
import { GameModeRegistry } from '../../src/adapters/GameModeRegistry';
import { HexaSortGameController } from '../../src/adapters/presentation/HexaSortGameController';
import type { SortPlayViewDTO } from '../../src/application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type ISortGamePlayOutputPort,
  type ISoundEffectPlayer,
  type SoundEffectId,
} from '../../src/application/ports';
import { SORT_EVENT_TYPES } from '../../src/domain/variants/hexa-sort';

class RecordingSortOutput implements ISortGamePlayOutputPort {
  public current?: SortPlayViewDTO;
  public readonly history: SortPlayViewDTO[] = [];

  public present(view: SortPlayViewDTO): void {
    this.current = view;
    this.history.push(view);
  }
}

class RecordingSfxPlayer implements ISoundEffectPlayer {
  public readonly played: SoundEffectId[] = [];
  public enabled = true;

  public playSfx(soundId: SoundEffectId): void {
    this.played.push(soundId);
  }

  public isSfxEnabled(): boolean {
    return this.enabled;
  }
}

function createRegistry(): GameModeRegistry {
  return new GameModeRegistry([
    {
      id: 'sort',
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
    },
  ]);
}

describe('HexaSortGameController & SortEventSoundPolicy', () => {
  it('should_start_level_present_19_cells_and_offer_one_stack_when_level_one_begins', () => {
    // Arrange
    const output = new RecordingSortOutput();
    const sfx = new RecordingSfxPlayer();
    const controller = new HexaSortGameController({
      output,
      catalog: createRegistry(),
      sfxPlayer: sfx,
      onExitHome: jest.fn(),
    });

    // Act
    controller.startLevel(1);

    // Assert

    expect(output.current).toBeDefined();
    expect(output.current?.levelNumber).toBe(1);
    expect(output.current?.goalTarget).toBe(4);
    expect(output.current?.clearThreshold).toBe(10);
    expect(output.current?.cells).toHaveLength(19);
    expect(output.current?.nextStack.height).toBeGreaterThanOrEqual(3);
    expect(output.current?.canUndo).toBe(false);
    expect(sfx.played).toContain(STANDARD_SOUND_EFFECTS.UI_CONFIRM);
  });

  it('should_emit_sort_sound_events_through_audio_decorator_when_move_resolves', async () => {
    // Arrange
    const output = new RecordingSortOutput();
    const sfx = new RecordingSfxPlayer();
    const policy = new CompositeGameEventSoundPolicy([new SortEventSoundPolicy()]);
    const audioListener = new GameAudioEventListener({
      sfxPlayer: sfx,
      eventSoundPolicy: policy,
    });

    const controller = new HexaSortGameController({
      output,
      catalog: createRegistry(),
      audioListener,
      sfxPlayer: sfx,
      animationStepDelayMs: 0,
      onExitHome: jest.fn(),
    });

    controller.startLevel(1);
    const offeredBefore = [...output.current!.nextStack.tiles];

    // Act
    const placed = await controller.placeAt(0, 0);

    // Assert

    expect(placed).toBe(true);
    const centerCell = output.current?.cells.find((c) => c.q === 0 && c.r === 0);
    expect(centerCell?.tiles).toEqual(offeredBefore);
    expect(output.current?.canUndo).toBe(true);
    expect(sfx.played).toContain(STANDARD_SOUND_EFFECTS.PIECE_PLACE);

    // Single-move undo restores the board, nextStack, and plays UNDO SFX
    expect(await controller.undo()).toBe(true);
    const restoredCenter = output.current?.cells.find((c) => c.q === 0 && c.r === 0);
    expect(restoredCenter?.tiles).toEqual([]);
    expect(output.current?.nextStack.tiles).toEqual(offeredBefore);
    expect(output.current?.canUndo).toBe(false);
    expect(sfx.played).toContain(STANDARD_SOUND_EFFECTS.UNDO);
    expect(await controller.undo()).toBe(false);
  });

  it('should_emit_reverse_undo_animation_frames_before_settling_when_undoing', async () => {
    // Arrange
    const output = new RecordingSortOutput();
    const sfx = new RecordingSfxPlayer();
    const controller = new HexaSortGameController({
      output,
      catalog: createRegistry(),
      sfxPlayer: sfx,
      animationStepDelayMs: 1,
      onExitHome: jest.fn(),
    });

    controller.startLevel(1);
    const offeredBefore = [...output.current!.nextStack.tiles];
    await controller.placeAt(0, 0);

    // Act
    const historyStart = output.history.length;
    const undone = await controller.undo();
    const undoFrames = output.history.slice(historyStart);

    // Assert

    expect(undone).toBe(true);
    expect(undoFrames.some((frame) => frame.isAnimating && frame.activeClear !== null)).toBe(true);
    expect(output.current?.isAnimating).toBe(false);
    expect(output.current?.activeClear).toBeNull();
    expect(output.current?.nextStack.tiles).toEqual(offeredBefore);
    expect(output.current?.cells.find((c) => c.q === 0 && c.r === 0)?.tiles).toEqual([]);
  });

  it('should_publish_level_specific_clear_threshold_and_holes_when_starting_level_ten', () => {
    // Arrange
    const output = new RecordingSortOutput();
    const sfx = new RecordingSfxPlayer();
    const controller = new HexaSortGameController({
      output,
      catalog: createRegistry(),
      sfxPlayer: sfx,
      onExitHome: jest.fn(),
    });

    // Act
    controller.startLevel(10);

    // Assert

    expect(output.current).toBeDefined();
    expect(output.current?.levelNumber).toBe(10);
    expect(output.current?.clearThreshold).toBe(15);
    expect(output.current?.cells.length).toBeLessThan(19);
  });

  it('should_map_sort_domain_events_to_sound_effects_when_resolving_policy', () => {
    // Arrange
    const policy = new SortEventSoundPolicy();

    // Act & Assert

    expect(policy.supports(SORT_EVENT_TYPES.CASCADE_TRANSFER)).toBe(true);
    expect(policy.supports(SORT_EVENT_TYPES.STACK_CLEARED)).toBe(true);
    expect(policy.supports('unknown:event')).toBe(false);

    expect(policy.resolveSounds({ type: SORT_EVENT_TYPES.STACK_CLEARED })).toEqual([
      STANDARD_SOUND_EFFECTS.CLEAR,
    ]);
    expect(
      policy.resolveSounds({
        type: SORT_EVENT_TYPES.CASCADE_TRANSFER,
        payload: { cascadeDepth: 3 },
      }),
    ).toEqual([STANDARD_SOUND_EFFECTS.COMBO]);

    const tieredPolicy = new SortEventSoundPolicy({
      transferSoundId: STANDARD_SOUND_EFFECTS.PIECE_ROTATE,
      comboSoundId: STANDARD_SOUND_EFFECTS.COMBO,
      superComboSoundId: 'game.combo.super',
      megaComboSoundId: 'game.combo.mega',
      clearSoundId: STANDARD_SOUND_EFFECTS.CLEAR,
    });

    expect(
      tieredPolicy.resolveSounds({
        type: SORT_EVENT_TYPES.CASCADE_TRANSFER,
        payload: { cascadeDepth: 1 },
      }),
    ).toEqual([STANDARD_SOUND_EFFECTS.PIECE_ROTATE]);
    expect(
      tieredPolicy.resolveSounds({
        type: SORT_EVENT_TYPES.CASCADE_TRANSFER,
        payload: { cascadeDepth: 2 },
      }),
    ).toEqual([STANDARD_SOUND_EFFECTS.COMBO]);
    expect(
      tieredPolicy.resolveSounds({
        type: SORT_EVENT_TYPES.CASCADE_TRANSFER,
        payload: { cascadeDepth: 3 },
      }),
    ).toEqual(['game.combo.super']);
    expect(
      tieredPolicy.resolveSounds({
        type: SORT_EVENT_TYPES.CASCADE_TRANSFER,
        payload: { cascadeDepth: 4 },
      }),
    ).toEqual(['game.combo.mega']);
  });
});
