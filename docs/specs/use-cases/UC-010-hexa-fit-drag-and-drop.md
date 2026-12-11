# UC-010 Drag-and-drop piece placement in Hexa Fit

| Field | Value |
| --- | --- |
| ID | UC-010 |
| Primary actor | Player |
| Goal | Smoothly drag pieces from the Hexa Fit tray onto the board (with live ghost preview and snap-to-cell), matching the feel of Hexa Lines. |
| Status | Draft |
| Linked requirements | FR-002, C-001, C-002 |
| Entities | HexBoard, FitPiece, AxialCoord |

## Preconditions

- A Hexa Fit level is active in `HexaFitPlayScreen`.

## Trigger

- The player drags a piece from `FitPieceTray` or slides a finger/pointer directly on the Hexa Fit board with a piece selected.

## Main success scenario

1. The player presses and drags a piece in `FitPieceTray` past the 8px activation threshold.
2. `createStablePieceDragController` captures the gesture (`onPanResponderTerminationRequest: () => !hasDragged`), disables horizontal tray scrolling while dragging, and starts `AnimatedDragGhost` positioned at `(pageX, pageY - STANDARD_DRAG_FINGER_OFFSET_Y)`.
3. On each move, the screen maps `(pageX, liftedY)` into board SVG coordinates, verifies it is inside `boardBounds`, subtracts the piece's visual centroid SVG offset, resolves the nearest axial cell via `fitPixelToAxial`, and throttles preview updates (`lastPreviewKeyRef`) before calling `moveActions.previewPlacement(pieceId, q, r)`.
4. On release over a valid cell, `moveActions.commitPlacement(pieceId, q, r)` places the piece; on release outside the board or on an invalid cell, preview clears and the piece returns smoothly to the tray.
5. Tapping a piece without dragging (< 8px) selects it (or rotates it if already selected); sliding directly on the board with a selected piece uses `useBoardTouchPreview` for preview + release-to-place.

## Business rules

- BR-010-1: Drag gesture handling (`createStablePieceDragController`, `useBoardTouchPreview`, `BoardBounds`, centroid offset math) is shared between Hexa Lines and Hexa Fit with zero duplicated PanResponder logic.
- BR-010-2: Tap-to-select, tap-to-rotate, and tap-placed-piece-to-remove remain fully functional alongside drag-and-drop.
