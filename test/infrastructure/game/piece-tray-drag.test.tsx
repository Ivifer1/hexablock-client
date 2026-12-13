import {
  PanResponder,
  type GestureResponderEvent,
  type PanResponderCallbacks,
  type PanResponderGestureState,
  type PanResponderInstance,
} from 'react-native';
import { HexaLinesGameController } from '../../../src/adapters/presentation/HexaLinesGameController';
import { GameModeRegistry } from '../../../src/adapters/GameModeRegistry';
import type { GamePlayViewDTO } from '../../../src/application/dtos';
import {
  STANDARD_SOUND_EFFECTS,
  type ISoundEffectPlayer,
  type SoundEffectId,
} from '../../../src/application/ports';
import type { IGamePlayOutputPort } from '../../../src/application/ports/output/IGamePlayOutputPort';
import { createStablePieceDragController } from '../../../src/infrastructure/game/PieceTray';
import { DEFAULT_HOME_MODE_DESCRIPTORS } from '../../../src/infrastructure/homeModeDescriptors';

function createResponderEvent(pageX: number, pageY: number): GestureResponderEvent {
  return {
    nativeEvent: { pageX, pageY },
  } as unknown as GestureResponderEvent;
}

function createGestureState(
  dx: number,
  dy: number,
  moveX: number,
  moveY: number,
): PanResponderGestureState {
  return {
    dx,
    dy,
    moveX,
    moveY,
  } as unknown as PanResponderGestureState;
}

function capturePanResponderCallbacks(
  factory: () => void,
): PanResponderCallbacks {
  let captured: PanResponderCallbacks | null = null;
  const spy = jest.spyOn(PanResponder, 'create').mockImplementation((config) => {
    captured = config;
    return { panHandlers: {}, getInteractionHandle: () => undefined } as unknown as PanResponderInstance;
  });
  try {
    factory();
  } finally {
    spy.mockRestore();
  }
  if (!captured) {
    throw new Error('PanResponder.create was not called');
  }
  return captured;
}

describe('PieceTray drag vs rotate gesture', () => {
  it('should_drag_selected_piece_without_rotating_when_moved_beyond_threshold', () => {
    // Arrange
    const onSelectPiece = jest.fn();
    const onRotatePiece = jest.fn();
    const onDragStart = jest.fn();
    const onDragMove = jest.fn();
    const onDragEnd = jest.fn();

    const handlers = capturePanResponderCallbacks(() => {
      createStablePieceDragController({
        slotIndex: 1,
        isSelected: true,
        onSelectPiece,
        onRotatePiece,
        onDragStart,
        onDragMove,
        onDragEnd,
      });
    });

    // Act
    handlers.onPanResponderGrant?.(createResponderEvent(100, 400), createGestureState(0, 0, 100, 400));
    handlers.onPanResponderMove?.(createResponderEvent(100, 350), createGestureState(0, -50, 100, 350));
    handlers.onPanResponderRelease?.(createResponderEvent(100, 200), createGestureState(0, -200, 100, 200));

    // Assert

    expect(onRotatePiece).not.toHaveBeenCalled();
    expect(onSelectPiece).not.toHaveBeenCalled();
    expect(onDragStart).toHaveBeenCalledWith(1, 100, 350);
    expect(onDragMove).toHaveBeenCalledWith(1, 100, 350);
    expect(onDragEnd).toHaveBeenCalledWith(1, 100, 200);
  });

  it('should_rotate_selected_piece_when_tapped_without_dragging', () => {
    // Arrange
    const onSelectPiece = jest.fn();
    const onRotatePiece = jest.fn();
    const onDragStart = jest.fn();
    const onDragMove = jest.fn();
    const onDragEnd = jest.fn();

    const handlers = capturePanResponderCallbacks(() => {
      createStablePieceDragController({
        slotIndex: 2,
        isSelected: true,
        onSelectPiece,
        onRotatePiece,
        onDragStart,
        onDragMove,
        onDragEnd,
      });
    });

    // Act
    handlers.onPanResponderGrant?.(createResponderEvent(120, 420), createGestureState(0, 0, 120, 420));
    handlers.onPanResponderMove?.(createResponderEvent(122, 421), createGestureState(2, 1, 122, 421));
    handlers.onPanResponderRelease?.(createResponderEvent(122, 421), createGestureState(2, 1, 122, 421));

    // Assert

    expect(onRotatePiece).toHaveBeenCalledWith(2);
    expect(onSelectPiece).not.toHaveBeenCalled();
    expect(onDragStart).not.toHaveBeenCalled();
    expect(onDragEnd).not.toHaveBeenCalled();
  });

  it('should_select_unselected_piece_without_rotating_when_tapped', () => {
    // Arrange
    const onSelectPiece = jest.fn();
    const onRotatePiece = jest.fn();
    const onDragStart = jest.fn();
    const onDragMove = jest.fn();
    const onDragEnd = jest.fn();

    const handlers = capturePanResponderCallbacks(() => {
      createStablePieceDragController({
        slotIndex: 0,
        isSelected: false,
        onSelectPiece,
        onRotatePiece,
        onDragStart,
        onDragMove,
        onDragEnd,
      });
    });

    // Act
    handlers.onPanResponderGrant?.(createResponderEvent(80, 400), createGestureState(0, 0, 80, 400));
    handlers.onPanResponderRelease?.(createResponderEvent(80, 400), createGestureState(0, 0, 80, 400));

    // Assert

    expect(onSelectPiece).toHaveBeenCalledWith(0);
    expect(onRotatePiece).not.toHaveBeenCalled();
    expect(onDragStart).not.toHaveBeenCalled();
  });
});

describe('HexaLinesGameController piece selection sound', () => {
  it('should_play_piece_select_instead_of_ui_tap_when_selecting_tray_piece', async () => {
    // Arrange
    const played: SoundEffectId[] = [];
    const sfxPlayer: ISoundEffectPlayer = {
      playSfx: (id) => played.push(id),
      isSfxEnabled: () => true,
    };
    const views: GamePlayViewDTO[] = [];
    const output: IGamePlayOutputPort = {
      present: (view) => views.push(view),
    };
    const controller = new HexaLinesGameController({
      output,
      catalog: new GameModeRegistry(DEFAULT_HOME_MODE_DESCRIPTORS),
      sfxPlayer,
      onExitHome: jest.fn(),
      seedProvider: () => 42,
    });

    // Act
    await controller.start('lines');
    controller.selectTrayPiece(1);

    // Assert

    expect(played).toContain(STANDARD_SOUND_EFFECTS.PIECE_SELECT);
    expect(played).not.toContain(STANDARD_SOUND_EFFECTS.UI_TAP);
  });
});
