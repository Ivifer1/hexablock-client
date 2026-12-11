# HexaBlock Suite — Client

<!-- Badges: CI, coverage, license, release -->

Mobile app with four hex-grid puzzle variants (Hexa Lines, Hexa Fit, Hexa Sort, Hexa Merge) built on a single generic engine.

> Work in progress. Sections below are placeholders to be completed as the project evolves.

## Architecture

Clean Architecture with four layers. Source code dependencies only point inwards:

```
src/infrastructure  →  src/adapters  →  src/application  →  src/domain
```

| Folder | Layer | Contains |
|---|---|---|
| `src/domain` | Entities | Generic engine, board, topology, rule abstractions |
| `src/application` | Use Cases | Generic use cases and the ports they depend on |
| `src/adapters` | Interface Adapters | Presenters, view models, mappers, port implementations |
| `src/infrastructure` | Frameworks | React Native screens, Expo, storage, network, composition root |

The dependency rule is enforced by ESLint (`no-restricted-imports` in `eslint.config.js`): an inner layer that imports an outer layer, or React / React Native / Expo, fails `npm run lint` and CI. `test/architecture/layer-boundaries.test.ts` pins that configuration.

Inner layers also avoid structural coupling in their names: ports and methods state intent (`IProgressRepository.save`), never the mechanism (`postToApi`, `sendEmail`). Each layer folder has a README with its rules.

- [UI-decoupled architecture strategy](docs/plan_de_estrategia_de_arquitectura.md)
- [Extensibility guide & live defense proof](docs/EXTENSIBILITY.md)
- [Screen specifications](docs/ui-context/00-indice.md)
- [Team work plan and ownership](docs/team-work-plan.md)

## Generic Engine

All game variants run on a single, framework-independent generic domain engine under `src/domain/`:

- **`Board<TCell, TCoord, TDirection>` & `HexBoard<TCell>`** (`src/domain/board/`): immutable, geometry-agnostic board specialized for axial hexagonal coordinates `(q, r)` with configurable shapes (`IBoardShape`, `IBoardShapeModifier`), neighbor queries, 3-axis line extraction (`Q`, `R`, `S`), and 60° rotations (`HexTopology`). Reused across every variant without duplication.
- **`IGameRules<TCell, TMove, TState>`** (`src/domain/rules/igame-rules.ts`): GoF Strategy defining move validation (`isValidMove`), application (`applyMove`), cascade/line/merge resolution (`resolve`), status evaluation (`evaluateStatus`), and move discovery (`hasValidMoves`).
- **`GameEngine<TCell, TMove, TState>`** (`src/domain/engine/game-engine.ts`) & **`TurnExecutionService`** (`src/domain/services/turn-execution.service.ts`): variant-agnostic orchestrator executing the 5-phase turn pipeline (validate → apply → resolve → score → evaluate), emitting immutable `MoveOutcome` events and managing deterministic Undo/Redo with PRNG `RandomSnapshot` restoration.
- **`IPieceSource<TPiece>`** (`src/domain/pieces/ipiece-source.ts`): interchangeable piece/tile supply (`RandomPieceSource` backed by `IRandom`/`SeededRandom`, `PredefinedPieceSource` for fixed level palettes, and variant-specific sources).
- **`IScoringPolicy<TState>` & `IProgressModel<TState>`** (`src/domain/rules/`): interchangeable scoring strategies (composable via `CompositeScoringPolicy`) and progress evaluators (high score vs. levels/stars).
- **`IGameVariantFactory<TCell, TMove, TState, TPiece, TCoord, TDirection>`** (`src/domain/rules/igame-variant-factory.ts`): GoF Abstract Factory assembling a variant's coherent family of strategies and geometry.

### Bounded Generics Rationale

Type constraints (`extends`) are applied only where generic domain algorithms require specific capabilities from the type parameter, preserving compile-time safety without coupling the engine to concrete variants:

| Constraint | Where Used | Why It Was Chosen |
|---|---|---|
| `T extends IMergeable<T>` | `tryMerge` (`src/domain/rules/imergeable.ts`), `LineSlideResolverService.resolveLine` (`src/domain/variants/hexa-merge/line-slide-resolver.service.ts`) | Allows generic slide-and-merge algorithms to invoke `canMergeWith(other)` and `mergeWith(other)` polymorphically without knowing whether `T` is a `MergeTile` (integer power-of-two) or any future mergeable payload. |
| `TState extends BaseGameState<TCell>` | `GameEngine`, `TurnExecutionService`, `IGameRules`, `IGameVariantFactory`, `IProgressModel`, `IScoringPolicy` | Guarantees that every variant's immutable state exposes `board`, `score`, `moveCount`, and `status`, enabling generic turn orchestration, scoring, and history tracking while letting each variant add its own strongly typed fields (tray, goals, relics, etc.). |
| `TCoord extends ICoord` | `Board`, `BoardBuilder`, `IBoardShapeModifier`, `IGridGeometryFactory`, `IGameVariantFactory`, variant geometry strategies | Guarantees every coordinate exposes a canonical `.key` string and structural `equals()` so `Board`, `FilteredBoardShape`, and `Map`-based cell storage work identically on hexagonal, triangular, or square grids. |

For the step-by-step guide to adding a new variant or rule variation without modifying the engine, see [docs/EXTENSIBILITY.md](docs/EXTENSIBILITY.md).

## Design Patterns

TBD

## SOLID

TBD

## AOP

TBD

## Getting Started

Prerequisites: Node.js 24 and npm. Expo Go on a device, or an Android emulator / iOS simulator.

```bash
npm install
npm start        # Expo dev server; press a for Android, i for iOS
```

## Backend connection

The client uses `https://hexablock-backend.onrender.com` by default. No `.env` file,
local MongoDB or local backend is required for this mode. The standard `start`,
`android`, `ios` and `web` commands launch only Expo when the API origin is remote.
The public default is stored in `src/infrastructure/config/backend.json` and is
also used when starting Expo directly or building the app.

Optional overrides, from highest priority:

1. Injected `CompositionRootOptions.apiBaseUrl` (application composition/tests).
2. `EXPO_PUBLIC_API_URL` (Expo environment; the launcher uses Expo CLI dotenv precedence, including `.env.local`).
3. The shared Render default.

Use only the origin, without `/api/v1`; HTTP adapters append their own paths.
To use a local backend, copy `.env.example` to `.env` and set
`EXPO_PUBLIC_API_URL=http://localhost:3000`. The launcher retains local backend
startup and translates local addresses to the current LAN address for devices.
An explicitly empty `EXPO_PUBLIC_API_URL=` disables HTTP and local service startup.
`SKIP_BACKEND=1` skips local process startup without disabling HTTP.

Do not add Atlas credentials, MongoDB connection strings or JWT secrets to the
client. Every `EXPO_PUBLIC_` value is public application configuration.
The Free Render service may take about a minute to wake after inactivity.
Remote authentication and progress reads were smoke-tested separately; levels,
progress writes and Expo Go device operation are not certified by this change.
Expo Web additionally requires the server/proxy to allow its origin through CORS;
this change does not merge backend PR #92 or enable server CORS.

## Expo Go storage compatibility

AsyncStorage is pinned to the installed SDK recommendation, 2.2.0. Validate this scoped alignment
without accepting automatic fixes with `CI=1 npx --no-install expo install @react-native-async-storage/async-storage --check`.
This does not certify all SDK packages or physical-device persistence; the global Jest storage
mock cannot prove native bridge availability. See the [compatibility record](docs/ai/change-records/fix__expo-go-storage.md).

## Tests

```bash
npm test         # Isolated startup checks, then Jest (jest-expo preset)
npm run lint     # ESLint, including the layer dependency rule
npm run typecheck
```

Tests follow the AAA pattern and are named `should_[expected_result]_when_[condition]`. CI (`.github/workflows/ci.yml`) runs lint, typecheck and tests on every pull request.

## AI Usage

See [AI_USAGE.md](AI_USAGE.md).

## Contributing

- Branch from `main` and open a pull request; direct pushes to `main` are blocked.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) in English.

## License

TBD
