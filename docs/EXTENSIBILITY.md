# Extensibility Guide — HexaBlock Suite

This document proves that the HexaBlock generic engine satisfies the **Open/Closed Principle (OCP)**: new game variants and rule variations are added by creating new classes and configuration, **without modifying the generic engine, board, topology, use cases, or existing variants**.

> **Live proof already in the repository:** `Hexa Relic` (`src/domain/variants/hexa-relic/`) was added as a roguelike variant implementing `IGameVariantFactory` on top of `GameEngine<TCell, TMove, TState>` and `HexBoard<TCell>` without modifying `GameEngine`, `Board`, `HexBoard`, `TurnExecutionService`, or any other variant.

---

## 1. Variability Matrix Across Variants

Every variant is a type-safe instantiation of the same generic engine (`GameEngine<TCell, TMove, TState>`), parameterized by its own cell payload (`TCell`), move contract (`TMove`), and immutable state (`TState extends BaseGameState<TCell>`):

| Variant | `TCell` | Board Shape (`IBoardShape`) | `TMove` | Resolution Rule (`IGameRules.resolve`) | Piece Source (`IPieceSource`) | End Condition | Progress Model (`IProgressModel`) | Undo (`UndoLimit`) |
|---|---|---|---|---|---|---|---|---|
| **Hexa Lines** | `HexaLinesColor` | Regular hex radius 4 (61 cells) via `HexGeometryFactory` | `LinesMove<HexCoord>` | Clear completed lines on 3 axes (`CompletedLinesDetectorService`) | `QuotaLinesPieceSource` (seeded `IRandom` over 12 poly-hexes) | No tray piece fits (`LOST`) | `EndlessScoreProgressModel` (high score) | `UndoLimit.disabled()` |
| **Hexa Merge** | `MergeTile` (`implements IMergeable<MergeTile>`) | Regular hex radius 2 (19 cells) | `MergeMove<HexDirection>` | Slide + merge along axis (`LineSlideResolverService` with `T extends IMergeable<T>`) | `HexaMergeTileSource` (seeded `IRandom`) | Target reached (`WON`) / no merges or empty cells (`LOST`) | `EndlessScoreProgressModel` (high score) | `UndoLimit.singleMove()` (configurable) |
| **Hexa Sort** | `ColorStack` | Level-defined hex shape (`HexaSortLevelConfig`) | `SortMove<HexCoord>` | Adjacent top-color cascade & stack clear (`CascadeResolverService`) | `HexaSortPieceSource` / `PredefinedPieceSource` | Target stacks cleared (`WON`) / board full (`LOST`) | `LevelCompletionProgressModel` (levels) | `UndoLimit.singleMove()` (configurable) |
| **Hexa Fit** | `FitCell` (`pieceId` + color) | Per-level irregular hex silhouette (`BoardShape.fromCoords`, 15 JSON levels) | `FitMove` (anchor + 60° rotation) | Place / lift / rotate poly-hex piece without overlap | `PredefinedPieceSource<FitPiece>` | All cells covered (`WON`) | `LevelCompletionProgressModel` (levels + 0–3 stars via `evaluateFitStars`) | `UndoLimit.unlimited()` |
| **Hexa Relic** *(5th variant, implemented)* | `HexaRelicCell` | Dynamic shapes per blind + `BlockedCellsBoardModifier` | `HexaRelicMove` | Detect hex patterns (`detectBestRelicPattern` in `pattern-detector.service.ts`), apply relics/power-ups & transition to `SHOP` in `resolve()` | `HexaRelicTileSource` (seeded `IRandom`) | Clear blind target (`SHOP` phase) / hands exhausted (`LOST`) | `LevelCompletionProgressModel` (cumulative run score + blind completion) | `UndoLimit.disabled()` |
| **Hexa Fill** *(example new variant)* | `FillColor` | Regular or custom hex shape (`IBoardShape<HexCoord>`) | `FillMove` (`{ coord, color }`) | Flood-fill / adjacency constraint check | `PredefinedPieceSource<FillColor>` or color palette | Board legally painted (`WON`) / out of moves (`LOST`) | `LevelCompletionProgressModel` (levels + 0–3 stars) | `UndoLimit.unlimited()` |

---

## 2. Step-by-Step: Adding a New Variant (e.g., Hexa Fill)

To add a brand-new variant such as **Hexa Fill** (painting hex cells under adjacency/move constraints), follow these steps.

### A. Files to CREATE (New Code Only)

#### 1. Domain Layer (`src/domain/variants/hexa-fill/`)
Zero dependencies on React, React Native, Expo, HTTP, or storage.

| File | Responsibility / Contract Implemented |
|---|---|
| `hexa-fill-types.ts` | Defines `FillColor` (`TCell`), `FillMove` (`TMove`), and `FillState extends BaseGameState<FillColor, HexCoord, HexDirection>` (`TState`). |
| `hexa-fill-rules.ts` | `HexaFillRules implements IGameRules<FillColor, FillMove, FillState>` — implements `isValidMove`, `applyMove`, `resolve`, `evaluateStatus`, and `hasValidMoves`. |
| `hexa-fill-scoring.policy.ts` | `HexaFillScoringPolicy implements IScoringPolicy<FillState>` — pure scoring & star calculation for `TurnScoreContext<FillState>`. |
| `hexa-fill-levels.ts` | Level definitions (`BoardShape.fromCoords(...)` or `HexGeometryFactory.createRegularShape(radius)`) + `PredefinedPieceSource` if levels have fixed palettes. |
| `hexa-fill-variant.factory.ts` | `HexaFillVariantFactory implements IGameVariantFactory<FillColor, FillMove, FillState, FillColor, HexCoord, HexDirection>` — GoF Abstract Factory assembling shape, topology, rules, scoring, piece source, undo limit, and reusing `LevelCompletionProgressModel` (or `EndlessScoreProgressModel` for endless modes) directly with zero boilerplate. |
| `index.ts` | Public barrel export for the variant. |

#### 2. Adapters & Infrastructure Layer (UI Wiring)
| File | Responsibility |
|---|---|
| `src/adapters/presentation/HexaFillViewMapper.ts` | Maps `FillState` to `BoardViewDTO` / HUD DTOs without leaking domain entities to React. |
| `src/infrastructure/mode-icons/FillIcon.tsx` | Vector mode icon exported from `src/infrastructure/mode-icons/catalog.ts`. |
| `src/infrastructure/home-previews/previewSources.ts` | Adds the SVG preview constant for the Home carousel. |
| `src/infrastructure/i18n/homeTranslations.ts` | Adds `game.fill.name`, `game.fill.short_name`, and `game.fill.desc` keys. |
| `test/domain/hexa-fill.test.ts` | AAA unit tests (`should_[result]_when_[condition]`) running `GameEngine` directly with `HexaFillVariantFactory` and `SeededRandom`. |

### B. Minimal Registration Edits (Infrastructure Wiring Only — 0 Core/Engine Edits)

Adding a new variant requires **0 edits in the generic engine, domain core, or application use cases**. Only the outer **infrastructure composition & catalog registries** receive one registration entry each:
1. `src/infrastructure/homeModeRegistrations.ts` — append one `GameModeRegistration` object to `DEFAULT_HOME_MODE_REGISTRATIONS`.
2. `src/infrastructure/CompositionRoot.ts` — bind the new `HexaFillVariantFactory` and controller/presenter in the composition root (and wrap its use cases via `aspectPipeline`).
3. `src/infrastructure/App.tsx` — register the variant in `ModeNavigationRegistry` and add its renderer entry to `playScreenRenderers` (using an open `PlayScreenKey` without modifying any closed union).
4. Optional UI asset/copy registries (when adding a dedicated screen/icon/preview): `src/infrastructure/mode-icons/catalog.ts`, `src/infrastructure/home-previews/previewSources.ts`, and `src/infrastructure/i18n/homeTranslations.ts`.

### C. Files NOT Modified (Zero Engine Changes)

Adding a new variant requires **zero edits** to any of the following core files:

- **Generic Board & Topology:**
  - `src/domain/board/board.ts` (`Board<TCell, TCoord, TDirection>`)
  - `src/domain/board/hex-board.ts` (`HexBoard<TCell>`)
  - `src/domain/board/board-cell.ts` & `src/domain/board/cell-state.ts`
  - `src/domain/board/board-builder.ts` (`BoardBuilder`)
  - `src/domain/topology/hex-coord.ts`, `hex-direction.ts`, `hex-topology.ts`, `board-shape.ts`, `board-shape-modifier.ts`
- **Generic Engine & Turn Pipeline:**
  - `src/domain/engine/game-engine.ts` (`GameEngine<TCell, TMove, TState>`)
  - `src/domain/services/turn-execution.service.ts` (`TurnExecutionService<TCell, TMove, TState>`)
  - `src/domain/engine/move-history.ts`, `move-record.ts`, `move-outcome.ts`, `undo-limit.ts`
- **Generic Contracts & Piece Sources:**
  - `src/domain/rules/igame-rules.ts`, `iscoring-policy.ts`, `iprogress-model.ts`, `endless-score-progress.model.ts`, `level-completion-progress.model.ts`, `igame-variant-factory.ts`, `imergeable.ts`
  - `src/domain/pieces/ipiece-source.ts`, `random-piece-source.ts`, `predefined-piece-source.ts`
- **Generic Use Cases & AOP Decorators:**
  - `src/application/use-cases/start-game.use-case.ts`
  - `src/application/use-cases/apply-move.use-case.ts`
  - `src/application/use-cases/undo-redo.use-case.ts`
  - `src/application/use-cases/record-progress.use-case.ts`
  - `src/application/aspects/` (`LoggingUseCaseDecorator`, `TimingUseCaseDecorator`, `ErrorHandlingUseCaseDecorator`, `AutoSaveUseCaseDecorator`, `AudioFeedbackUseCaseDecorator`)
- **All Other Variants:**
  - `src/domain/variants/hexa-lines/`
  - `src/domain/variants/hexa-merge/`
  - `src/domain/variants/hexa-sort/`
  - `src/domain/variants/hexa-relic/`

---

## 3. Live Defense Guide: Small Rule Variations Without Touching the Engine

During the defense, the jury may ask for a small rule variation. Below is the exact extension point in the codebase for each scenario — **no `if` branches in `GameEngine` or existing rules**.

### Scenario 1: New Board Size or Custom Board Shape (e.g., radius 5 or board with holes)
- **Where it goes (configuration / Decorator):**
  - **Radius change:** Pass `boardRadius: 5` to `HexaLinesVariantFactoryConfig` (`src/domain/variants/hexa-lines/hexa-lines-variant.factory.ts`) or `HexaMergeVariantFactory` — `HexGeometryFactory.createRegularShape(radius)` builds the new `BoardShape`.
  - **Irregular shape / holes:** Compose an `IBoardShapeModifier<TCoord>` from `src/domain/topology/board-shape-modifier.ts` — for example `CarveHolesShapeModifier` or `CompositeBoardShapeModifier` — which wraps any `IBoardShape<TCoord>` inside `FilteredBoardShape<TCoord>` without modifying `Board` or `HexBoard`.
- **Engine files touched:** None.

### Scenario 2: New Scoring Policy or Bonus Multiplier (e.g., 2x combo bonus or streak multiplier)
- **Where it goes (Strategy or Decorator):**
  - **New scoring formula:** Create a new class implementing `IScoringPolicy<TState>` (`src/domain/rules/iscoring-policy.ts`) and inject it via the variant factory (`createScoringPolicy()`).
  - **Additive / multiplicative bonus on top of existing scoring:** Wrap the existing `IScoringPolicy<TState>` in `CompositeScoringPolicy<TState>` (`src/domain/powerups/composite-scoring-policy.ts`) with a new `IScoringModifier<TState>` (`src/domain/powerups/iscoring-modifier.ts`).
- **Engine files touched:** None (`GameEngine` and `TurnExecutionService` depend solely on `IScoringPolicy<TState>`).

### Scenario 3: New Piece Shape (e.g., a 5-cell hex star or custom poly-hex)
- **Where it goes (Builder / Factory):**
  - Define the new piece using `LinesPieceBuilder.create<HexCoord>()` (`src/domain/variants/hexa-lines/lines-piece-builder.ts`) and supply a custom `IPieceCatalogFactory<HexCoord>` (`src/domain/variants/hexa-lines/ipiece-catalog-factory.ts`) or pass `catalog` in `HexaLinesVariantFactoryConfig`.
  - `HexLinesGeometryStrategy.rotatePiece()` (`src/domain/variants/hexa-lines/hex-lines-geometry.strategy.ts`) automatically rotates any arbitrary `HexCoord[]` offsets in 60° steps via `HexTopology.rotate()`.
- **Engine files touched:** None.

### Scenario 4: Changing Undo Policy or Deterministic Testing Seed
- **Where it goes (Configuration):**
  - Return `UndoLimit.unlimited()`, `UndoLimit.of(3)`, or `UndoLimit.disabled()` from `IGameVariantFactory.createUndoLimit()`.
  - Inject `new SeededRandom(seed)` (`src/domain/random/seeded-random.ts`) into `GameEngineConfig.random` and the piece source; `GameEngine` automatically snapshots/restores PRNG state across `undo()` / `redo()` via `RandomSnapshot`.
- **Engine files touched:** None.
