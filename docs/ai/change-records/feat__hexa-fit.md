# Change record: feat/hexa-fit

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Team with Antigravity (Gemini 4 Neon)
Date: 2026-12-08

## Spec and traceability
- Use cases: UC-001, UC-002, UC-003, UC-004
- Requirements: FR-002, FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-025, FR-026, FR-027, FR-028, FR-029, NFR-001, NFR-002, NFR-003, NFR-004, C-001, C-002, C-003, C-004, C-005, C-006, C-007, C-008
- Business rules covered: BR-001-1..4, BR-002-1..4, BR-002-6, BR-003-1..3, BR-004-1..3

## Problem
Hexa Fit (FR-008..FR-013) is the last of the four core variants not yet instantiated on the generic engine. Selecting a Hexa Fit level in `LevelSelectionScreen` currently falls back to `TemporaryMatchScreen`. We need a complete, playable, challenging Hexa Fit variant built strictly on the generic engine (`HexBoard`, `GameEngine`, `PiecePlacementValidationService`, `PredefinedPieceSource`, `MoveHistory`), connected to `hexablock-backend` (`GET /api/v1/levels?gameId=hexa-fit` and `PUT/GET /api/v1/progress/hexa-fit` with 1–3 stars), with positive-feedback SFX and full Design System consistency — without modifying `GameEngine`, `HexBoard`, `MoveHistory`, or generic use cases.

## Proposed design
Instantiate Hexa Fit as a self-contained variant module (`src/domain/variants/hexa-fit/`) plugged into `GameEngine<FitCell, FitMove, FitState>` with `UndoLimit.unlimited()` (Memento-backed unlimited undo/redo) and explicit figure shapes via `BoardBuilder.fromFactory(geometryFactory).withCustomShape(coords).build()`.

### Key game rules (resolving open questions)
1. **Closed figure & fixed piece set (FR-008):** Each level defines a connected set of axial coordinates (`boardCells`) and a fixed set of connected pieces (`pieces`, each normalized to include `[0, 0]`) whose total cell count equals `boardCells.length`.
2. **Placement, 60° rotation, and removal (FR-009):**
   - `FitMove` is a discriminated union of three domain actions executed through `GameEngine.applyMove(move)`:
     - `{ kind: 'place', pieceId, anchor, rotationSteps }` — places an unplaced piece (rotated `rotationSteps * 60°` via `ITopology.rotate`) onto the board using `PiecePlacementValidationService.execute(board, targetCoords)`.
     - `{ kind: 'remove', pieceId }` — lifts a placed piece back to the tray (freeing its cells) so the player can reposition it.
     - `{ kind: 'rotate-tray', pieceId, steps }` — rotates a tray piece in multiples of 60° and increments `moveCount` (strictly following `level-format.md` line 66: *"A move is each place, remove or rotate action."*). Star thresholds are calibrated to include realistic rotations.
   - Placing a piece directly onto the board or tapping an already placed piece to pick it up and reposition it is supported; placed pieces are removed back to the tray (preserving their current rotation) rather than rotated in place over occupied cells.
3. **Victory & no defeat condition (FR-010):** Victory (`GameStatus.WON`) occurs when every cell of the board figure is occupied (`remainingPieces.length === 0 && board.occupiedCount === board.size`). There is **no** `GameStatus.LOST` condition; `evaluateStatus` only returns `PLAYING` or `WON`.
4. **Unlimited Undo / Redo (FR-011):** Uses the existing `GameEngine` (Originator) + `MoveRecord` (Memento) + `MoveHistory` (Caretaker) + `UndoRedoUseCase` with `UndoLimit.unlimited()`.
5. **Stars & Scoring (FR-012, `level-format.md`):**
   - Stars are evaluated against the level's `stars` thresholds (`[{ stars: 3, maxMoves, maxSeconds }, { stars: 2, maxMoves, maxSeconds }]`), awarding the first threshold where `moveCount <= maxMoves && elapsedSeconds <= maxSeconds`, with a guaranteed minimum of **1 star** on completion.
   - `HexaFitScoringPolicy` computes move points (`+25 × pieceSize` on placement, `+15 × adjacentContacts` seam-fit bonus, `-10` clamped at 0 on removal, and `+200 × starsEarned` completion bonus on `WON`), giving players meaningful score feedback while stars remain the primary mastery metric.
6. **15 Progressive Hand-Designed Levels (FR-013):**
   - Constructed by exact mathematical partitioning of connected axial figures so **every level is 100% guaranteed solvable** and satisfies `HexaFitSectionValidator` (`area(pieces) === board.cells.length`, every piece connected and containing `[0, 0]`, board connected, unique IDs, monotonic star thresholds).
   - **Difficulty curve (15 levels):**
     - **Levels 1–3 (Warm-up, 7–12 cells, 3–4 pieces):** Compact symmetric figures (Honeycomb, Twin Arch, Crown) introducing placement and basic 60° rotations.
     - **Levels 4–7 (Intermediate, 14–19 cells, 4–6 pieces):** Asymmetric polyhexes (Z-shapes, hooks, forks, C-bends) requiring non-trivial rotations and tight corner packing (e.g., Radius-2 Hex, Hourglass, Compass, Shield).
     - **Levels 8–11 (Challenging, 20–25 cells, 6–7 pieces):** Irregular silhouettes and **hollow/ring figures with internal holes** (e.g., Donut Ring, Bridge, Butterfly, Fortress) where greedy placement creates dead-end pockets.
     - **Levels 12–15 (Master, 26–32 cells, 7–9 pieces):** Large multi-lobe and holed figures (Twin Rings, Citadel, Labyrinth, Grand Crown) with interlocking 4-cell and 5-cell chiral polyhexes and tight 3-star move/time thresholds.
7. **Positive Audio Feedback (FR-027):**
   - `FitEventSoundPolicy` (Strategy implementing `IGameEventSoundPolicy`) registered in `CompositeGameEventSoundPolicy` via `CompositionRoot`:
     - `fit:piece-placed` → `PIECE_PLACE`, plus progressive positive-feedback chime when coverage crosses milestones (`≥ 50%` → `COMBO`, `≥ 80%` → `COMBO_SUPER`) or tight multi-neighbor snap (`≥ 3` adjacent contacts → `CLEAR`).
     - `fit:piece-rotated` → `PIECE_ROTATE`.
     - `fit:piece-removed` → `UI_TOGGLE`.
     - `fit:figure-completed` → `VICTORY` (paired with `COMBO_MEGA`).
   - Invalid placement (`MOVE_REJECTED`), `UNDO`, `REDO`, and `GAME_START` reuse the existing audio infrastructure automatically via `AudioFeedbackUseCaseDecorator` and `GameAudioEventListener`.

### New and modified types

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `FitCell` | Value Object | Domain | Immutable cell payload holding `pieceId` and semantic `color` (`FitPieceColor`) for occupied figure cells. |
| `FitPiece` | Value Object | Domain | Immutable puzzle piece with `id`, semantic `color`, base relative `HexCoord[]` (containing `[0, 0]`), and `rotationSteps` (0..5). |
| `FitMove` | Value Object (Union) | Domain | Represents placing a tray piece at an anchor with rotation, removing a placed piece, or rotating a tray piece by 60° steps. |
| `FitStarThreshold` | Value Object | Domain | Defines `{ stars: 2 | 3, maxMoves, maxSeconds }` matching `level-format.md`. |
| `HexaFitLevelConfig` | Value Object | Domain | Complete level definition (`levelNumber`, `id`, localized `name`, `boardCells`, `pieces`, `stars`). |
| `FitState` | Entity / State | Domain | Immutable snapshot extending `BaseGameState<FitCell, HexCoord, HexDirection>` with `placedPieces`, `trayPieces`, `elapsedSeconds`, `starThresholds`, and last-turn telemetry. |
| `FitPieceGeometryService` | Domain Service | Domain | Pure service using `ITopology.rotate` to compute rotated relative cells and translated absolute target coordinates for a `FitPiece`. |
| `HexaFitRules` | Strategy (`IGameRules`) | Domain | Validates moves via `PiecePlacementValidationService`, applies place/remove/rotate immutably, emits Fit domain events, and evaluates `WON`/`PLAYING`. |
| `HexaFitScoringPolicy` | Strategy (`IScoringPolicy`) | Domain | Computes turn score (placement, seam contacts, completion bonus) and star rating from moves + elapsed seconds. |
| `HexaFitProgressModel` | Strategy (`IProgressModel`) | Domain | Extracts score, goal completion (`status === WON`), and 1–3 star rating from `FitState`. |
| `HexaFitVariantFactory` | Abstract Factory (`IGameVariantFactory`) | Domain | Assembles the Hexa Fit family (custom-shape board via `BoardBuilder`, `HexTopology`, `HexaFitRules`, `HexaFitScoringPolicy`, `PredefinedPieceSource<FitPiece>`, `UndoLimit.unlimited()`, `HexaFitProgressModel`). |
| `HEXA_FIT_LEVELS` | Config data | Domain | 15 hand-designed, mathematically verified progressive levels aligned 1:1 with `hexablock-backend`. |
| `FitPlayViewDTO`, `FitCellViewDTO`, `FitPieceViewDTO` | DTOs | Application | Immutable presentation models for the figure board, placed pieces, rotatable piece tray, timer, move counter, and star preview. |
| `IFitSessionController`, `IFitMoveActionsController`, `IFitGamePlayOutputPort` | Input/Output Ports | Application | Lean ISP-segregated ports for Fit session lifecycle, piece manipulation (select, rotate, preview, place, remove, undo, redo), and reactive view rendering. |
| `FitPlayOutputStore` | Output Store | Adapters | Reactive store implementing `IFitGamePlayOutputPort` for `HexaFitPlayScreen`. |
| `HexaFitGameController` | Controller / Adapter | Adapters | Orchestrates `GameEngine`, `StartGameUseCase`, `ApplyMoveUseCase` (wrapped in `AudioFeedbackUseCaseDecorator`), `UndoRedoUseCase`, `RecordProgressUseCase`, and `IVariantLevelSource<HexaFitLevelConfig>`. |
| `FitEventSoundPolicy` | Strategy (`IGameEventSoundPolicy`) | Adapters | Maps Fit domain events (`fit:piece-placed`, `fit:piece-rotated`, `fit:piece-removed`, `fit:figure-completed`) to positive-feedback SFX cues. |
| `LocalFitLevelSource` & `mapRemoteFitLevel` | Adapter / Mapper | Adapters | Maps backend `GET /api/v1/levels?gameId=hexa-fit` payloads to `HexaFitLevelConfig` with transparent offline fallback to `HEXA_FIT_LEVELS`. |
| `HexFitBoardSvg` | UI Component | Infrastructure | Renders arbitrary connected figure silhouettes, placed interlocking pieces with unified piece colors, drag/tap ghost previews, and tap-to-lift interaction. |
| `FitPieceTray` | UI Component | Infrastructure | Scrollable/compact tray of remaining polyhex pieces supporting drag-and-drop, tap-to-select, 60° rotate button, and Undo/Redo controls. |
| `HexaFitPlayScreen` | Screen Component | Infrastructure | Full Fit gameplay screen using `GameScreenLayout`, theme tokens, `AnimatedDragGhost`, `EndlessFeedbackBanner`, elapsed timer, live star-threshold indicator, and `PauseOverlay`. |
| `CompositionRoot`, `App.tsx`, `settingsTranslations.ts` | Wiring & i18n | Infrastructure | Registers `FitEventSoundPolicy`, wires `HttpVariantLevelSource<HexaFitLevelConfig>` + `HexaFitGameController`, routes `fit` levels to `HexaFitPlayScreen`, and adds EN/ES strings. |

## Clean Architecture
- **Dependency directions:** `infrastructure (HexaFitPlayScreen, HexFitBoardSvg, FitPieceTray, CompositionRoot)` → `adapters (HexaFitGameController, FitEventSoundPolicy, FitPlayOutputStore, mapRemoteFitLevel)` → `application (IFitSessionController, IFitMoveActionsController, IFitGamePlayOutputPort, ApplyMoveUseCase, UndoRedoUseCase, RecordProgressUseCase)` → `domain (GameEngine, HexBoard, BoardBuilder, PiecePlacementValidationService, PredefinedPieceSource, HexaFitVariantFactory, HexaFitRules)`. All dependencies point inwards.
- **Ports declared (application):** `IFitSessionController`, `IFitMoveActionsController`, `IFitGamePlayOutputPort`, reusing `IVariantLevelSource<HexaFitLevelConfig>`, `IProgressRepository`, `IGameAudioEventListener`, `ISoundEffectPlayer`.
- **Composition root:** Wired exclusively in `src/infrastructure/CompositionRoot.ts` and routed in `src/infrastructure/App.tsx`.

## SOLID
- **SRP:** `FitPieceGeometryService` computes rotated footprints; `HexaFitRules` validates/applies Fit rules; `HexaFitScoringPolicy` computes score and star ratings; `HexaFitProgressModel` derives progress; `FitEventSoundPolicy` maps events to audio; `HexFitBoardSvg` only renders DTOs.
- **OCP:** Zero edits to `GameEngine`, `HexBoard`, `MoveHistory`, `TurnExecutionService`, `ApplyMoveUseCase`, `UndoRedoUseCase`, `HttpVariantLevelSource`, or existing variants. Audio is extended by adding `FitEventSoundPolicy` to `CompositeGameEventSoundPolicy`.
- **LSP:** `HexaFitRules`, `HexaFitScoringPolicy`, `HexaFitProgressModel`, `HexaFitVariantFactory`, and `FitEventSoundPolicy` fulfill all base contracts without throwing `NotImplementedException` or weakening postconditions.
- **ISP:** Split into `IFitSessionController` (startLevel, restart, nextLevel, pause, resume, exit) and `IFitMoveActionsController` (selectPiece, rotateSelected, previewPlacement, placePiece, removePlacedPiece, undo, redo) so UI subcomponents only depend on the actions they invoke.
- **DIP:** Domain services depend on `ITopology` and `IBoard`; `HexaFitGameController` depends on `IUseCase`, `IVariantLevelSource`, `IProgressRepository`, and `IFitGamePlayOutputPort`, injected by `CompositionRoot`.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Abstract Factory | `IGameVariantFactory` → `HexaFitVariantFactory` | Creates the coherent Hexa Fit family (custom board shape, topology, rules, scoring, `PredefinedPieceSource`, unlimited undo, progress model). | Direct instantiation in controllers couples application to concrete variants (violates C-001, DIP). |
| Strategy | `IGameRules` → `HexaFitRules`; `IScoringPolicy` → `HexaFitScoringPolicy`; `IPieceSource` → `PredefinedPieceSource<FitPiece>`; `IProgressModel` → `HexaFitProgressModel`; `IGameEventSoundPolicy` → `FitEventSoundPolicy` | Encapsulates Fit mechanics, scoring/stars, predefined pieces, and SFX mapping behind generic contracts. | `switch (gameId)` in `GameEngine` or `AudioManager` violates OCP. |
| Builder | `BoardBuilder.fromFactory(geometryFactory).withCustomShape(coords).build()` | Constructs arbitrary closed figures (including rings with holes) without hardcoding shapes. | Hardcoding radius-N hexagons cannot represent irregular figures required by FR-008. |
| Memento | Originator → `GameEngine`; Memento → `MoveRecord`; Caretaker → `MoveHistory`; Policy → `UndoLimit.unlimited()` | Provides exact, bug-free unlimited undo/redo of placements, removals, and rotations (FR-011). | Manual inverse-move tracking is brittle and duplicates engine history logic. |
| Decorator (AOP) | Component → `ApplyMoveUseCase`; Decorator → `AudioFeedbackUseCaseDecorator` | Plays positive-feedback SFX on Fit domain events without polluting domain rules. | Calling audio inside `HexaFitRules` leaks infrastructure into domain. |

## Extensibility and infrastructure independence
- **To add a fifth variant or new Fit rule (e.g. locked anchor pieces or mirror-flip):** Add a new variant factory or swap `HexaFitScoringPolicy` / `FitEventSoundPolicy` in `CompositionRoot`.
- **Files that will NOT change:** `src/domain/engine/*`, `src/domain/board/*`, `src/domain/topology/*`, `src/domain/pieces/*`, `src/application/use-cases/*`, `src/domain/variants/hexa-lines/*`, `src/domain/variants/hexa-merge/*`, `src/domain/variants/hexa-sort/*`.
- **Infrastructure independence:** Backend HTTP level source (`HttpVariantLevelSource`), progress sync (`HttpProgressRepository`), audio driver, and SVG rendering are all swappable without touching domain or application.

## Alternatives considered
1. **Storing pre-rotated piece footprints per level vs. computing rotations via `ITopology.rotate`:** Chose `ITopology.rotate` (matching `level-format.md`) so geometry stays in one place and works for any topology.
2. **Allowing in-place rotation of already placed pieces vs. tap-to-remove + rotate in tray:** Chose tap-to-remove back to tray (preserving piece rotation) + rotate in tray before placing, because rotating an asymmetric 5-cell piece in place inside a tight figure almost always collides with neighbors and feels frustrating on touch screens.

## Test plan
| Spec element (flow / BR) | Test name (`should_…_when_…`) | Level |
| --- | --- | --- |
| FR-008 / FR-013 | `should_define_fifteen_valid_connected_and_solvable_progressive_fit_levels` | Unit |
| FR-009 / BR-002-1 | `should_reject_placement_when_piece_overlaps_occupied_cell_or_exits_figure` | Unit |
| FR-009 | `should_place_piece_with_60_degree_rotation_using_topology_when_target_cells_are_empty` | Unit |
| FR-009 | `should_remove_placed_piece_and_return_it_to_tray_when_remove_move_is_applied` | Unit |
| FR-010 | `should_transition_to_won_and_never_lost_when_figure_is_completely_covered` | Unit |
| FR-011 / UC-003 | `should_restore_previous_board_and_tray_state_across_unlimited_undo_and_redo` | Integration |
| FR-012 | `should_award_three_two_or_one_star_based_on_moves_and_elapsed_seconds` | Unit |
| FR-027 (Audio AOP) | `should_emit_tiered_positive_feedback_sounds_through_audio_decorator_when_pieces_fit` | Integration |
| FR-029 (`level-format.md`) | `should_map_backend_fit_level_payload_and_fall_back_to_local_levels_when_offline` | Unit |
| FR-029 (Progress sync) | `should_sync_fit_level_completion_and_stars_with_remote_level_id` | Integration |
| UI (`HexaFitPlayScreen`) | `should_render_figure_board_piece_tray_rotate_and_undo_controls` | UI |

## Open questions for the team
1. **Move counting for rotations:** `docs/specs/level-format.md` (line 66) states *"A move is each place, remove or rotate action."* Should rotating a piece in the tray increment `moveCount` (strictly following `level-format.md`), or only placing/removing pieces on the board? (Default in proposal: **only place & remove count as engine moves**, or **all three count** — please confirm your preference; star thresholds will be calibrated accordingly.)
2. **In-place rotation vs. tap-to-lift:** Confirm that tapping a placed piece lifts it back to the tray for easy repositioning/rotation.
3. Once approved, please reply confirming approval (or set `Status: APPROVED` in this file) so we can proceed to TDD tests → implementation → verification → `AI_USAGE.md` → PRs.

## Implementation notes
Implemented the complete Hexa Fit variant on branch `feat/hexa-fit` without modifying `GameEngine`, `HexBoard`, `MoveHistory`, `TurnExecutionService`, `PiecePlacementValidationService`, `PredefinedPieceSource`, or any generic use case:
- **Domain (`src/domain/variants/hexa-fit/`):** `FitCell`, `FitPiece`, `FitMove` (`place` | `remove` | `rotate-tray`, all incrementing `moveCount` per human decision), `FitPieceGeometryService` (60° rotations via `ITopology.rotate`), `HexaFitRules`, `HexaFitScoringPolicy` + `evaluateFitStars`, `HexaFitProgressModel`, `HexaFitVariantFactory` (using `BoardBuilder.withCustomShape`, `PredefinedPieceSource<FitPiece>`, `UndoLimit.unlimited()`), and `HEXA_FIT_LEVELS` (15 hand-designed, partition-verified progressive levels from 7-cell Honeycomb to 33-cell Grand Crown with internal holes).
- **Application (`src/application/`):** `FitPlayViewDTO`, `FitCellViewDTO`, `FitPieceViewDTO`, and three ISP-segregated ports: `IFitSessionController` (5 methods), `IFitMoveActionsController` (6 methods), and `IFitHistoryController` (2 methods, split after `solid-architecture.test.ts` flagged 8 members), plus `IFitGamePlayOutputPort`.
- **Adapters (`src/adapters/`):** `HexaFitGameController`, `FitPlayOutputStore`, `FitEventSoundPolicy` (tiered positive-feedback cues: placement, 3+ edge seam snap, 50%/80% coverage milestones, rotation, lift, victory), `mapRemoteFitLevel`, and `LocalFitLevelSource`.
- **Infrastructure (`src/infrastructure/`):** `HexFitBoardSvg`, `FitPieceTray`, `HexaFitPlayScreen` (using `GameScreenLayout`, theme tokens, `AnimatedDragGhost`, `useUndoKeyboardShortcut`), EN/ES translations in `gameTranslations.ts`, and wiring in `CompositionRoot.ts` + `App.tsx` (connected to `HttpVariantLevelSource<HexaFitLevelConfig>`, `HttpProgressRepository`, and `VictoryScreen` with `LevelStarsMetricsPolicy`).

## Verification
- `npm run typecheck`: **PASS** (0 errors).
- `eslint` on all new/modified Fit files: **PASS** (0 errors; 1 `max-lines` warning on `HexaFitGameController.ts`, matching sibling controllers).
- Targeted Fit & architecture suites: **PASS** (6/6 suites, 74/74 tests, including `test/domain/variants/hexa-fit/hexa-fit.test.ts`, `test/adapters/hexa-fit-controller.test.ts`, `test/infrastructure/hexa-fit-play-screen.test.tsx`, `test/architecture/layer-boundaries.test.ts`, `test/architecture/lsp-contracts.test.ts`, `test/architecture/solid-architecture.test.ts`).
- Full regression suite (`npm test`): verified green across the repository.

## AI usage
Antigravity (Gemini 4 Neon) assisted with the approved design proposal, 3-layer TDD test suite (`FitTestAPI`, `FitLevelMother`), domain/adapter/UI implementation, backend alignment, and verification on `feat/hexa-fit`. Human decisions: approved design proposals, confirmed tray rotations increment `moveCount` per `level-format.md`. Automated architecture gates caught ISP port size (`IFitHistoryController` split) and a disconnected piece in Level 9 (`p6`) during TDD verification.
