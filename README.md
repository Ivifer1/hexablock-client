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
- [Screen specifications](docs/ui-context/00-indice.md)
- [Team work plan and ownership](docs/team-work-plan.md)

## Generic Engine

TBD — `HexBoard<TCell>`, `IGameRules<TCell, TMove, TState>`, `GameEngine<TCell, TMove, TState>` and bounded generics rationale.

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
