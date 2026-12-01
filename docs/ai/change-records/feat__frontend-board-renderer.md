# Change record: feat/frontend-board-renderer

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Leonardo Ibarra with Antigravity (Gemini 4 Neon)
Date: 2026-11-29

## Spec and traceability
- Use cases: UC-001 (start game), UC-002 (apply move), UC-003 (undo/redo) — shared visual board projection and rendering
- Requirements: TAB-01, TAB-03, TAB-04, SUI-09 (from `docs/specs/screens/09-partida-marco.md`), C-001, C-002 (shared geometry-agnostic board rendering)
- Business rules covered: Single shared board renderer across all variants; adapts to regular hex radius 4 (61 cells), radius 2 (19 cells), arbitrary Fit shapes, and non-hexagonal grids (e.g., triangular or square) without modifying core UI or presenters.

## Problem
The domain engine (`Board<TCell, TCoord, TDirection>`, `HexBoard<TCell>`, `GameEngine`) and application use cases are implemented, but there is no shared board projection or UI rendering layer yet (only `TemporaryMatchScreen` exists). To start implementing the first playable game screen while honoring OCP and Clean Architecture, we need a shared board renderer that is completely decoupled from both the concrete grid geometry (hexagon vs. triangle/square) and the concrete game variant's cell content (`Color`, `PieceId`, `ColorStack`, `number`).

## Proposed design
Introduce a geometry-agnostic board projection pipeline in `application` and `adapters`, paired with a pluggable SVG board renderer in `infrastructure`, separating **what is rendered** (board state, highlights, variant cell content) from **how coordinates map to 2D space** (grid layout) and **how cell contours are drawn** (polygon shape renderer).

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `Point2D`, `BoardBounds`, `CellState`, `CellHighlightState`, `BoardCellViewDTO<TCellVisual>`, `BoardViewDTO<TCellVisual>` | Value Objects / DTOs | Application (`src/application/value-objects/board-view.dto.ts`) | Framework-free, geometry-agnostic view models describing projected cell polygons, bounds, open `cellState` (ready for cell State pattern), highlights, and opaque cell visuals. |
| `IBoardOutputPort<TCellVisual>` | Output Port (interface) | Application (`src/application/ports/output/IBoardOutputPort.ts`) | Declares the intent to publish an updated `BoardViewDTO` to any UI subscriber. |
| `IBoardGridLayout<TCoord>` | Interface (Bridge Implementor / Strategy) | Adapters (`src/adapters/board/IBoardGridLayout.ts`) | Maps domain coordinates to 2D centers, polygon vertices, bounding boxes, and performs inverse point-to-coordinate hit-testing for any grid geometry. |
| `HexGridLayout` | Class (Concrete Implementor) | Adapters (`src/adapters/board/HexGridLayout.ts`) | Implements `IBoardGridLayout<HexCoord>` for pointy-top and flat-top hexagonal grids using axial coordinates and cube/axial rounding. |
| `ICellVisualMapper<TCell, TCellVisual>` | Interface (Strategy) | Adapters (`src/adapters/board/ICellVisualMapper.ts`) | Translates a variant's domain cell content `TCell` (and future `ICellState`) into a presentation-friendly `TCellVisual` and `CellState` payload. |
| `BoardPresenter<TCell, TCoord, TDirection, TCellVisual>` | Class (Bridge Abstraction / Presenter) | Adapters (`src/adapters/board/BoardPresenter.ts`) | Projects any immutable `Board<TCell, TCoord, TDirection>` plus optional highlights into a `BoardViewDTO` using `IBoardGridLayout` and `ICellVisualMapper`, publishing via `IBoardOutputPort`. |
| `BoardOutputStore<TCellVisual>` | Class (Adapter / Observable Store) | Adapters (`src/adapters/state/BoardOutputStore.ts`) | Implements `IBoardOutputPort<TCellVisual>` over `ObservableViewStore` for reactive UI subscriptions. |
| `BoardViewportMath` | Pure functions | Infrastructure (`src/infrastructure/board/BoardViewportMath.ts`) | Computes centered SVG `viewBox`, uniform scale, and screen-to-board coordinate transforms for any `BoardBounds` and container size. |
| `ICellShapeRenderer` | Interface (Strategy) | Infrastructure (`src/infrastructure/board/ICellShapeRenderer.ts`) | Renders the SVG contour/surface of a single `BoardCellViewDTO` from its generic `vertices`, `cellState`, and `highlight`. |
| `PolygonCellShapeRenderer` | Class (Strategy) | Infrastructure (`src/infrastructure/board/PolygonCellShapeRenderer.ts`) | Default geometry-agnostic cell shape renderer that draws any polygon (hex, triangle, square) with optional rounded corners via generic quadratic Bézier path math. |
| `ICellContentRenderer<TCellVisual>` | Interface (Strategy) | Infrastructure (`src/infrastructure/board/ICellContentRenderer.ts`) | Renders variant-specific visual content inside a cell's SVG group (color fill, piece id, color stack, number tile) without modifying `BoardCellView` or `GameBoardView`. |
| `DefaultCellContentRenderer` | Class (Strategy) | Infrastructure (`src/infrastructure/board/DefaultCellContentRenderer.ts`) | Minimal fallback content renderer for occupied cells when no variant-specific renderer is supplied. |
| `BoardCellView<TCellVisual>` | React Native SVG component | Infrastructure (`src/infrastructure/board/BoardCellView.tsx`) | Dedicated visual component for a single logical cell (`BoardCellViewDTO`), delegating shape and content rendering to `ICellShapeRenderer` and `ICellContentRenderer` and forwarding tap intents. |
| `GameBoardView<TCellVisual>` | React Native component | Infrastructure (`src/infrastructure/board/GameBoardView.tsx`) | Shared dumb SVG board component that fits any `BoardViewDTO` to the viewport and renders a `BoardCellView` per cell, plus optional background/foreground overlays. |
| `CellVisualSurface` | Structural contract | Infrastructure (`src/infrastructure/board/PolygonCellShapeRenderer.tsx`) | Optional `fill`/`stroke`/`strokeWidth`/`opacity` a variant's `cell.visual` may carry so the shape renderer paints per-cell colors without knowing the variant. |
| `IBoardOverlayRenderer<TCellVisual>` | Interface (Strategy) | Infrastructure (`src/infrastructure/board/IBoardOverlayRenderer.ts`) | Renders optional SVG layers in board space behind or above the cells (silhouettes, piece connectors). |
| `BoardSurfaceCard` | React Native component | Infrastructure (`src/infrastructure/board/BoardSurfaceCard.tsx`) | Themed 2D Flat card around the board with optional header (dot, title, badge), matching Stitch 09a-09d. |
| `SolidTileContentRenderer` | Class (Strategy) | Infrastructure (`src/infrastructure/board/renderers/`) | Center pip on occupied solid tiles (Lines look, Stitch 09a). |
| `NumericTileContentRenderer` + `NUMERIC_TILE_PALETTE` | Class (Strategy) + palette | Infrastructure (`src/infrastructure/board/renderers/`) | Centered value label with power-of-2 color scale (Merge look, Stitch 09d). |
| `StackedTileContentRenderer` | Class (Strategy) | Infrastructure (`src/infrastructure/board/renderers/`) | Offset polygon layers plus count badge (Sort look, Stitch 09c). |
| `ConnectedPieceOverlayRenderer` | Class (Strategy) | Infrastructure (`src/infrastructure/board/renderers/`) | Links and center nodes between adjacent cells of the same `pieceId` (Fit look, Stitch 09b). |

## Clean Architecture
- **Dependency directions (all inwards):**
  - `infrastructure/board/*` → `application/value-objects/board-view.dto`, `infrastructure/theme`
  - `adapters/board/*` → `application/value-objects/board-view.dto`, `application/ports/output/IBoardOutputPort`, `domain/board`, `domain/topology`
  - `adapters/state/BoardOutputStore` → `application/ports/output/IBoardOutputPort`, `application/value-objects/board-view.dto`
  - `application/**` imports zero adapters, zero infrastructure, and zero React/RN/SVG packages.
  - `adapters/**` imports zero infrastructure and zero React/RN/SVG packages (all layout math and presentation are 100% pure TypeScript testable in Node).
- **Ports declared and adapters:**
  - Port: `IBoardOutputPort<TCellVisual>` (`src/application/ports/output/IBoardOutputPort.ts`)
  - Adapter: `BoardOutputStore<TCellVisual>` (`src/adapters/state/BoardOutputStore.ts`)
- **Wiring:** Concrete layouts (`HexGridLayout`), mappers, shape renderers (`PolygonCellShapeRenderer`), and content renderers will be assembled in `CompositionRoot.ts` (and exported cleanly for variant screens).

## SOLID
- **SRP:** `HexGridLayout` only handles 2D hex math and hit-testing; `BoardPresenter` only projects `Board` → `BoardViewDTO`; `BoardViewportMath` only handles viewport fitting; `PolygonCellShapeRenderer` only renders cell outlines; `GameBoardView` only orchestrates SVG layout and touch forwarding.
- **OCP:** Adding a triangular or square board only requires a new `IBoardGridLayout<TCoord>` implementation (e.g., `TriangleGridLayout`) with zero changes to `BoardPresenter`, `BoardViewDTO`, `PolygonCellShapeRenderer`, or `GameBoardView`. Adding a new game variant's visuals only requires a new `ICellVisualMapper` + `ICellContentRenderer`. `CellHighlightState` is an open string union (`(string & {})`).
- **LSP:** Any `IBoardGridLayout<TCoord>` (hex, triangle, square) can replace `HexGridLayout` in `BoardPresenter` while preserving valid bounds, non-empty vertex polygons, and consistent `pointToCoord` inverse mapping.
- **ISP:** Geometry math (`IBoardGridLayout`), domain-to-visual mapping (`ICellVisualMapper`), cell outline drawing (`ICellShapeRenderer`), and interior cell drawing (`ICellContentRenderer`) are segregated into small single-purpose interfaces instead of one monolithic `IBoardRenderer`.
- **DIP:** `BoardPresenter` depends on `IBoardGridLayout`, `ICellVisualMapper`, and `IBoardOutputPort` abstractions; `GameBoardView` depends on `BoardViewDTO`, `ICellShapeRenderer`, and `ICellContentRenderer` abstractions rather than concrete hexagonal or variant classes.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| **Bridge** | Abstraction → `BoardPresenter` & `GameBoardView`; Implementor → `IBoardGridLayout<TCoord>`; Concrete Implementor → `HexGridLayout` (future: `TriangleGridLayout`, `SquareGridLayout`). | Decouples two independent axes of change: *board presentation / variant visuals* and *grid geometry*. Prevents combinatorial explosion (`HexLinesBoard`, `TriangleLinesBoard`, `HexMergeBoard`, …). | Embedding axial hex math directly inside `GameBoardView` or `BoardPresenter` would hardcode hexagons into the shared UI and require duplicating the entire board component for non-hexagonal grids. |
| **Strategy** | Context → `GameBoardView` & `BoardPresenter`; Strategies → `ICellShapeRenderer` (`PolygonCellShapeRenderer`), `ICellContentRenderer` (`DefaultCellContentRenderer`, `SolidTile`, `NumericTile`, `StackedTile`), `IBoardOverlayRenderer` (`ConnectedPieceOverlayRenderer`), `ICellVisualMapper`. | Allows swapping cell contour style (sharp vs. rounded polygon) and variant cell contents (color, stack, number, piece id) without `switch(variant)` conditionals. | Passing `variantId` and branching with `switch` inside `GameBoardView` violates OCP and `.agents/rules` UI directives. |

## Extensibility and infrastructure independence
- **To add a triangular or square board:** Implement `IBoardGridLayout<TriangleCoord>` (e.g., `TriangleGridLayout` returning 3 vertices per cell with up/down parity). `BoardPresenter`, `BoardViewDTO`, `PolygonCellShapeRenderer`, and `GameBoardView` work out of the box.
- **To add a fifth variant's visuals:** Implement `ICellVisualMapper<NewCell, NewVisual>` and `ICellContentRenderer<NewVisual>` and register them in `CompositionRoot`.
- **Files that would NOT change:** `BoardPresenter.ts`, `board-view.dto.ts`, `IBoardOutputPort.ts`, `BoardOutputStore.ts`, `PolygonCellShapeRenderer.ts`, `BoardViewportMath.ts`, `GameBoardView.tsx`.
- **Infrastructure that can be swapped:** Replacing `react-native-svg` with Skia or Canvas only replaces `src/infrastructure/board/*`; `application` and `adapters/board` remain untouched.

## Alternatives considered
1. **Hardcoded SVG hex paths inside `GameBoardView`:** Rejected — violates the non-hexagonal extensibility requirement and mixes math with React Native rendering.
2. **Returning raw `HexCoord` directly to `GameBoardView` and injecting `IBoardGridLayout` into the React component:** Rejected — pushes layout projection work into the UI layer and couples the React component to `TCoord` generics; pre-projecting `vertices` and `bounds` in `BoardPresenter` keeps `GameBoardView` completely dumb and testable.
3. **Using `SvgXml` string concatenation (like `HexShowcaseFrame`) instead of `react-native-svg` primitives (`<Svg>`, `<G>`, `<Path>`/`<Polygon>`):** Rejected for the interactive board — native SVG elements support per-cell `onPress`, accessibility labels, smooth highlight updates, and composable `ICellContentRenderer` ReactNode children cleanly.

## Test plan
| Spec element (flow / BR) | Test name (`should_..._when_...`) | Level |
| --- | --- | --- |
| Hex axial-to-pixel & vertices | `should_project_six_vertices_around_origin_when_laying_out_hex_center_cell` | unit (`test/adapters/board/hex-grid-layout.test.ts`) |
| Hex orientation variability | `should_rotate_vertex_angles_when_switching_between_pointy_and_flat_top` | unit (`test/adapters/board/hex-grid-layout.test.ts`) |
| Hex hit-testing | `should_resolve_exact_hex_coord_when_point_falls_inside_valid_cell` | unit (`test/adapters/board/hex-grid-layout.test.ts`) |
| Hex hit-testing out of bounds | `should_return_undefined_when_point_falls_outside_board_shape` | unit (`test/adapters/board/hex-grid-layout.test.ts`) |
| Board shapes (radius 2, radius 4, arbitrary) | `should_compute_positive_bounding_box_when_given_radius_2_radius_4_or_arbitrary_shape` | unit (`test/adapters/board/hex-grid-layout.test.ts`) |
| Geometry-agnostic presenter (LSP / Bridge) | `should_project_triangular_board_without_hex_assumptions_when_using_custom_grid_layout` | unit (`test/adapters/board/board-presenter.test.ts`) |
| Highlight & visual mapping | `should_publish_mapped_visuals_and_highlights_when_presenting_board` | unit (`test/adapters/board/board-presenter.test.ts`) |
| Viewport fitting & inverse transform | `should_center_board_and_invert_screen_points_accurately_when_viewport_aspect_differs` | unit (`test/infrastructure/board/board-viewport-math.test.ts`) |
| Shared SVG board rendering | `should_render_all_cells_and_forward_cell_press_when_given_board_view_dto` | UI (`test/infrastructure/board/game-board-view.test.tsx`) |
| Pluggable shape & content strategies | `should_delegate_cell_shape_and_content_rendering_to_injected_strategies` | UI (`test/infrastructure/board/game-board-view.test.tsx`) |
| Empty-cell center dot | `should_render_empty_center_dot_only_on_empty_cells_by_default` | UI (`game-board-view.test.tsx`) |
| Per-cell colors and line glow | `should_apply_per_cell_visual_surface_colors_and_line_glow_highlight` | UI (`game-board-view.test.tsx`) |
| Background/foreground overlays | `should_render_background_and_foreground_svg_overlays_when_provided` | UI (`game-board-view.test.tsx`) |
| Board card with header | `should_render_board_surface_card_with_optional_header_and_board_child` | UI (`game-board-view.test.tsx`) |
| Solid pip only when occupied | `should_render_solid_tile_center_pip_only_for_occupied_cells` | UI (`test/infrastructure/board/board-content-renderers.test.tsx`) |
| Numeric palette and labels | `should_render_numeric_tiles_with_power_of_two_palette_and_centered_labels` | UI (`board-content-renderers.test.tsx`) |
| Stack layers capped plus badge | `should_render_stacked_polygon_layers_capped_at_max_visible_and_count_badge` | UI (`board-content-renderers.test.tsx`) |
| Piece connectors | `should_connect_adjacent_cells_of_same_piece_and_skip_non_adjacent_cells` | UI (`board-content-renderers.test.tsx`) |

## Open questions for the team
1. **Hex orientation default:** Should `HexGridLayout` default to `'pointy-top'` (matching standard Hexa Lines / Hexa Merge boards and `HexShowcaseFrame`) with `'flat-top'` supported via constructor option?
2. **Cell corner style:** Should `PolygonCellShapeRenderer` support a `cornerRadiusRatio` (e.g. `0.14`) so polygons (hexagons, triangles, squares) render with soft rounded corners by default?

## Implementation notes
- Implemented framework-free board view models (`Point2D`, `BoardBounds`, `CellState`, `CellHighlightState`, `BoardCellViewDTO`, `BoardViewDTO`) and `IBoardOutputPort` in `src/application/`.
- Implemented `IBoardGridLayout<TCoord>`, `HexGridLayout` (supporting `'pointy-top'` and `'flat-top'` orientations with axial rounding hit-testing), `ICellVisualMapper`, `IdentityCellVisualMapper`, `BoardPresenter`, and `BoardOutputStore` in `src/adapters/`.
- Implemented `BoardViewportMath` (aspect-preserving `viewBox`, inverse screen-to-board transforms, and generic rounded-polygon SVG path builder), `ICellShapeRenderer`, `PolygonCellShapeRenderer`, `ICellContentRenderer`, `DefaultCellContentRenderer`, `BoardCellView`, and `GameBoardView` in `src/infrastructure/board/`.
- Added `cellState: CellState` (open string union) on `BoardCellViewDTO` so the teammate's upcoming cell State pattern plugs cleanly via `ICellVisualMapper` without touching UI components.
- Visual pass aligned with Stitch screens 09a-09d (2D Flat): `PolygonCellShapeRenderer` now draws an empty-cell center dot, reads optional per-cell `CellVisualSurface` colors, supports a `line-glow` highlight and uses a 1.5px stroke; `GameBoardView` accepts `backgroundOverlay`/`foregroundOverlay`; `BoardSurfaceCard` frames the board.
- Added four injectable renderers (`SolidTile`, `NumericTile`, `StackedTile`, `ConnectedPieceOverlay`) under `src/infrastructure/board/renderers/`, with no mode conditionals.
- Not wired into `TemporaryMatchScreen`/`App.tsx` yet by team decision, so the board is not visible in the app; it is covered by unit/UI tests only.

## Verification
- `npm run lint` (`eslint .`): 0 errors, 0 warnings.
- `npm run typecheck` (`tsc --noEmit`): 0 errors.
- `npm run test:arch` (`jest test/architecture`): 3/3 suites passed (61/61 tests — `layer-boundaries`, `solid-architecture`, `lsp-contracts`).
- `npm test` (`jest`): 42/42 suites passed (372/372 tests, after merging origin/dev), including the new board suites (`hex-grid-layout.test.ts`, `board-presenter.test.ts`, `board-viewport-math.test.ts`, `game-board-view.test.tsx`, `board-content-renderers.test.tsx`) proving hexagonal and triangular projection and the four variant renderers.

## AI usage
- Tool/model: Antigravity (Gemini 4 Neon).
- Prompts: Reviewed 1.5 variability dimensions against engine core; discussed decoupling cell logic, cell State pattern, and geometric rendering (hexagons vs. triangles/squares); designed and implemented the shared geometry-agnostic board renderer (`BoardCellView`, `GameBoardView`, `IBoardGridLayout`, `HexGridLayout`, `BoardPresenter`).
- Team modifications / decisions: Human aligned on keeping `Board<TCell>` generic, separating `BoardCellView` as the visual counterpart of a logical cell, adding an open `cellState` field for the teammate's State pattern, and approved the change record before implementation.
- Second pass (2D Flat visuals, 2026-11-29): Antigravity (Claude Sonnet 5.5) inspected the Stitch 09a-09d mockups and implemented the shape-painting upgrades, overlays, `BoardSurfaceCard` and the four content renderers in two gated steps, pushing after step 1 as the team requested. Team decision: keep the board out of the app wiring for now.
