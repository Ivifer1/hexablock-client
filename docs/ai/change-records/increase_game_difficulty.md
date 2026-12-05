# Change record: increase_game_difficulty

Status: PROPOSED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Leonardo Ibarra with Antigravity (Gemini 4 Neon)
Date: 2026-12-05

## Spec and traceability
- Use cases: UC-001 (Start a game), UC-002 (Apply a move)
- Requirements: FR-003, FR-006, FR-014, FR-015, FR-016, FR-017, FR-018, NFR-001, NFR-002, C-001, C-002, C-004, C-005, C-006
- Business rules covered: BR-001-1, BR-001-2, BR-001-3, BR-002-3, BR-002-4, BR-002-5, BR-002-7

## Problem
Both **Hexa Sort** (especially early levels 1–4) and **Hexa Lines** feel too easy during gameplay.
In Hexa Sort, all 10 levels use the full 19-cell board without holes, share a fixed 10-tile clear threshold, and start levels 1–3 with an empty board, only 3–4 colors, and at most 2 segments per stack.
In Hexa Lines, `RandomPieceSource` draws uniformly from a 15-piece catalog throughout the entire session, so small bailout pieces (1–3 cells) keep appearing at the same rate on a 61-cell board and awkward shapes are rare.

## Proposed design
Increase difficulty in both variants purely through variant-specific strategies and level/catalog configuration, without modifying `GameEngine`, `LinesRules`, `CascadeResolverService`, or any generic engine contract:

1. **Hexa Sort (3 levers):**
   - **Progressive board holes (`boardCells`):** Configure connected custom shapes (radius-2 board minus 1–5 strategic holes) across levels 2–10 using the existing `HexaSortLevelConfig.boardCells` and `BoardBuilder.withCustomShape`. Level 1 stays at 19 cells (0 holes); levels 2–10 progress from 18 cells down to 14 cells.
   - **Progressive clear threshold (`clearThreshold`):** Add optional `clearThreshold?: number` to `HexaSortLevelConfig` and required `clearThreshold: number` to `SortState` (defaulting to `HEXA_SORT_CLEAR_THRESHOLD = 10`). Levels scale from `10` (L1–L2) up to `15` (L10). `HexaSortVariantFactory` passes it to `HexaSortRules` and `SortState`; `HexaSortGameController` reads `state.clearThreshold` so the UI rule hint updates automatically.
   - **Harder early & late level parameters:** Start with 4 colors in L1–L2, 5 in L3–L4, 6 in L5–L10; introduce pre-placed mixed `initialStacks` from level 1 onward (never colliding with holes); increase `maxSegmentsPerStack` to `3` from L1 and `4` in L8–L10; increase `clearedStacks` goals (`4` to `12`). Note: top-color-only clearing (`popTopRun()`) is already implemented in `CascadeResolverService`.

2. **Hexa Lines (2 levers):**
   - **Awkward 4- and 5-cell polyhex shapes:** Expand `HEX_LINES_PIECE_SPECS` in `HexLinesPieceCatalogFactory` from 15 to 25 validated pieces (all within FR-003's 1–5 cell limit), adding 10 awkward shapes in fixed orientations (3-way tridents/Y-shapes, open C-rings wrapping an empty cell, asymmetric T-shapes, long hooks, forks, and wide staircases).
   - **Progressive hard-piece tray quota (`QuotaLinesPieceSource`):** Add a new deterministic `IPieceSource<LinesPiece<TCoord>>` strategy that generates pieces in trays of `traySize` (default 3), guaranteeing a configurable minimum number of hard pieces (5-cell pieces) per tray as trays advance, while shuffling slot order via the injected `IRandom`:
     - Trays 1–3: at least 1 hard (5-cell) piece per tray.
     - Trays 4–7: at least 2 hard (5-cell) pieces per tray.
     - Trays 8+: at least 2 hard (5-cell) pieces + remaining slot drawn from challenging pieces (`>= 4` cells).

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `IBoardShapeModifier<TCoord>` (new) | interface (Strategy) | domain | Geometry- and variant-agnostic contract transforming an `IBoardShape<TCoord>` into a new immutable `IBoardShape<TCoord>`. |
| `FilteredBoardShape<TCoord>` (new) | class (Decorator) | domain | Immutable generic `IBoardShape<TCoord>` decorator retaining coordinates accepted by a predicate (enforcing non-empty board invariant). |
| `CarveHolesShapeModifier<TCoord>` (new) | class (Strategy) | domain | Generic map modifier carving hole coordinates from any `IBoardShape<TCoord>` across any variant or grid geometry. |
| `CompositeBoardShapeModifier<TCoord>` (new) | class (Composite) | domain | Applies an ordered pipeline of `IBoardShapeModifier<TCoord>` instances to a base shape. |
| `BoardBuilder` / `HexBoardBuilder` (updated) | class (Builder) | domain | Adds fluent `withShapeModifier(...)` / `withShapeModifiers(...)` support before `build()`. |
| `HexaSortLevelConfig` (updated) | interface | domain | Adds optional per-level `clearThreshold` and `shapeModifiers` alongside existing `boardCells`, `colors`, `initialStacks`, and height bounds. |
| `SortState` (updated) | interface | domain | Exposes active `clearThreshold` on immutable gameplay state so presentation reads the level's exact threshold. |
| `HEXA_SORT_LEVELS` (updated) | config data | domain | Defines 10 progressive Hexa Sort levels with board holes, rising `clearThreshold` (10→15), earlier `initialStacks`, more colors, and higher segment counts. |
| `HexaSortVariantFactory` (updated) | class (Abstract Factory) | domain | Wires `level.clearThreshold` into `HexaSortRules` and `createInitialState`. |
| `HexaSortGameController` (updated) | class (Controller) | adapters | Publishes `state.clearThreshold` instead of the static `HEXA_SORT_CLEAR_THRESHOLD` constant. |
| `HexLinesPieceCatalogFactory` (updated) | class (Factory) | domain | Builds the expanded 25-piece hexagonal catalog including 10 awkward 4- and 5-cell polyhex shapes. |
| `QuotaLinesPieceSource<TCoord>` (new) | class (Strategy) | domain | Implements `IPieceSource<LinesPiece<TCoord>>` with deterministic per-tray hard-piece quotas that escalate across trays. |
| `HexaLinesVariantFactory` (updated) | class (Abstract Factory) | domain | Instantiates `QuotaLinesPieceSource` by default in `createPieceSource` while keeping catalog and strategy injection open. |

## Clean Architecture
- Dependency directions introduced:
  - `adapters/presentation/HexaSortGameController` → `domain/variants/hexa-sort/SortState` (inwards, existing direction).
  - `domain/variants/hexa-lines/HexaLinesVariantFactory` → `domain/variants/hexa-lines/QuotaLinesPieceSource` → `domain/pieces/IPieceSource` & `domain/random/IRandom` (all inside domain).
- No outer layer imports, no React/Expo/I/O/non-deterministic calls in domain.
- Composition root: no changes required; `HexaSortVariantFactory` and `HexaLinesVariantFactory` remain the single wiring points for each variant.

## SOLID
- **SRP:** `QuotaLinesPieceSource` has one responsibility—enforcing deterministic per-tray difficulty quotas—separate from piece construction (`HexLinesPieceCatalogFactory`) and turn rules (`LinesRules`).
- **OCP:** Adding progressive tray quotas to Hexa Lines adds a new `IPieceSource` implementation (`QuotaLinesPieceSource`) without modifying `GameEngine`, `LinesRules`, or `RandomPieceSource`. Adding board holes and per-level thresholds to Hexa Sort uses existing `IBoardShape` and `HexaSortRulesConfig.clearThreshold` extension points without modifying `GameEngine` or `CascadeResolverService`.
- **LSP:** `QuotaLinesPieceSource<TCoord>` fulfills the full `IPieceSource<LinesPiece<TCoord>>` contract (`hasNext()` always true for non-empty catalog, deterministic `next()` using `IRandom`) and is drop-in substitutable anywhere `RandomPieceSource` is used.
- **DIP:** `LinesRules` continues to depend only on `IPieceSource<LinesPiece<TCoord>>`, and `QuotaLinesPieceSource` depends on `IRandom` abstraction rather than `Math.random`.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Strategy | Strategy: `IPieceSource<TPiece>`, ConcreteStrategy: `QuotaLinesPieceSource<TCoord>`, Context: `LinesRules` | Escalates tray difficulty across turns in Hexa Lines without adding branch logic or tray-counter state to `LinesRules` or `GameEngine`. | Adding `if (moveCount > ...)` inside `LinesRules.refillTrayIfEmpty` would violate OCP/SRP and couple generic `LinesRules` to one difficulty curve. |
| Abstract Factory | AbstractFactory: `IGameVariantFactory`, ConcreteFactories: `HexaLinesVariantFactory`, `HexaSortVariantFactory` | Selects the coherent difficulty-aware piece source (`QuotaLinesPieceSource`) and per-level `clearThreshold` / custom `BoardShape` for each variant. | Constructing rules/sources ad hoc in controllers would leak domain assembly into the adapters layer. |

## Extensibility and infrastructure independence
- To add a new Lines difficulty curve (e.g. "Zen mode" or "Extreme mode"), create a new `IPieceSource<LinesPiece<TCoord>>` or pass custom `TrayQuotaStage[]` config into `QuotaLinesPieceSource` / `HexaLinesVariantFactory`.
- To add more Hexa Sort levels (e.g. L11–L20) with different hole patterns or thresholds, only append entries to `HEXA_SORT_LEVELS` (or load them from backend JSON via `HttpVariantLevelSource`).
- Files that would NOT change: `GameEngine`, `HexBoard`, `LinesRules`, `CascadeResolverService`, `HexaSortRules`, `HexaSortPieceSource`, `HexaSortPlayScreen`, `HexaLinesPlayScreen`.
- Infrastructure independence: randomness stays behind `IRandom` (`SeededRandom`), UI stays decoupled via `SortPlayViewDTO.clearThreshold` and `IBoardShape`.

## Alternatives considered
1. **Modify `LinesRules` to track tray count and filter pieces directly:** Rejected because it violates OCP and SRP; `LinesRules` is geometry-agnostic and should not own piece distribution policies.
2. **Add 2 new colors to `HexaSortColor` (7–8 total):** Deferred as an open question because `HexaSortColor` is shared with `sort-level.mapper.ts` (backend 6-tone contract) and UI theme color maps; starting with 4→5→6 colors plus holes, higher `clearThreshold`, and 3–4 segments already raises difficulty substantially without breaking backend palette compatibility.
3. **Shrink Hexa Lines board radius from 4 to 3:** Rejected because `FR-003` explicitly requires a radius-4 hexagonal board (61 cells) and pieces of 1 to 5 cells.

## Test plan
| Spec element (flow / BR) | Test name (`should_…_when_…`) | Level |
| --- | --- | --- |
| FR-014, FR-016, FR-018, BR-001-3 | `should_provide_ten_progressive_sort_levels_with_holes_rising_thresholds_and_valid_initial_stacks` | unit |
| FR-016, BR-002-7 | `should_require_level_clear_threshold_before_clearing_top_run_when_level_threshold_exceeds_ten` | unit |
| FR-014, BR-001-3 | `should_reject_placement_on_board_hole_when_level_defines_custom_board_cells` | unit |
| FR-016 (adapter) | `should_publish_level_specific_clear_threshold_in_sort_view_dto` | integration |
| FR-003 | `should_build_expanded_25_piece_hex_catalog_with_all_pieces_between_1_and_5_cells` | unit |
| FR-006, NFR-001 | `should_enforce_escalating_hard_piece_quota_per_tray_deterministically_when_using_quota_source` | unit |
| FR-006, NFR-001 | `should_produce_identical_tray_sequence_for_same_seed_in_quota_lines_piece_source` | unit |
| FR-003, FR-006 | `should_wire_quota_piece_source_in_hexa_lines_variant_factory_without_changing_engine` | unit |

## Open questions for the team
1. **Hexa Sort colors:** Should we stay with the 6 existing colors (`4 → 5 → 6` across levels 1–10) to remain aligned with `hexablock-backend` and theme tokens, or also add 1–2 new colors (7–8 total)?
2. **Hexa Sort Level 1:** Should Level 1 keep an empty board (only harder via 4 colors + `maxSegmentsPerStack: 3` + goal 4) or already include 2 pre-placed mixed stacks?
3. **Hexa Lines quota curve:** Are the default stages (`trays 1–3: min 1 hard 5-cell`, `trays 4–7: min 2 hard 5-cell`, `trays 8+: min 2 hard 5-cell + 3rd slot >= 4 cells`) the right difficulty ramp, or do you want it even steeper/gentler?

## Implementation notes
- **Generic Map Modifiers (`src/domain/topology/board-shape-modifier.ts` & `BoardBuilder`):**
  - Introduced `IBoardShapeModifier<TCoord>`, `FilteredBoardShape<TCoord>` (Decorator), `CarveHolesShapeModifier<TCoord>` (Strategy), and `CompositeBoardShapeModifier<TCoord>` (Composite), all constrained only by `TCoord extends ICoord` so they work on hexagonal, triangular, or square grids and across any game variant.
  - Added `withShapeModifier(...)` and `withShapeModifiers(...)` to `BoardBuilder` and `HexBoardBuilder`.
  - Replaced the Sort-specific `radius2WithoutHoles` helper in `hexa-sort-levels.ts` with `CarveHolesShapeModifier<HexCoord>` and wired optional `shapeModifiers` into `HexaSortVariantFactory` (keeping `HexaLinesVariantFactory` unmodified regarding map modifiers for now).
- **Hexa Sort:**
  - Added optional `clearThreshold?: number` and `shapeModifiers?: readonly IBoardShapeModifier<HexCoord>[]` to `HexaSortLevelConfig` and required `clearThreshold: number` to `SortState`.
  - Updated all 10 levels in `hexa-sort-levels.ts` with progressive `CarveHolesShapeModifier` holes (19 → 14 cells), progressive `clearThreshold` (10 → 15), 4 → 5 → 6 colors, `maxSegmentsPerStack` 3 → 4, higher `clearedStacks` goals (4 → 12), and pre-placed mixed `initialStacks` from L1 onward.
  - Updated `HexaSortVariantFactory` to reuse `this.createBoardShape()` in `createInitialState` and forward `clearThreshold`; updated `HexaSortGameController` to publish `state.clearThreshold`.
- **Hexa Lines:**
  - Expanded `HEX_LINES_PIECE_SPECS` from 15 to 25 pieces with 10 awkward 4- and 5-cell polyhex shapes.
  - Added `QuotaLinesPieceSource<TCoord>` (`IPieceSource<LinesPiece<TCoord>>`) with deterministic tray batching, Fisher-Yates shuffling via `IRandom`, and escalating stages (`trays 1–3: min 1 hard`, `trays 4–7: min 2 hard`, `trays 8+: min 2 hard + filler >= 4 cells`), wired in `HexaLinesVariantFactory`.

## Verification
- `npm run typecheck`: PASS (`tsc --noEmit`, 0 errors).
- `npm run lint`: PASS (`eslint .`, 0 errors; 3 pre-existing warnings in untouched lines).
- `npm test`: PASS (**69/69 suites, 514/514 tests**, including `board-shape-modifier.test.ts`, architecture boundary, SOLID, and LSP contract tests).

## AI usage
- Tool / Model: Antigravity (Gemini 4 Neon).
- Prompt summary: User asked to increase difficulty in Hexa Sort (progressive board holes, taller stack clear thresholds, harder early levels with more colors/segments/initial stacks) and Hexa Lines (more awkward shapes + escalating minimum hard-piece quota per tray).
- Output & modifications: Produced design proposal, tests, and domain/adapter implementation; adjusted `hook-5-a` hex adjacency and aligned Level 1 goal expectations in `hexa-sort-controller.test.ts` and `sort-backend-alignment.test.ts`.
- Lesson: Existing `IBoardShape` (`boardCells`), `HexaSortRulesConfig.clearThreshold`, and `IPieceSource` Strategy abstractions allowed raising difficulty in both variants without touching `GameEngine`, `LinesRules`, `CascadeResolverService`, or UI screens.
