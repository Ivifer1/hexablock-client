# Change record: feat/hexa-merge

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Leonardo Ibarra with Antigravity (Gemini)
Date: 2026-12-04

## Spec and traceability
- Reference brief: `docs/specs/enunciado-hexablock-suite-2026-2.md` (§1.4, §1.5, §3.1–§3.6, §5.1)
- Use cases: UC-001, UC-002, UC-003, UC-004
- Requirements: FR-001, FR-019, FR-020, FR-021, FR-022, FR-023, FR-024, FR-025, FR-026, FR-027, FR-028, FR-029, NFR-001, NFR-002, NFR-003, NFR-004, C-001, C-002, C-003, C-004, C-005, C-006, C-007, C-008
- Business rules covered: BR-001-1..4, BR-002-1..4, BR-002-8, BR-003-1, BR-003-3, BR-003-4, BR-004-1..3

## Problem
Hexa Merge (FR-019..FR-024) is listed in the Home selector and opens `TemporaryMatchScreen` because no Hexa Merge variant, controller, or gameplay screen is instantiated yet. We need a complete, playable Hexa Merge variant — bounded-generic `MergeTile` (`IMergeable<MergeTile>`), 6-direction slide and single-merge-per-turn resolution, deterministic seeded 2/4 spawning, 1-move Memento undo, endless high-score progression with milestone banners (2048+), AOP audio feedback, and UI reusing the generic `GameBoardView` + `BoardPresenter` + `NumericTileContentRenderer` pipeline — without modifying `GameEngine`, `HexBoard`, or generic use cases.

## Proposed design
Instantiate Hexa Merge as a self-contained variant module (`src/domain/variants/hexa-merge/`) plugged into the existing generic engine (`GameEngine<MergeTile, MergeMove<HexDirection>, MergeState<HexCoord, HexDirection>>`) and existing Memento history (`MoveHistory` + `MoveRecord` + `UndoRedoUseCase` with `UndoLimit.singleMove()`).

### Key game rules (agreed with team via `/grill-me`)
1. **Board & Cell Content (FR-019, C-003):** Radius-2 regular hexagonal board (19 cells) via `BoardBuilder.fromFactory(geometryFactory).withRegularShape(2)`. Each occupied cell holds a `MergeTile` value object implementing `IMergeable<MergeTile>` (positive power-of-two `value`), merged via the existing bounded-generic `tryMerge<T extends IMergeable<T>>`.
2. **6-Direction Slide & Single-Merge Rule (FR-019, FR-020):**
   - Sliding in any of the 6 `HexDirection`s partitions the board into ordered lines along that direction (from the leading edge backward) using `IMergeSlideGeometryStrategy<TCoord, TDirection>` (`HexMergeSlideGeometryStrategy`).
   - Within each line, tiles compact toward the leading edge. Two equal adjacent tiles merge into one tile of `2 × value` via `tryMerge`.
   - **Classic 2048 single-merge rule:** A tile produced by a merge cannot merge a second time in the same turn (e.g. `[2, 2, 4] → [4, 4]`, `[2, 2, 2, 2] → [4, 4]`).
   - A move is **valid** iff at least one tile changes position or merges; slides that produce no board change are rejected without spawning a tile or consuming history.
3. **Initial State & Seeded Spawn (FR-020, NFR-001):**
   - A new game starts with **2 random tiles** on distinct empty cells.
   - `HexaMergeTileSource` implements `IPieceSource<MergeTile>` using an injected `IRandom`, drawing `2` (90%) or `4` (10%) (probability configurable).
   - After every valid slide & merge, 1 new tile is drawn from `HexaMergeTileSource` and placed on an empty cell chosen via the injected `IRandom`.
4. **Endless Mode, Milestones & Defeat (FR-021, FR-024):**
   - Endless by default (`stopOnTarget: false`, `milestoneTarget: 2048`): reaching 2048 (and higher milestones 4096, 8192…) emits a `merge:milestone-reached` domain event to display a celebration banner + SFX while keeping `status = GameStatus.PLAYING`.
   - `stopOnTarget` is configurable in `HexaMergeRulesConfig` (OCP) in case a bounded-target mode is ever needed.
   - **Defeat (`GameStatus.LOST`):** Occurs when `!hasValidMoves(state)` (board has no empty cells and no adjacent pair of equal tiles in any of the 6 directions).
5. **Scoring (`HexaMergeScoringPolicy`, FR-022):** Returns `state.lastTurnMergeScore` — the exact sum of the merged tile values produced in that turn (e.g., `2+2 → 4` and `4+4 → 8` awards `12` points).
6. **1-Move Undo (FR-023, UC-003):** Configured via `UndoLimit.singleMove()` in `HexaMergeVariantFactory.createUndoLimit()`. Reuses `GameEngine` + `MoveHistory` + `UndoRedoUseCase`, restoring board, score, move count, milestone tracking, and `RandomSnapshot` atomically. UI exposes only Undo (no Redo button per `09-partida-marco.md`).
7. **Board Rendering & 6-Direction Input (P-14, `09-partida-marco.md`):**
   - Reuses `BoardPresenter` + `HexGridLayout` + `GameBoardView` + `NumericTileContentRenderer` via a lightweight `MergeTileVisualMapper`.
   - Supports **both** swipe gestures quantized into 60° sectors over the board (`resolveSwipeDirection`) **and** a 6-button hexagonal directional pad (`HexDirectionPad`) below the board alongside the Undo button.

### New and modified types

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `MergeTile` | Value Object (`IMergeable<MergeTile>`) | Domain | Immutable power-of-two numeric tile implementing `canMergeWith` and `mergeWith` for bounded-generic merging. |
| `MergeMove<TDirection>` | Value Object | Domain | Represents a player slide command in one of the grid's directions. |
| `MergeState<TCoord, TDirection>` | Entity / State | Domain | Immutable snapshot extending `BaseGameState<MergeTile>` with highest tile, unlocked milestones, and last-turn telemetry (merged/spawned coords, merge score). |
| `IMergeSlideGeometryStrategy<TCoord, TDirection>` | Strategy Interface | Domain | Computes ordered slide lines (from leading edge backward) for any grid geometry and direction. |
| `HexMergeSlideGeometryStrategy` | Strategy | Domain | Implements 6-direction line ordering on hexagonal boards using `ITopology<HexCoord, HexDirection>`. |
| `LineSlideResolverService` | Domain Service | Domain | Pure bounded-generic (`T extends IMergeable<T>`) line compaction and single-merge-per-turn resolver using `tryMerge`. |
| `HexaMergeTileSource` | Strategy (`IPieceSource<MergeTile>`) | Domain | Seeded random generator producing `MergeTile(2)` (90%) or `MergeTile(4)` (10%) from an injected `IRandom`. |
| `HexaMergeRules<TCoord, TDirection>` | Strategy (`IGameRules`) | Domain | Validates moves, slides and merges lines, spawns the next tile deterministically, emits domain events, and evaluates `PLAYING` / `LOST` (or `WON` if configured). |
| `HexaMergeScoringPolicy<TCoord, TDirection>` | Strategy (`IScoringPolicy`) | Domain | Computes turn score as the sum of values produced by merges in the turn (FR-022). |
| `HexaMergeProgressModel<TCoord, TDirection>` | Strategy (`IProgressModel`) | Domain | Endless high-score progress strategy tracking `bestScore` for `hexa-merge` (FR-024). |
| `HexaMergeVariantFactory` | Abstract Factory (`IGameVariantFactory`) | Domain | Builds the coherent Hexa Merge family (radius-2 shape, `HexTopology`, rules, scoring, tile source, `UndoLimit.singleMove()`, progress model). |
| `MergePlayViewDTO` | DTO | Application | Immutable presentation model combining `BoardViewDTO<NumericTileVisual>`, score, bestScore, highestTile, milestoneBanner, `canUndo`, and status. |
| `IMergeGamePlayController`, `IMergeGamePlayOutputPort` | Input/Output Ports | Application | Lean ISP-compliant contracts for Merge actions (`startGame`, `slide`, `undo`, `restart`, `exit`) and view updates. |
| `MergeTileVisualMapper` | Adapter (`ICellVisualMapper`) | Adapters | Maps `MergeTile` cells to `NumericTileVisual` using `createNumericTileVisual` for `BoardPresenter`. |
| `MergeEventSoundPolicy` | Strategy (`IGameEventSoundPolicy`) | Adapters | Maps Merge domain events (`merge:tiles-moved`, `merge:tiles-merged`, `merge:milestone-reached`) to standard SFX cues. |
| `MergePlayOutputStore` | Output Store | Adapters | Observable view store implementing `IMergeGamePlayOutputPort`. |
| `HexaMergeGameController` | Controller / Adapter | Adapters | Orchestrates `GameEngine`, `StartGameUseCase`, `ApplyMoveUseCase` (wrapped in `AudioFeedbackUseCaseDecorator`), `UndoRedoUseCase`, `RecordProgressUseCase`, and `BoardPresenter`. |
| `resolveSwipeDirection` | Pure UI Helper | Infrastructure | Maps a 2D swipe delta `(dx, dy)` above threshold to the nearest of the 6 `HexDirection` sectors (60° each). |
| `HexDirectionPad` | UI Component | Infrastructure | Accessible 6-direction hexagonal control pad + Undo button below the board. |
| `HexaMergePlayScreen` | Screen Component | Infrastructure | Full Merge gameplay screen reusing `MenuScreenShell`, `GameBoardView`, `NumericTileContentRenderer`, `PauseOverlay`, milestone banner, and swipe responder. |
| `CompositionRoot`, `App.tsx`, `gameTranslations.ts` | Wiring & i18n (existing) | Infrastructure | Registers `HexaMergeGameController`, `MergeEventSoundPolicy`, ES/EN strings, and routes `hexa-merge` from Home to `HexaMergePlayScreen`. |

## Clean Architecture
- **Dependency directions:** `infrastructure (HexaMergePlayScreen, HexDirectionPad, CompositionRoot)` → `adapters (HexaMergeGameController, MergeTileVisualMapper, MergeEventSoundPolicy, BoardPresenter)` → `application (IMergeGamePlayController, IMergeGamePlayOutputPort, ApplyMoveUseCase, UndoRedoUseCase, RecordProgressUseCase)` → `domain (GameEngine, MoveHistory, HexaMergeVariantFactory, HexaMergeRules, LineSlideResolverService, MergeTile, IMergeable)`. All arrows point strictly inwards.
- **Ports declared (application):** `IMergeGamePlayController`, `IMergeGamePlayOutputPort`, reusing `IProgressRepository`, `IBoardOutputPort`, `IGameAudioEventListener`, `ISoundEffectPlayer`.
- **Composition root:** Wired exclusively in `src/infrastructure/CompositionRoot.ts` and routed in `src/infrastructure/App.tsx`.

## SOLID
- **SRP:** `LineSlideResolverService` handles only single-line compaction and merging; `HexMergeSlideGeometryStrategy` handles only 6-direction line ordering; `HexaMergeTileSource` handles only seeded 2/4 generation; `HexaMergeScoringPolicy` handles only merge-sum scoring; `MergeTileVisualMapper` handles only domain-to-visual mapping; `HexaMergeGameController` coordinates use cases and presentation.
- **OCP:** Adding Hexa Merge requires **zero** edits to `GameEngine`, `HexBoard`, `Board`, `MoveHistory`, `ApplyMoveUseCase`, `StartGameUseCase`, `UndoRedoUseCase`, `RecordProgressUseCase`, `GameBoardView`, `BoardPresenter`, or `hexa-lines`. Audio is extended by registering `MergeEventSoundPolicy` in `CompositeGameEventSoundPolicy`.
- **LSP:** `HexaMergeRules`, `HexaMergeTileSource`, `HexaMergeScoringPolicy`, `HexaMergeProgressModel`, and `HexaMergeVariantFactory` fully honor their generic contracts without variant conditionals or unsupported-operation stubs.
- **ISP:** `IMergeGamePlayController` exposes only Merge operations (`slide`, `undo`, `restart`, `exit`) — no tray selection, piece placement, or 60° rotation methods.
- **DIP:** `HexaMergeRules` and `HexaMergeTileSource` depend on `IRandom`, `ITopology`, and `IMergeSlideGeometryStrategy`; `HexaMergeGameController` depends on `IUseCase`, `IProgressRepository`, and `IMergeGamePlayOutputPort`.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Abstract Factory | `IGameVariantFactory` → `HexaMergeVariantFactory` | Produces a coherent family of Merge strategies, radius-2 shape, topology, and 1-move undo limit. | Instantiating concrete classes inside controllers/use cases violates C-001 and DIP. |
| Strategy | `IGameRules` → `HexaMergeRules`; `IScoringPolicy` → `HexaMergeScoringPolicy`; `IPieceSource` → `HexaMergeTileSource`; `IMergeSlideGeometryStrategy` → `HexMergeSlideGeometryStrategy`; `IGameEventSoundPolicy` → `MergeEventSoundPolicy` | Isolates 6-direction line ordering, merge rules, scoring, and SFX behind generic interfaces. | Hardcoding hex-slide math or `if (gameId === 'hexa-merge')` inside `GameEngine` breaks OCP and geometry independence. |
| Memento | Originator → `GameEngine`; Memento → `MoveRecord`; Caretaker → `MoveHistory`; Policy → `UndoLimit.singleMove()` | Restores full immutable `MergeState` + `RandomSnapshot` for deterministic 1-move undo (FR-023). | Reversing merges and un-spawning tiles manually is impossible without losing prior positions and RNG state. |
| Bridge | Abstraction → `BoardPresenter`; Implementor → `HexGridLayout` + `MergeTileVisualMapper` + `NumericTileContentRenderer` | Reuses the single shared SVG board rendering pipeline without duplicating board layout code. | Writing a bespoke Merge SVG board duplicates hex geometry math and violates §2 ("un solo motor"). |
| Decorator (AOP) | Component → `ApplyMoveUseCase`; Decorator → `AudioFeedbackUseCaseDecorator` | Plays move/merge/milestone SFX from domain events without coupling rules to audio drivers. | Calling audio directly in `HexaMergeRules` violates Clean Architecture inward dependency rule. |

## Extensibility and infrastructure independence
- **To add a fifth variant or a rule variation:**
  - Changing the board radius (e.g. radius 3), spawn probability, or enabling `stopOnTarget: true` with a 4096 goal is pure configuration passed to `HexaMergeVariantFactory` — zero edits to `HexaMergeRules` or `GameEngine`.
  - Supporting a square-grid 2048 variant would only add a `SquareMergeSlideGeometryStrategy` implementing `IMergeSlideGeometryStrategy`, reusing `LineSlideResolverService` and `HexaMergeRules` untouched.
- **Files that will NOT change:** `src/domain/engine/*`, `src/domain/board/*`, `src/domain/topology/*`, `src/domain/rules/*`, `src/application/use-cases/*`, `src/infrastructure/board/*`, `src/domain/variants/hexa-lines/*`.
- **Infrastructure independence:** `IRandom` (`SeededRandom`), persistence (`IProgressRepository`), audio drivers, and React Native gesture/SVG components are all swappable without touching domain or application.

## Alternatives considered
1. **Using raw `number` as `TCell` instead of `MergeTile implements IMergeable<MergeTile>`:** Rejected because the brief (§3.1, C-003) explicitly calls for bounded generics (`TCell extends IMergeable<TCell>`) for Hexa Merge fusion, and `IMergeable<T>` / `tryMerge` already exist in `src/domain/rules/imergeable.ts`. Wrapping `number` in `MergeTile` enforces power-of-two invariants and makes `LineSlideResolverService` reusable for any `IMergeable<T>` cell type.
2. **Building a custom SVG board for Hexa Merge:** Rejected because `GameBoardView` + `BoardPresenter` + `NumericTileContentRenderer` (with the Stitch 09d palette) are already built and tested in `src/infrastructure/board/`. Reusing them directly proves the single-renderer architecture.
3. **Swipe-only controls:** Rejected because 60° diagonal swipes can be error-prone on some touchscreens and desktop web; pairing 60° swipe detection with an explicit 6-direction hex pad ensures both fluid gesture play and accessible precision.

## Test plan
| Spec element (flow / BR) | Test name (`should_…_when_…`) | Level |
| --- | --- | --- |
| C-003 (`IMergeable`) | `should_merge_equal_power_of_two_tiles_and_reject_unequal_tiles_when_try_merge_is_called` | Unit |
| FR-019 / FR-020 | `should_slide_all_tiles_to_leading_edge_and_merge_equal_neighbors_once_per_turn` | Unit |
| FR-020 (single-merge) | `should_not_chain_merge_newly_created_tile_when_line_is_2_2_4_or_2_2_2_2` | Unit |
| FR-019 (6 directions) | `should_slide_correctly_along_all_six_hex_directions_when_applied_on_radius_2_board` | Unit |
| FR-019 (invalid move) | `should_reject_slide_without_spawning_tile_when_board_does_not_change` | Unit |
| FR-020 / NFR-001 | `should_spawn_reproducible_2_or_4_tiles_when_same_seed_is_provided` | Unit |
| FR-022 (scoring) | `should_sum_values_of_all_merged_tiles_when_computing_turn_score` | Unit |
| FR-021 / FR-024 (milestone) | `should_emit_milestone_event_and_continue_playing_when_2048_is_reached_in_endless_mode` | Unit |
| FR-021 (defeat) | `should_transition_to_lost_when_board_is_full_and_no_adjacent_tiles_can_merge` | Unit |
| FR-023 / UC-003 (Memento) | `should_allow_undoing_exactly_one_move_and_restore_board_score_and_rng_when_undo_is_executed` | Integration |
| UC-002 + Audio AOP | `should_emit_merge_sound_events_through_audio_decorator_when_slide_resolves` | Integration |
| P-14 (swipe math) | `should_quantize_swipe_vectors_into_six_hex_directions_when_distance_exceeds_threshold` | Unit |
| UI (`HexaMergePlayScreen`) | `should_render_numeric_board_score_best_six_direction_pad_and_single_undo_control` | UI |

## Open questions for the team
- All gameplay, control, rendering, and progression questions were resolved during `/grill-me`.
- Once reviewed, please change `Status: PROPOSED` to `Status: APPROVED` in this file so implementation can proceed (Gate 1 → Tests first → Domain → Adapters → Infrastructure → Verification).

## Implementation notes
- Implemented Hexa Merge end-to-end across all four Clean Architecture layers without modifying any protected engine, board, topology, rules, use-case, shared board renderer, or `hexa-lines` files:
  - **Domain (`src/domain/variants/hexa-merge/`):** `MergeTile` (`IMergeable<MergeTile>`), `hexa-merge-types.ts`, `IMergeSlideGeometryStrategy`, `HexMergeSlideGeometryStrategy`, `LineSlideResolverService` (bounded generic `T extends IMergeable<T>` using `tryMerge`), `HexaMergeTileSource` (`IPieceSource<MergeTile>`), `HexaMergeRules`, `HexaMergeScoringPolicy`, `HexaMergeProgressModel`, `HexaMergeVariantFactory`, and `index.ts`.
  - **Application (`src/application/`):** `MergePlayViewDTO`, `NumericTileVisualDTO`, `IMergeGamePlayController` (5 methods, ISP-compliant), `IMergeGamePlayOutputPort`.
  - **Adapters (`src/adapters/`):** `MergeTileVisualMapper` (`ICellVisualMapper<MergeTile, NumericTileVisualDTO>`), `MergeEventSoundPolicy` (`IGameEventSoundPolicy`), `MergePlayOutputStore`, `HexaMergeGameController` (orchestrating `GameEngine`, `StartGameUseCase`, `ApplyMoveUseCase` wrapped in `AudioFeedbackUseCaseDecorator`, `UndoRedoUseCase`, `RecordProgressUseCase`, and `BoardPresenter`).
  - **Infrastructure (`src/infrastructure/`):** `mergeSwipeDirection.ts` (`resolveSwipeDirection`), `HexDirectionPad.tsx` (6-direction pad + single Undo button, no Redo), `HexaMergePlayScreen.tsx` (reusing `MenuScreenShell`, `GameBoardView`, `NumericTileContentRenderer`), ES/EN translations in `gameTranslations.ts`, wiring in `CompositionRoot.ts` and `App.tsx`.
- **Deviations from proposal and why:**
  - Defined `NumericTileVisualDTO` in `src/application/dtos/merge-gameplay.dto.ts` (structurally identical to `NumericTileVisual` in `src/infrastructure/board/renderers/NumericTileContentRenderer.tsx`) so `MergeTileVisualMapper` in `src/adapters/` never imports from `src/infrastructure/`, strictly obeying the Clean Architecture inward dependency rule while leaving `src/infrastructure/board/*` untouched.
  - Wired `HexaMergePlayScreen`'s `PanResponder` directly to the memoized `handleSlide` callback instead of a ref written during render to satisfy `react-hooks/refs`.

## Verification
- `npm run typecheck` (`tsc --noEmit`): passed (0 errors).
- `npm run lint` (`eslint .`): passed (0 errors; 1 pre-existing warning in untouched `HexaLinesGameController.ts`).
- `npm test` (`jest`): **61/61 test suites passed, 465/465 tests passed**, including:
  - `test/architecture/layer-boundaries.test.ts` (PASS)
  - `test/architecture/lsp-contracts.test.ts` (PASS)
  - `test/architecture/solid-architecture.test.ts` (PASS)
  - All 8 new Hexa Merge test suites (`merge-tile.test.ts`, `line-slide-resolver.test.ts`, `hex-merge-slide-geometry.test.ts`, `hexa-merge-rules.test.ts`, `hexa-merge-engine.integration.test.ts`, `hexa-merge-controller.test.ts`, `merge-swipe-direction.test.ts`, `hexa-merge-play-screen.test.tsx`).
- **Rule-break mutation check:** Temporarily changed `index += 2` to `index += 1` in `LineSlideResolverService.resolveLine` (breaking the single-merge-per-turn rule); `line-slide-resolver.test.ts` immediately failed on 3 tests for the exact expected reason, then restored `index += 2` and confirmed all 61 suites green.
- **Untouched core check (`git diff --name-only`):** Only barrel `index.ts` files, `App.tsx`, `CompositionRoot.ts`, and `gameTranslations.ts` were modified; zero changes to `src/domain/engine/*`, `src/domain/board/*`, `src/domain/topology/*`, `src/domain/rules/*`, `src/application/use-cases/*`, `src/infrastructure/board/*`, or `src/domain/variants/hexa-lines/*`.

## AI usage
- **Tool & model:** Antigravity (Google) — Gemini 4 Neon (Medium).
- **Prompts:** `"implementa @[docs/handoffs/hexa-merge.md] en esta rama"` (blocked at Gate 1 until human set `Status: APPROVED`), followed by `"listo empieza a implementar"`.
- **Output:** Complete TDD test suite (`test/_support/variants/hexa-merge/` + 8 test files) and Hexa Merge implementation across domain, application, adapters, and infrastructure.
- **Anomalies caught & fixed:** (1) Initial defeat fixture in `HexaMergeTestAPI` used a 3-coloring across all rows, so shifting row `r=0` right aligned its residues with adjacent rows `r=±1` and left a valid merge — fixed by using distinct powers `[16, 32, 64, 128]` on `r=0`; (2) ESLint caught `max-depth` (4 > 3) in `HexaMergeRules.applyMove` (fixed by extracting `appendLinePlacements`) and `react-hooks/refs` in `HexaMergePlayScreen` (fixed by passing memoized `handleSlide` directly to `PanResponder.create`); (3) Avoided an adapter→infrastructure layer violation by defining structurally compatible `NumericTileVisualDTO` in `application/dtos` instead of importing `NumericTileVisual` from `infrastructure/board`.
- **Lessons:** Respecting Gate 1 before touching `src/**` and checking `solid-architecture.test.ts` + `eslint.config.js` upfront prevented layer leaks, ISP violations, and variant conditionals.
