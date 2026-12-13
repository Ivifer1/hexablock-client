# Change record: feat/cell-shape-strategy

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Sebastian with Antigravity (Gemini 4 Neon)
Date: 2026-12-13

## Spec and traceability
- Use cases: UC-001 (board rendering across all variants), UC-005 (variant-agnostic infrastructure)
- Requirements: NFR-001 (Open/Closed extensibility), NFR-002 (Clean Architecture inward dependencies), C-003 (infrastructure is a detail)
- Business rules covered: Single-point visual geometry swap (Hexagon <-> Circle) across all 5 game variants without modifying `domain/`, `application/`, or `adapters/`

## Problem
Board cell rendering currently goes through two main paths plus two standalone components:
1. Path A (`HexaMerge`): `GameBoardView` uses `ICellShapeRenderer` (`PolygonCellShapeRenderer`), while `MergeBoardMotionOverlay` calls `buildRoundedPolygonPath` directly.
2. Path B (`HexaLines`, `HexaFit`, `HexaSort`, `HexaRelic`, trays, ghosts, previews): all delegate to 3 SVG primitives in `HexTileSvg.tsx` (`HexEmptyCellSvg`, `HexFilledTileSvg`, `HexPreviewTileSvg`) that hardcode `buildRoundedHexPath`.
3. Two standalone components: `RoguelikeGameScreen.tsx` (drag ghost `buildRoundedHexPath`) and `OnlineLevelMiniMap.tsx` (hardcoded `<Polygon>`).

Additionally, `BoardPresenter` in `src/adapters/board/BoardPresenter.ts` accepts the concrete `Board` class instead of the `IBoard` domain interface.

## Proposed design
Introduce a single unified GoF Strategy for cell geometric primitive rendering (`ICellGeometryShapeStrategy`) in `src/infrastructure/board/` with two implementations (`HexCellShapeStrategy` and `CircleCellShapeStrategy`), a `CircleCellShapeRenderer` implementing `ICellShapeRenderer`, and a React `CellShapeProvider` / `useCellShape()` context wired from one single configuration point in `CompositionRoot` / `App.tsx`.

| Type | Kind (class, interface, port, decorator…) | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `CellPrimitiveStyleProps` | Interface (DTO/Props) | Infrastructure | Describes geometry-independent SVG fill, stroke, opacity, testID, and press handler for any cell primitive. |
| `ICellGeometryShapeStrategy` | Interface (GoF Strategy) | Infrastructure | Renders a cell geometric SVG primitive from `(cx, cy, radius, styleProps)` and creates its paired `ICellShapeRenderer`. |
| `HexCellShapeStrategy` | Class (Concrete Strategy) | Infrastructure | Renders rounded pointy-top hexagon SVG primitives via `buildRoundedHexPath` and pairs with `PolygonCellShapeRenderer`. |
| `CircleCellShapeRenderer` | Class (Concrete Strategy) | Infrastructure | Implements `ICellShapeRenderer` by rendering circular `<Circle>` cells (`r = radius * 0.86`) with full surface/highlight/empty-dot support. |
| `CircleCellShapeStrategy` | Class (Concrete Strategy) | Infrastructure | Renders circular SVG primitives (`<Circle cx={cx} cy={cy} r={radius * 0.86} />`) and pairs with `CircleCellShapeRenderer`. |
| `CellShapeProvider` / `useCellShape` | React Context + Hook | Infrastructure | Distributes the single active `ICellGeometryShapeStrategy` from `CompositionRoot` / `App` to all board views, primitives, overlays, and minimaps. |
| `HexEmptyCellSvg`, `HexFilledTileSvg`, `HexPreviewTileSvg` | Components (Updated) | Infrastructure | Delegate primitive contour rendering to `useCellShape().renderPrimitive(...)` instead of calling `buildRoundedHexPath` directly. |
| `GameBoardView` | Component (Updated) | Infrastructure | Defaults `shapeRenderer` to `useCellShape().createShapeRenderer()` when no explicit `shapeRenderer` prop is passed. |
| `MergeBoardMotionOverlay` | Component (Updated) | Infrastructure | Renders moving/merged/spawned tile shapes via `useCellShape().renderPrimitive(...)`. |
| `RoguelikeGameScreen` | Component (Updated) | Infrastructure | Renders drag ghost tile contour via `useCellShape().renderPrimitive(...)`. |
| `OnlineLevelMiniMap` | Component (Updated) | Infrastructure | Renders minimap cell shapes via `useCellShape().renderPrimitive(...)` instead of hardcoded `<Polygon>`. |
| `CompositionRoot` | Composition Root (Updated) | Infrastructure | Owns the single `cellShapeStrategy` configuration entry (defaulting to `HexCellShapeStrategy`, swappable in 1 line to `CircleCellShapeStrategy`). |
| `BoardPresenter` | Adapter Class (Updated) | Adapters | Depends on domain `IBoard<TCell, TCoord, TDirection>` instead of concrete `Board<TCell, TCoord, TDirection>` (DIP). |

## Clean Architecture
- Dependency directions introduced:
  - `src/infrastructure/CompositionRoot.ts` -> `src/infrastructure/board/ICellGeometryShapeStrategy.ts` (same layer, inwards to abstraction)
  - `src/infrastructure/game/*`, `src/infrastructure/roguelike/*`, `src/infrastructure/online/*` -> `src/infrastructure/board/CellShapeContext.tsx` (same layer)
  - `src/adapters/board/BoardPresenter.ts` -> `src/domain/board/iboard.ts` (adapters -> domain abstraction)
- Zero changes to `src/domain/**` or `src/application/**`.
- Composition wiring lives exclusively in `CompositionRoot.ts` and `App.tsx` (`<CellShapeProvider strategy={root.cellShapeStrategy}>`).

## SOLID
- **SRP:** `HexCellShapeStrategy` and `CircleCellShapeStrategy` only know how to draw a geometric SVG primitive; styling resolution remains in `HexCellStyle.ts` / surface style resolvers; layout math remains in `BoardViewportMath.ts`.
- **OCP:** Adding a third visual shape (e.g. `DiamondCellShapeStrategy` or `SquareCellShapeStrategy`) only adds a new class implementing `ICellGeometryShapeStrategy` and swaps 1 line in `CompositionRoot`, without modifying any game screen, primitive, overlay, or inner layer.
- **LSP:** `HexCellShapeStrategy` and `CircleCellShapeStrategy` (and `PolygonCellShapeRenderer` / `CircleCellShapeRenderer`) are 100% interchangeable wherever `ICellGeometryShapeStrategy` / `ICellShapeRenderer` is expected.
- **ISP:** `ICellGeometryShapeStrategy` exposes only 3 focused members (`shapeId`, `renderPrimitive`, `createShapeRenderer`).
- **DIP:** All board views, primitives, overlays, and minimaps depend on `ICellGeometryShapeStrategy` / `ICellShapeRenderer` rather than concrete `<Path d={buildRoundedHexPath(...)}>` or `<Polygon>`; `BoardPresenter` depends on `IBoard` instead of concrete `Board`.

## Design patterns
| Pattern | Participants (role -> class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Strategy | Strategy: `ICellGeometryShapeStrategy` & `ICellShapeRenderer`; Concrete Strategies: `HexCellShapeStrategy`, `CircleCellShapeStrategy`, `PolygonCellShapeRenderer`, `CircleCellShapeRenderer`; Context: `GameBoardView`, `HexTileSvg` primitives, `MergeBoardMotionOverlay`, `RoguelikeGameScreen`, `OnlineLevelMiniMap` | Unifies cell geometry rendering across all 5 game variants so switching Hexagons <-> Circles requires 1 configuration line with zero changes to domain, application, or adapters. | Boolean flag `isCircle?: boolean` or `switch (shape)` across 14 components violates OCP, duplicates branching, and makes adding a third shape invasive. |
| Dependency Injection (React Context) | Provider: `CellShapeProvider` (wired from `CompositionRoot`); Consumers: `useCellShape()` | Avoids prop-drilling the strategy through 5+ screen/component hierarchies while keeping a single composition root injection point. | Module-level mutable global singleton breaks test isolation and makes parallel Hex/Circle assertions flaky. |

## Extensibility and infrastructure independence
- To add a new cell shape (e.g. rounded square or diamond), create: one new `ICellGeometryShapeStrategy` (+ `ICellShapeRenderer` if needed) under `src/infrastructure/board/` and select it in `CompositionRoot`.
- Files that would NOT change: everything in `src/domain/`, `src/application/`, `src/adapters/`, `HexTileSvg.tsx`, `GameBoardView.tsx`, `MergeBoardMotionOverlay.tsx`, `RoguelikeGameScreen.tsx`, `OnlineLevelMiniMap.tsx`.
- Infrastructure that can be swapped without touching domain/application: entire SVG cell shape rendering across all 5 games.

## Alternatives considered
- **Prop-drilling `shapeStrategy` through every screen and tray component:** Rejected because it bloats props across 15+ components and still requires touching screens if a new consumer is added.
- **Global mutable singleton `setActiveCellShape(...)`:** Rejected because it violates DI and harms test isolation.

## Test plan
| Spec element (flow / BR) | Test name (`should_..._when_...`) | Level (unit / integration / e2e / UI) |
| --- | --- | --- |
| Hex strategy primitive & renderer | `should_render_rounded_hex_paths_when_hex_cell_shape_strategy_is_active` | unit / UI |
| Circle strategy primitive & renderer | `should_render_circle_primitives_when_circle_cell_shape_strategy_is_active` | unit / UI |
| Single-point swap via `CellShapeProvider` | `should_switch_all_shared_tile_primitives_and_game_board_from_hex_to_circle_when_provider_strategy_changes` | unit / UI |
| Standalone consumers (`OnlineLevelMiniMap`) | `should_render_circles_in_online_level_minimap_when_circle_strategy_is_provided` | unit / UI |
| `CircleCellShapeRenderer` empty dot & highlights | `should_preserve_surface_style_highlights_and_empty_dot_when_using_circle_cell_shape_renderer` | unit / UI |
| `BoardPresenter` DIP (`IBoard`) | `should_present_board_through_iboard_abstraction_without_concrete_board_dependency` | unit |

## Open questions for the team
- Confirmed with user (2026-12-13): include `BoardPresenter` (`Board` -> `IBoard`) in this branch, keep `HexCellShapeStrategy` as default in `CompositionRoot` (1-line swap to `CircleCellShapeStrategy`), and branch from `dev`.

## Implementation notes
- Added `ICellGeometryShapeStrategy` (`src/infrastructure/board/ICellGeometryShapeStrategy.ts`), `HexCellShapeStrategy` (`HexCellShapeStrategy.tsx`), `CircleCellShapeRenderer` (`CircleCellShapeRenderer.tsx`), `CircleCellShapeStrategy` (`CircleCellShapeStrategy.tsx`), and `CellShapeProvider`/`useCellShape` (`CellShapeContext.tsx`).
- Made `PolygonCellShapeRenderer.resolveSurfaceStyle` public so `CircleCellShapeRenderer` composes the exact same surface, highlight, and visual-override rules without duplication.
- Wired `GameBoardView`, `HexTileSvg` (`HexEmptyCellSvg`, `HexFilledTileSvg`, `HexPreviewTileSvg`), `MergeBoardMotionOverlay`, `RoguelikeGameScreen` (drag ghost), and `OnlineLevelMiniMap` to consume `useCellShape()`.
- Wired `cellShapeStrategy` as a single configuration entry in `CompositionRoot` (defaulting to `new HexCellShapeStrategy()`, swappable in 1 line to `new CircleCellShapeStrategy()`) and wrapped the app tree with `<CellShapeProvider strategy={compositionRoot.cellShapeStrategy}>` in `App.tsx`.
- Refactored `BoardPresenter` (`src/adapters/board/BoardPresenter.ts`) to depend on `IBoard<TCell, TCoord, TDirection>` instead of concrete `Board`.

## Verification
- `npx --no-install jest test/infrastructure/board/cell-shape-strategy.test.tsx test/infrastructure/board/game-board-view.test.tsx test/adapters/board/board-presenter.test.ts` — 3/3 suites, 15/15 tests passing.
- `npm run check:solid` (`eslint .`, `tsc --noEmit`, `jest test/architecture`) — 0 errors, all architecture/SOLID/LSP tests passing.

## AI usage
- Tool & model: Antigravity (Gemini 4 Neon).
- Prompt: Implement Priority 3 (single-point Hex <-> Circle cell geometry rendering Strategy across all 5 games + `BoardPresenter` DIP to `IBoard`), following the repository harness, SOLID, Clean Architecture, and AI Usage documentation.
- Result: Created `ICellGeometryShapeStrategy`, `HexCellShapeStrategy`, `CircleCellShapeStrategy`, `CircleCellShapeRenderer`, `CellShapeContext`, wired all 5 game rendering paths + 2 standalone consumers from `CompositionRoot`/`App.tsx`, updated `BoardPresenter` to `IBoard`, and added unit/UI tests.
- Catches: Initial test assertion checked `board-cell-empty-dot-0,0` on an occupied center cell in `BoardRendererMother.hexViewRadius2()`; updated to assert absence on occupied `0,0` and presence on empty `0,1`.
