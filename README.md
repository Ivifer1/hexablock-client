# HexaBlock Suite — Client

[![CI](https://github.com/Ivifer1/hexablock-client/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ivifer1/hexablock-client/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-unit%20%7C%20architecture%20%7C%20integration%20%7C%20ui-blue)](#tests)
[![Release](https://img.shields.io/github/v/release/Ivifer1/hexablock-client?label=APK%20release)](https://github.com/Ivifer1/hexablock-client/releases)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

Cross-platform mobile application implementing the four required HexaBlock puzzle variants (**Hexa Lines**, **Hexa Fit**, **Hexa Sort**, **Hexa Merge**) — plus a fifth bonus roguelike variant (**Hexa Relic**) proving live extensibility — all running on a single generic, framework-independent game engine.

**Stack:** TypeScript · React Native · Expo · React Native SVG · Reanimated · Jest · ESLint

## Demo / Screenshots

| Home Selector | Hexa Lines | Hexa Merge | Hexa Sort | Hexa Fit |
| :---: | :---: | :---: | :---: | :---: |
| ![Home](docs/screenshots/home.png) | ![Hexa Lines](docs/screenshots/hexa-lines.png) | ![Hexa Merge](docs/screenshots/hexa-merge.png) | ![Hexa Sort](docs/screenshots/hexa-sort.png) | ![Hexa Fit](docs/screenshots/hexa-fit.png) |

## Architecture

The client follows Clean Architecture with four concentric layers. Dependencies point strictly inward: `infrastructure → adapters → application → domain`.

![Clean Architecture Layers](docs/diagrams/clean-architecture-layers.png)

[Open the detailed client Clean Architecture diagram (`clean client det`) in diagrams.net](https://app.diagrams.net/#G1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp#%7B%22pageId%22%3A%22B8x3WxQ0XSwW58EC4bN8%22%7D) · [Open all HexaBlock diagrams in diagrams.net](https://app.diagrams.net/#G1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp) · [View `.drawio` file on Google Drive](https://drive.google.com/file/d/1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp/view)

| Folder | Layer | Contains |
| --- | --- | --- |
| `src/domain` | Entities | Generic engine, board, topology, piece sources, rules, scoring, and all variant instantiations |
| `src/application` | Use Cases | Variant-agnostic use cases, AOP decorators, and input/output ports |
| `src/adapters` | Interface Adapters | Presenters, controllers, output stores, mappers, audio, i18n, and HTTP/storage adapters |
| `src/infrastructure` | Frameworks | React Native / Expo screens, SVG board views, AsyncStorage/SecureStore, and `CompositionRoot` |

The dependency rule is enforced automatically by ESLint (`no-restricted-imports` and `no-restricted-globals` in [eslint.config.js](eslint.config.js)) and pinned by [layer-boundaries.test.ts](test/architecture/layer-boundaries.test.ts) and [solid-architecture.test.ts](test/architecture/solid-architecture.test.ts) (including an acyclic import graph check).

- [Extensibility guide & live defense proof](docs/EXTENSIBILITY.md)
- [UI-decoupled architecture strategy](docs/plan_de_estrategia_de_arquitectura.md)
- [Screen specifications](docs/specs/screens/README.md)

## Generic Engine

All variants instantiate one shared, framework-independent domain engine under `src/domain/`:

- **[`Board<TCell, TCoord, TDirection>`](src/domain/board/board.ts) & [`HexBoard<TCell>`](src/domain/board/hex-board.ts):** immutable, geometry-agnostic board specialized for axial hexagonal coordinates `(q, r)` with configurable shapes (`IBoardShape`, `IBoardShapeModifier`), neighbor lookup, 3-axis line extraction (`Q`, `R`, `S`), and 60° rotations (`HexTopology`). Reused across every variant (`HexaLinesColor`, `FitCell`, `ColorStack`, `MergeTile`, `HexaRelicCell`).
- **[`IGameRules<TCell, TMove, TState>`](src/domain/rules/igame-rules.ts):** Strategy contract defining `isValidMove`, `applyMove`, `resolve`, `evaluateStatus`, and `hasValidMoves`.
- **[`GameEngine<TCell, TMove, TState>`](src/domain/engine/game-engine.ts) & [`TurnExecutionService`](src/domain/services/turn-execution.service.ts):** variant-agnostic turn orchestrator (`validate → apply → resolve → score → evaluate`) emitting immutable `MoveOutcome` events and supporting deterministic Undo/Redo with PRNG `RandomSnapshot` restoration.
- **[`IPieceSource<TPiece>`](src/domain/pieces/ipiece-source.ts):** interchangeable piece/tile supply (`RandomPieceSource` backed by `IRandom`/`SeededRandom`, `PredefinedPieceSource` for fixed level palettes, and variant-specific sources).
- **[`IScoringPolicy<TState>`](src/domain/rules/iscoring-policy.ts) & [`IProgressModel<TState>`](src/domain/rules/iprogress-model.ts):** interchangeable scoring policies (composable via `CompositeScoringPolicy`) and reusable generic progress models ([`EndlessScoreProgressModel`](src/domain/rules/endless-score-progress.model.ts) for endless high-score modes and [`LevelCompletionProgressModel`](src/domain/rules/level-completion-progress.model.ts) for goal/level/star modes, with declarative UI/navigation distinction in [`homeModeRegistrations.ts`](src/infrastructure/homeModeRegistrations.ts)).
- **[`IGameVariantFactory`](src/domain/rules/igame-variant-factory.ts):** Abstract Factory assembling a variant's coherent family of board shape, rules, scoring policy, piece source, undo policy, and progress model.

### Bounded Generics Rationale

Type constraints (`extends`) are applied only where generic algorithms require specific capabilities from the type parameter:

| Constraint | Where Used | Why It Was Chosen |
| --- | --- | --- |
| `T extends IMergeable<T>` | [`tryMerge`](src/domain/rules/imergeable.ts), [`LineSlideResolverService`](src/domain/variants/hexa-merge/line-slide-resolver.service.ts) | Lets generic slide-and-merge algorithms invoke `canMergeWith(other)` and `mergeWith(other)` polymorphically without knowing whether `T` is `MergeTile` or any future mergeable payload. |
| `TState extends BaseGameState<TCell>` | [`GameEngine`](src/domain/engine/game-engine.ts), [`TurnExecutionService`](src/domain/services/turn-execution.service.ts), [`IGameRules`](src/domain/rules/igame-rules.ts), [`IGameVariantFactory`](src/domain/rules/igame-variant-factory.ts) | Guarantees every variant's immutable state exposes `board`, `score`, `moveCount`, and `status`, enabling generic turn execution, history, and scoring while keeping variant-specific fields strongly typed. |
| `TCoord extends ICoord` | [`Board`](src/domain/board/board.ts), [`BoardBuilder`](src/domain/board/board-builder.ts), [`IBoardShapeModifier`](src/domain/topology/board-shape-modifier.ts), [`IGridGeometryFactory`](src/domain/topology/igrid-geometry-factory.ts) | Guarantees canonical `.key` serialization and structural `equals()` so board storage and modifiers work identically on hexagonal, triangular, or square grids. |

See [docs/EXTENSIBILITY.md](docs/EXTENSIBILITY.md) for the step-by-step guide to adding a new variant or rule variation without modifying the engine.

## Design Patterns

| Category | Pattern | Example | Purpose |
| --- | --- | --- | --- |
| Creational | **Abstract Factory** | [`IGameVariantFactory`](src/domain/rules/igame-variant-factory.ts) (`HexaLinesVariantFactory`, `HexaFitVariantFactory`, `HexaSortVariantFactory`, `HexaMergeVariantFactory`) | Produces the coherent family of board shape, rules, piece source, scoring policy, undo limit, and progress model per variant. |
| Creational | **Builder** | [`BoardBuilder`](src/domain/board/board-builder.ts), [`LevelBuilder`](src/domain/level/level-builder.ts), [`LinesPieceBuilder`](src/domain/variants/hexa-lines/lines-piece-builder.ts) | Assembles immutable boards, level definitions, and poly-hex pieces step by step. |
| Structural | **Decorator** | [`StandardUseCaseAspectPipeline`](src/application/aspects/use-case-aspect-pipeline.ts), [`FilteredBoardShape`](src/domain/topology/board-shape-modifier.ts) | Composes cross-cutting concerns (logging, timing, error handling, audio) around any `IUseCase` and carves board shapes dynamically. |
| Structural | **Composite** | [`CompositeScoringPolicy`](src/domain/powerups/composite-scoring-policy.ts), [`CompositeBoardShapeModifier`](src/domain/topology/board-shape-modifier.ts) | Chains multiple scoring modifiers and board shape transformations transparently. |
| Structural | **Adapter** | [`AsyncStorageKeyValueStore`](src/infrastructure/storage/AsyncStorageKeyValueStore.ts), [`ExpoAudioOutputDriver`](src/infrastructure/audio/ExpoAudioOutputDriver.ts), [`HttpProgressRepository`](src/adapters/http/HttpProgressRepository.ts) | Wraps Expo, AsyncStorage, Audio, and HTTP libraries behind application ports. |
| Structural | **Facade** | [`GameEngine`](src/domain/engine/game-engine.ts), [`AudioManager`](src/adapters/audio/AudioManager.ts) | Exposes a unified entrypoint over turn execution/history and SFX/music playback. |
| Structural | **Proxy** | [`SessionScopedKeyValueStorage`](src/adapters/persistence/SessionScopedKeyValueStorage.ts), [`HttpVariantLevelSource`](src/adapters/http/HttpVariantLevelSource.ts) | Persists account and `guest:` scopes cleanly without cross-account leakage, and loads remote levels with transparent local JSON fallback. |
| Behavioral | **Strategy** | [`IGameRules`](src/domain/rules/igame-rules.ts), [`IScoringPolicy`](src/domain/rules/iscoring-policy.ts), [`IProgressModel`](src/domain/rules/iprogress-model.ts) ([`EndlessScoreProgressModel`](src/domain/rules/endless-score-progress.model.ts), [`LevelCompletionProgressModel`](src/domain/rules/level-completion-progress.model.ts)), [`IOutcomeMetricsPolicy`](src/application/ports/IOutcomeMetricsPolicy.ts), [`ICellGeometryShapeStrategy`](src/infrastructure/board/ICellGeometryShapeStrategy.ts) | Swaps variant resolution rules, scoring, reusable progress models, UI metrics, and board cell geometry (Hex ↔ Circle in 1 line) without conditionals. |
| Behavioral | **Memento** | [`MoveHistory`](src/domain/engine/move-history.ts) & [`MoveRecord`](src/domain/engine/move-record.ts) | Snapshots immutable game state and `RandomSnapshot` for deterministic Undo/Redo (`UndoLimit.unlimited()` in Fit, `singleMove()` in Merge, `disabled()` in Lines). |
| Behavioral | **State** | [`ICellState<TCell>`](src/domain/board/cell-state.ts) (`EmptyCellState`, `OccupiedCellState`) | Encapsulates cell occupancy transitions without null-flag branching. |
| Behavioral | **Observer** | [`GamePlayOutputStore`](src/adapters/state/GamePlayOutputStore.ts), [`HomeOutputStore`](src/adapters/state/HomeOutputStore.ts) | Notifies subscribed UI screens whenever controller/presenter DTOs update. |

Abstract Factory and Strategy anchor the generic engine: [`GameEngine`](src/domain/engine/game-engine.ts) executes turns strictly through `IGameRules.isValidMove / applyMove / resolve / evaluateStatus`, while each variant factory supplies its matching strategies at composition time:

```ts
// Abstract Factory contract (src/domain/rules/igame-variant-factory.ts)
export interface IGameVariantFactory<
  TCell,
  TMove,
  TState extends BaseGameState<TCell>,
  TPiece,
  TCoord extends ICoord,
  TDirection,
> {
  createBoardShape(): IBoardShape<TCoord>;
  createTopology(): ITopology<TCoord, TDirection>;
  createRules(random?: IRandom): IGameRules<TCell, TMove, TState>;
  createScoringPolicy(): IScoringPolicy<TState>;
  createPieceSource(random?: IRandom): IPieceSource<TPiece>;
  createUndoLimit(): UndoLimit;
  createProgressModel(): IProgressModel<TState>;
}
```

```ts
// GoF Decorator AOP chain (src/application/aspects/use-case-aspect-pipeline.ts)
public decorate<TRequest, TResponse>(
  useCase: IUseCase<TRequest, TResponse>,
  operation: string,
): IUseCase<TRequest, TResponse> {
  const timed = new TimingUseCaseDecorator({ inner: useCase, clock: this.clock, logger: this.logger, operation });
  const logged = new LoggingUseCaseDecorator(timed, this.logger, operation);
  return this.errorReporter
    ? new ErrorHandlingUseCaseDecorator({ inner: logged, errorReporter: this.errorReporter, operation })
    : logged;
}
```

## SOLID Principles

| Principle | Example from the code | Why it applies |
| --- | --- | --- |
| **Single Responsibility (SRP)** | [`HexTopology`](src/domain/topology/hex-topology.ts), [`CompletedLinesDetectorService`](src/domain/variants/hexa-lines/completed-lines-detector.service.ts), [`GameBoardView`](src/infrastructure/board/GameBoardView.tsx), [`LocalProgressRepository`](src/adapters/persistence/LocalProgressRepository.ts) | Geometry, line-clear rules, SVG rendering, and persistence each have one reason to change (enforced by ESLint complexity/depth/lines gates and max-1-output-port AST checks). |
| **Open/Closed (OCP)** | [`ModeNavigationRegistry`](src/infrastructure/modeNavigationRegistry.ts), [`DEFAULT_HOME_MODE_REGISTRATIONS`](src/infrastructure/homeModeRegistrations.ts), [`EndlessScoreProgressModel`](src/domain/rules/endless-score-progress.model.ts) & [`LevelCompletionProgressModel`](src/domain/rules/level-completion-progress.model.ts) | Adding a 5th variant (`Hexa Relic`) or a new scoring/shape modifier requires creating new classes and registering them—zero edits to `GameEngine` or `App.tsx`, and variants share generic progress models instead of duplicating boilerplate. |
| **Liskov Substitution (LSP)** | [`lsp-contracts.test.ts`](test/architecture/lsp-contracts.test.ts), [`IGameRules`](src/domain/rules/igame-rules.ts), [`IProgressModel`](src/domain/rules/iprogress-model.ts) | Every variant rule set, piece source, progress model, and repository implementation honors its contract interchangeably with zero `not implemented` stubs or variant conditionals in `GameEngine`. |
| **Interface Segregation (ISP)** | [`IFitSessionController`](src/application/ports/IFitSessionController.ts), [`IFitMoveActionsController`](src/application/ports/IFitMoveActionsController.ts), [`IFitHistoryController`](src/application/ports/IFitHistoryController.ts) | Narrow ports (enforced `<= 6` members per interface in `solid-architecture.test.ts`); Hexa Lines never depends on undo/redo ports. |
| **Dependency Inversion (DIP)** | [`StartGameUseCase`](src/application/use-cases/start-game.use-case.ts) & [`RecordProgressUseCase`](src/application/use-cases/record-progress.use-case.ts) | Use cases depend exclusively on abstractions (`IProgressRepository`, `IRandom`, `ILoggerPort`, `IClockPort`); concrete adapters are wired only in [`CompositionRoot.ts`](src/infrastructure/CompositionRoot.ts). |

## Scoring & Progress Models

| Variant | Progress Model | Scoring Rule | Undo / Redo Policy |
| --- | --- | --- | --- |
| **Hexa Lines** | Endless High Score ([`EndlessScoreProgressModel`](src/domain/rules/endless-score-progress.model.ts)) | Cell placement + multi-axis line clear + streak/combo bonus | Disabled (`UndoLimit.disabled()`) |
| **Hexa Fit** | 15 Campaign Levels + 1–3 Stars ([`LevelCompletionProgressModel`](src/domain/rules/level-completion-progress.model.ts) with `evaluateFitStars`) | Completion bonus + move & time efficiency star thresholds | Unlimited (`UndoLimit.unlimited()`) |
| **Hexa Sort** | 10 Campaign Levels ([`LevelCompletionProgressModel`](src/domain/rules/level-completion-progress.model.ts)) | Cascade transfers + full-stack clear threshold bonus | Single move (`UndoLimit.singleMove()`, configurable via `UndoLimit`) |
| **Hexa Merge** | Endless High Score ([`EndlessScoreProgressModel`](src/domain/rules/endless-score-progress.model.ts)) | Merged tile values (powers of 2) + chain bonus | Single move (`UndoLimit.singleMove()`) |
| **Hexa Relic** *(bonus)* | Endless Run / Blind Progression ([`LevelCompletionProgressModel`](src/domain/rules/level-completion-progress.model.ts)) | Pattern base score × relic multipliers (`CompositeScoringPolicy`) | Disabled (`UndoLimit.disabled()`, round-based hand/discard economy) |

## Diagrams

Editable `.drawio` sources live in `docs/diagrams/`, and the full interactive suite (including the detailed `clean client det` view) can be opened directly in [diagrams.net](https://app.diagrams.net/#G1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp) or accessed via [Google Drive](https://drive.google.com/file/d/1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp/view).

### UML Class Diagram ([class-diagram.drawio](docs/diagrams/class-diagram.drawio))
![UML Class Diagram](docs/diagrams/class-diagram.png)

[Open the client UML class diagram in diagrams.net](https://app.diagrams.net/#G1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp#%7B%22pageId%22%3A%228MWiGKcQYq0UFS_Py1b0%22%7D)

### Clean Architecture Layers ([clean-architecture-layers.drawio](docs/diagrams/clean-architecture-layers.drawio))
![Clean Architecture Layers](docs/diagrams/clean-architecture-layers.png)

[Open the client Clean Architecture overview](https://app.diagrams.net/#G1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp#%7B%22pageId%22%3A%22OfmBv6n2R7HLJn6-EmVe%22%7D) · [Open the detailed view (`clean client det`) in diagrams.net](https://app.diagrams.net/#G1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp#%7B%22pageId%22%3A%22B8x3WxQ0XSwW58EC4bN8%22%7D)

### Extensibility Flow — Open/Closed Principle ([extensibility-flow.drawio](docs/diagrams/extensibility-flow.drawio))
![Extensibility Flow](docs/diagrams/extensibility-flow.png)

[Open the client extensibility diagram in diagrams.net](https://app.diagrams.net/#G1V1a9cmB5pPrEBrly6IPI1ek3htsnd_kp#%7B%22pageId%22%3A%22uAjGr5TOq5drc-DRig3R%22%7D)

## AOP

Cross-cutting concerns are implemented **without external AOP libraries** using SOLID **GoF Decorators** over the generic [`IUseCase<TRequest, TResponse>`](src/application/ports/IUseCase.ts) contract under `src/application/aspects/`:

- **[`LoggingUseCaseDecorator`](src/application/aspects/logging-use-case.decorator.ts):** logs structured start/success/error traces via `ILoggerPort`.
- **[`TimingUseCaseDecorator`](src/application/aspects/timing-use-case.decorator.ts):** measures execution duration using an injected `IClockPort`.
- **[`ErrorHandlingUseCaseDecorator`](src/application/aspects/error-handling-use-case.decorator.ts):** centralizes exception reporting via `IErrorReporterPort`.
- **[`AudioFeedbackUseCaseDecorator`](src/application/aspects/audio-feedback-use-case.decorator.ts):** translates domain events (`MoveOutcome`) into SFX triggers without coupling domain or use cases to audio.
- **[`AutoSaveUseCaseDecorator`](src/application/aspects/auto-save-use-case.decorator.ts):** hooks post-execution persistence cleanly outside business logic.

[`StandardUseCaseAspectPipeline`](src/application/aspects/use-case-aspect-pipeline.ts) composes `Timing → Logging → ErrorHandling` once and wraps generic use cases (`StartGameUseCase`, `ApplyMoveUseCase`, `UndoRedoUseCase`, `RecordProgressUseCase`, `LoadVariantLevelsUseCase`, `LoadLeaderboardUseCase`, `SubmitGameScoreUseCase`) uniformly across all game variants in [`CompositionRoot.ts`](src/infrastructure/CompositionRoot.ts).

## Getting Started

**Requirements:** Node.js 24, npm, and Expo Go (device), an Android emulator, iOS simulator, or browser.

```bash
npm ci
npm start          # Probes Render backend (falls back to local backend) and starts Expo
npm start -- --client  # 100% offline client-only mode
npm run web        # Launch directly on Web
npm run android    # Launch on Android emulator/device
```

### Backend Connection

The client defaults to `https://hexablock-backend.onrender.com` (`src/infrastructure/config/backend.json`). Override priority:

1. Injected `CompositionRootOptions.apiBaseUrl` (tests/composition).
2. `EXPO_PUBLIC_API_URL` (e.g. `http://localhost:3000` in `.env` for local backend; empty string disables network).
3. Shared Render default.

Never commit credentials or secrets to `.env` or `EXPO_PUBLIC_*` variables.

### Release APK

Signed Android APKs are built, verified (v1+v2+v3), and published automatically via [.github/workflows/release-apk.yml](.github/workflows/release-apk.yml) under [GitHub Releases](https://github.com/Ivifer1/hexablock-client/releases).

## Tests

```bash
npm test           # Startup checks + full Jest suite (unit, integration, architecture, UI)
npm run test:arch  # Clean Architecture, SOLID & LSP contract gates
npm run lint       # ESLint including layer dependency boundaries
npm run typecheck  # TypeScript strict check
```

Tests follow the AAA pattern and include generic engine tests backed by a fake cell type ([`FakeCell`](test/_support/fake-cell.ts)) proving complete variant independence. GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, typecheck, architecture checks, and all tests on every pull request.

## AI Usage

See [AI_USAGE.md](AI_USAGE.md) for the complete record of AI tools, task logs, anomalies caught, and critical evaluation.

## Contributing

Work on a feature branch and open a pull request to `main`. Commit messages must follow [Conventional Commits](https://www.conventionalcommits.org/) in English (e.g., `feat(hexa-sort): implement cascade transfer rule`). Direct pushes to `main` are blocked until CI passes.

## License

Licensed under the [MIT License](LICENSE).
