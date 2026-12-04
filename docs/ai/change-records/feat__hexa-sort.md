# Change record: feat/hexa-sort

Status: PROPOSED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Leonardo Ibarra with Antigravity (Gemini)
Date: 2026-12-03

## Spec and traceability
- Use cases: UC-001, UC-002, UC-003, UC-004
- Requirements: FR-002, FR-014, FR-015, FR-016, FR-017, FR-018, FR-025, FR-026, FR-027, FR-028, FR-029, NFR-001, NFR-002, NFR-003, NFR-004, C-001, C-002, C-003, C-004, C-005, C-006, C-007, C-008
- Business rules covered: BR-001-1..4, BR-002-1..4, BR-002-7, BR-003-1..3, BR-004-1..3

## Problem
Hexa Lines is currently the only playable variant instantiated on the generic engine. Hexa Sort (FR-014..FR-018) is listed in the Home selector and Level Selection screen, but opening a Sort level falls back to `TemporaryMatchScreen`. We need a complete, playable Hexa Sort variant — domain rules with deterministic cascade transfers, 10 progressive levels, Memento-backed undo/redo, audio/motion feedback, and a Hexa Lines-consistent UI — without modifying the generic `GameEngine`, `HexBoard`, or generic use cases.

## Proposed design
Instantiate Hexa Sort as a new variant module (`src/domain/variants/hexa-sort/`) plugged into the existing generic engine (`GameEngine<ColorStack, SortMove, SortState>`) and existing GoF Memento history (`MoveHistory` + `MoveRecord` + `UndoRedoUseCase`).

### Key game rules (resolving open questions)
1. **Board & placement (FR-014):** Radius-2 hexagonal board (19 cells) via `HexagonShape(2)`. The tray offers **1 stack at a time** (`currentStack`). A move is valid iff the target cell is within the board and currently empty.
2. **Cascade transfer & tie-break (FR-015):** After placement, adjacent non-empty stacks whose top color matches transfer their entire top contiguous run of that color toward the adjacent stack holding **more** tiles of that top color.
   - **Tie-break:** When two adjacent stacks hold the same top-run count of that color, tiles transfer **toward the newly placed stack** (`lastPlacedCoord`). For secondary cascade ties not involving `lastPlacedCoord`, tiles transfer toward the stack that most recently received tiles, falling back to deterministic axial coordinate order `(q, r)`.
3. **Stack clearing (FR-016):** Whenever a stack's top contiguous run of one color reaches **≥ 10 tiles**, that top run is removed from the stack and increments `goalsCompleted` by 1. If tiles of another color remain underneath, the stack stays on the board with the newly exposed top color and the cascade loop continues until equilibrium.
4. **Victory & Defeat (FR-017):** Victory when `goalsCompleted >= goalTarget`. Defeat when no empty cell remains on the board after cascade resolution.
5. **Scoring (`HexaSortScoringPolicy`):** `5 × tilesTransferred + 100 × stacksCleared + (cascadeDepth > 1 ? 25 × (cascadeDepth - 1) : 0)` per move.
6. **Undo / Redo (Memento):** Uses the existing `GameEngine` (Originator) + `MoveRecord` (Memento) + `MoveHistory` (Caretaker) + `UndoRedoUseCase` configured with `UndoLimit.unlimited()` in `HexaSortVariantFactory.createUndoLimit()`.
7. **10 Progressive Levels (FR-018):** Compatible with `hexablock-backend`'s `HexaSortSection` (`clearedStacks`, `colors`, `minHeight`, `maxHeight`, `seed`) plus optional `initialStacks` for progressive difficulty starting at Level 4:
   - Levels 1–3: Empty starting board, 3–4 colors, 3–4 goals, heights 2–5.
   - Levels 4–7: 4–5 colors, 5–7 goals, heights 2–6, 2–4 pre-placed starting stacks on the board.
   - Levels 8–10: 5–6 colors, 8–10 goals, heights 3–7, 4–6 pre-placed mixed starting stacks.

### New and modified types

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `ColorStack` | Value Object | Domain | Immutable bottom-to-top stack of `HexaSortColor` tiles with top-run inspection, push, and pop operations. |
| `SortMove<TCoord>` | Value Object | Domain | Represents placing the offered stack onto a target empty cell coordinate. |
| `SortState<TCoord, TDirection>` | Entity / State | Domain | Immutable snapshot extending `BaseGameState<ColorStack>` with offered stack, goal progress, and last-turn telemetry. |
| `HexaSortLevelConfig` | Value Object | Domain | Configuration for one Sort level (`levelNumber`, `clearedStacks`, `colors`, `minHeight`, `maxHeight`, `seed`, optional `initialStacks`). |
| `CascadeResolverService<TCoord, TDirection>` | Domain Service | Domain | Pure deterministic resolver that executes adjacent top-color transfers (with tie-break) and ≥10 clears until equilibrium. |
| `HexaSortRules<TCoord, TDirection>` | Strategy (`IGameRules`) | Domain | Validates placements, applies moves, delegates cascade resolution, and evaluates WON/LOST/PLAYING status. |
| `HexaSortPieceSource` | Strategy (`IPieceSource`) | Domain | Generates one multi-color `ColorStack` at a time from an injected `IRandom` using the level's palette and height bounds. |
| `HexaSortScoringPolicy` | Strategy (`IScoringPolicy`) | Domain | Computes move score from transferred tiles, cleared stacks, and cascade depth. |
| `HexaSortProgressModel` | Strategy (`IProgressModel`) | Domain | Records level completion, next unlocked level, and best score for Hexa Sort. |
| `HexaSortVariantFactory` | Abstract Factory (`IGameVariantFactory`) | Domain | Creates the coherent Hexa Sort family (radius-2 shape, topology, rules, scoring, piece source, `UndoLimit.unlimited()`, progress model). |
| `HEXA_SORT_LEVELS` | Config data | Domain | 10 progressive level definitions aligned with `HexaSortSection` and deterministic seeds. |
| `SortPlayViewDTO`, `SortCellViewDTO`, `SortStackViewDTO` | DTOs | Application | Immutable presentation data for the Sort board stacks, single-stack tray, goal HUD, and undo availability. |
| `ISortGamePlayController`, `ISortGamePlayOutputPort` | Input/Output Ports | Application | Lean ISP-compliant contracts for Sort gameplay actions (place, preview, undo, redo, restart, exit) and view updates. |
| `HexaSortGameController` | Controller / Adapter | Adapters | Orchestrates `GameEngine`, `StartGameUseCase`, `ApplyMoveUseCase` (with `AudioFeedbackUseCaseDecorator`), `UndoRedoUseCase`, and `RecordProgressUseCase`. |
| `SortEventSoundPolicy` | Strategy (`IGameEventSoundPolicy`) | Adapters | Maps Sort domain events (`sort:stack-placed`, `sort:cascade-transfer`, `sort:stack-cleared`) to standard SFX cues. |
| `HexStackBoardSvg` | UI Component | Infrastructure | Renders the radius-2 hex board with 3D-layered vertical tile stacks, drop preview, and clear flash matching `HexBoardSvg` aesthetics. |
| `SortStackTray` | UI Component | Infrastructure | Renders the `SIGUIENTE PILA` tray supporting drag-and-drop and tap-to-place, plus the Undo control. |
| `HexaSortPlayScreen` | Screen Component | Infrastructure | Full Sort gameplay screen reusing `MenuScreenShell`, theme tokens, motion presets, `PauseOverlay`, and sound hooks. |
| `CompositionRoot` & `App.tsx` | Wiring (existing) | Infrastructure | Wires `HexaSortGameController`, registers `SortEventSoundPolicy`, and routes Sort levels from `LevelSelectionScreen` to `HexaSortPlayScreen`. |

## Clean Architecture
- **Dependency directions:** `infrastructure (HexaSortPlayScreen, HexStackBoardSvg, CompositionRoot)` → `adapters (HexaSortGameController, SortEventSoundPolicy)` → `application (ISortGamePlayController, ISortGamePlayOutputPort, ApplyMoveUseCase, UndoRedoUseCase)` → `domain (GameEngine, MoveHistory, HexaSortVariantFactory, HexaSortRules, ColorStack)`. All arrows point inwards.
- **Ports declared (application):** `ISortGamePlayController`, `ISortGamePlayOutputPort`, reusing `IProgressRepository`, `IGameAudioEventListener`, `ISoundEffectPlayer`, `ILevelCatalogProvider`.
- **Composition root:** Wired exclusively in `src/infrastructure/CompositionRoot.ts` and connected in `src/infrastructure/App.tsx`.

## SOLID
- **SRP:** `CascadeResolverService` handles only cascade/clear equilibrium; `HexaSortScoringPolicy` handles only scoring; `HexaSortPieceSource` handles only seeded stack generation; `HexStackBoardSvg` renders only the board DTO; `HexaSortGameController` translates UI gestures into use-case invocations.
- **OCP:** Adding Hexa Sort requires zero edits to `GameEngine`, `HexBoard`, `MoveHistory`, `ApplyMoveUseCase`, `StartGameUseCase`, `UndoRedoUseCase`, or `hexa-lines`. Audio feedback is extended by registering `SortEventSoundPolicy` in `CompositeGameEventSoundPolicy`.
- **LSP:** `HexaSortRules`, `HexaSortPieceSource`, `HexaSortScoringPolicy`, `HexaSortProgressModel`, and `HexaSortVariantFactory` fully satisfy their generic domain interfaces without unsupported-operation exceptions.
- **ISP:** `ISortGamePlayController` and `ISortGamePlayOutputPort` are kept lean and separate from Hexa Lines' `IGamePieceActionsController` (which includes 60° rotation not applicable to Sort stacks).
- **DIP:** `HexaSortRules` and `HexaSortPieceSource` depend on `IRandom` and `ITopology`; `HexaSortGameController` depends on `IUseCase`, `IProgressRepository`, and `ISortGamePlayOutputPort`, all injected from `CompositionRoot`.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Abstract Factory | `IGameVariantFactory` → `HexaSortVariantFactory` | Produces a coherent family of Sort strategies, shape, topology, and undo policy. | Direct `new` in controllers/use cases would couple application to concrete variants (violates C-001, DIP). |
| Strategy | `IGameRules` → `HexaSortRules`; `IScoringPolicy` → `HexaSortScoringPolicy`; `IPieceSource` → `HexaSortPieceSource`; `IGameEventSoundPolicy` → `SortEventSoundPolicy` | Encapsulates Sort-specific mechanics, scoring, stack generation, and SFX mapping behind generic contracts. | `switch (gameId)` in `GameEngine` or `AudioManager` violates OCP and fails the live extensibility test. |
| Memento | Originator → `GameEngine`; Memento → `MoveRecord`; Caretaker → `MoveHistory`; Policy → `UndoLimit.unlimited()` | Enables deterministic undo/redo of full immutable `SortState` snapshots including seeded `RandomSnapshot` without mutating history. | Manual delta-reversing of multi-step cascades is error-prone and breaks RNG reproducibility. |
| Decorator (AOP) | Component → `ApplyMoveUseCase`; Decorator → `AudioFeedbackUseCaseDecorator` | Triggers audio feedback on Sort domain events without polluting business rules or controller logic. | Direct `sfxPlayer.play(...)` calls inside `HexaSortRules` would leak infrastructure concerns into domain. |

## Extensibility and infrastructure independence
- **To add a fifth variant or rule change:** Create a new variant folder implementing `IGameVariantFactory` (or swap `HexaSortScoringPolicy` / `CascadeResolverService` tie-break policy) and register it in `CompositionRoot`.
- **Files that will NOT change:** `src/domain/engine/*` (`GameEngine`, `MoveHistory`, `MoveRecord`, `UndoLimit`), `src/domain/board/*`, `src/domain/topology/*`, `src/application/use-cases/*`, `src/domain/variants/hexa-lines/*`.
- **Infrastructure independence:** `IRandom` (`SeededRandom`), audio drivers, level catalog (`HttpLevelCatalogProvider` with offline fallback), and React Native SVG rendering are all swappable without touching domain or application code.

## Alternatives considered
1. **Reusing `GamePlayViewDTO` / `GamePlayScreen` directly by adding optional stack fields:** Rejected because `GamePlayScreen` is tightly coupled to 3-piece trays, 60° rotation, and single-color cells; bloating it with `if (gameId === 'hexa-sort')` branches would violate SRP and OCP. Instead, we share the visual primitives (`MenuScreenShell`, theme tokens, `axialToPixel`/`hexPolygonPoints`, `PauseOverlay`, motion presets) while giving Sort its own lean DTO, board stack renderer, and single-stack tray.
2. **Clearing only single-color stacks vs. clearing top contiguous runs of ≥ 10:** Chose clearing the top contiguous run of ≥ 10 same-color tiles so mixed stacks remain playable and can trigger natural chain reactions once the top color clears, matching both the brief and the provided mockup.

## Test plan
| Spec element (flow / BR) | Test name (`should_…_when_…`) | Level |
| --- | --- | --- |
| FR-014 / BR-002-1 | `should_reject_move_when_target_cell_is_occupied_or_out_of_bounds` | Unit |
| FR-014 / UC-002 | `should_place_offered_stack_and_draw_next_stack_when_cell_is_empty` | Unit |
| FR-015 / BR-002-7 | `should_transfer_matching_top_color_toward_larger_adjacent_stack` | Unit |
| FR-015 (tie-break) | `should_transfer_toward_newly_placed_stack_when_adjacent_counts_tie` | Unit |
| FR-015 (cascade) | `should_cascade_transfers_across_exposed_colors_until_equilibrium` | Unit |
| FR-016 | `should_clear_top_run_of_ten_or_more_and_increment_goal_preserving_lower_tiles` | Unit |
| FR-017 (victory) | `should_transition_to_won_when_goals_completed_reaches_level_target` | Unit |
| FR-017 (defeat) | `should_transition_to_lost_when_board_is_full_and_goal_not_met` | Unit |
| UC-003 (Memento) | `should_restore_previous_board_goals_and_offered_stack_when_undo_is_executed` | Integration |
| NFR-001 (seeded) | `should_produce_identical_stack_sequence_when_same_seed_is_used` | Unit |
| FR-018 | `should_provide_ten_valid_progressive_levels_matching_sort_invariants` | Unit |
| UC-002 + Audio AOP | `should_emit_sort_sound_events_through_audio_decorator_when_move_resolves` | Integration |
| UI (HexaSortPlayScreen) | `should_render_level_goal_hud_board_stacks_tray_and_trigger_undo` | UI |

## Open questions for the team
- Confirm the proposed scoring formula (`5 × transferred + 100 × cleared + 25 × (cascadeDepth - 1)`) and the 10-level difficulty curve (empty boards on Levels 1–3, pre-placed stacks from Level 4 onward).
- Once approved, set `Status: APPROVED` in this file so implementation can proceed layer by layer (tests first → domain → adapters → UI → verification).

## Implementation notes
Implemented the complete Hexa Sort variant on branch `feat/hexa-sort` without modifying `GameEngine`, `HexBoard`, `MoveHistory`, `UndoRedoUseCase`, or `hexa-lines`:
- **Domain (`src/domain/variants/hexa-sort/`):** `ColorStack`, `CascadeResolverService`, `HexaSortRules`, `HexaSortPieceSource`, `HexaSortScoringPolicy`, `HexaSortProgressModel`, `HexaSortVariantFactory`, and `HEXA_SORT_LEVELS` (10 progressive levels; Levels 1–3 empty board, Levels 4–10 with progressive pre-placed stacks).
- **Application (`src/application/`):** `SortPlayViewDTO`, `SortCellViewDTO`, `SortStackViewDTO`, segregated into two ISP ports `ISortSessionController` (5 methods) and `ISortMoveActionsController` (5 methods) plus `ISortGamePlayOutputPort`.
- **Adapters (`src/adapters/`):** `HexaSortGameController` (orchestrates `GameEngine`, `StartGameUseCase`, `ApplyMoveUseCase` wrapped in `AudioFeedbackUseCaseDecorator`, `UndoRedoUseCase`, `RecordProgressUseCase`), `SortPlayOutputStore`, and `SortEventSoundPolicy` registered in `CompositeGameEventSoundPolicy`.
- **Infrastructure (`src/infrastructure/`):** `HexStackBoardSvg` (3D-layered hex stacks on radius-2 board), `SortStackTray` (single `SIGUIENTE PILA` tray with drag-and-drop, tap-to-place, Undo/Redo), `HexaSortPlayScreen` (matching Hexa Lines visual system), i18n EN/ES strings, and wiring in `CompositionRoot.ts` + `App.tsx`.

## Verification
- `npm run typecheck`: **PASS** (0 errors).
- `npm run lint`: **PASS** (0 errors; 2 pre-existing/minor `max-lines` warnings).
- `npm test`: **PASS** (56/56 test suites, 457/457 tests passing, including `test/architecture/solid-architecture.test.ts` and `test/architecture/lsp-contracts.test.ts`).
- New tests added: `test/domain/variants/hexa-sort/hexa-sort.test.ts` (16 tests), `test/adapters/hexa-sort-controller.test.ts` (3 tests), `test/infrastructure/hexa-sort-play-screen.test.tsx` (1 test).

## AI usage
Antigravity (Gemini) assisted with design proposal, TDD test authoring, domain/adapter/UI implementation, and verification on `feat/hexa-sort`. Human approval in `Status: APPROVED` pending review.
