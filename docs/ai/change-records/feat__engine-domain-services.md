# Change record: feat/engine-domain-services

Status: IMPLEMENTED
Author(s): Sebastián Llambí (llamb1315) with Antigravity (Google DeepMind)
Date: 2026-11-29
Approver: Sebastián Llambí (Human Lead) — Explicit Gate 1 approval to introduce 2 genuine, single-public-method generic Domain Services (`TurnExecutionService`, `PiecePlacementValidationService`) while keeping variant-specific services (such as `CompletedLinesDetectorService`) inside their concrete variant package.

## Spec and traceability
- Requirements: `C-001`, `C-002`, `C-004`, `FR-004`, `FR-009`, `FR-014`
- Classroom DDD rule: Every Domain Service and Application Service exposes strictly **1 public method** (`execute`).

## Implemented design (`src/domain/services/`)
- **`TurnExecutionService<TCell, TMove, TState>`** (`src/domain/services/turn-execution.service.ts`):
  - Single public method: `execute(beforeState, move): TurnExecutionResult<TState>`.
  - Coordinates `TState`/`Board`, `IGameRules`, and `IScoringPolicy` across `Apply → Resolve → Score → Evaluate`.
  - Injected into and invoked by `GameEngine`, keeping `GameEngine` focused on session preconditions, `MoveHistory`, and atomic PRNG rollback (SRP).
- **`PiecePlacementValidationService<TCell, TCoord, TDirection>`** (`src/domain/services/piece-placement-validation.service.ts`):
  - Single public method: `execute(board, targetCoords): boolean`.
  - Geometry-agnostic validator over `IBoard` + `ICoord` + `ICellState` rejecting empty footprints, duplicate coordinates, out-of-bounds positions, and occupied cells. Shared by placement-based variants (Hexa Lines, Hexa Fit, Hexa Sort).

## Verification
- `test/domain/services/domain-services.test.ts` (4 tests, including both hexagonal and triangular boards) + `test/domain/engine/**` (23 tests): 27/27 tests green.
- `npm run check:solid`: 0 lint errors/warnings, 0 TypeScript errors, 61/61 architecture tests passing.
