# Change record: feat/application-use-cases

Status: IMPLEMENTED
Author(s): Sebastián Llambí (llamb1315) with Antigravity (Google DeepMind)
Date: 2026-11-29
Approver: Sebastián Llambí (Human Lead) — Explicit Gate 1 approval to implement Block 2A (generic application use cases UC-001 to UC-004, ports, and Value Objects).

## Spec and traceability
- Use cases:
  - UC-001 (`StartGameUseCase`: active initial state, E1 invalid initial state)
  - UC-002 (`ApplyMoveUseCase`: valid move, A1 invalid move, E1 random-source failure rollback)
  - UC-003 (`UndoRedoUseCase`: UNDO/REDO via `HistoryDirection`, A1 unavailable history)
  - UC-004 (`RecordProgressUseCase`: high score & level star updates, A1 non-improving result, BR-004-3 defeated level never marked completed, E1 repository failure preserves calculated result)
- Requirements: FR-003 through FR-026, NFR-001, NFR-004, C-001, C-004

## Problem
With `GameEngine` and `MoveHistory` completed in Layer 1 (`src/domain/engine/`), Layer 2 (`src/application/`) needed generic, variant-agnostic Application Services implementing `UC-001` through `UC-004`, unified under `IUseCase<TRequest, TResponse>` so cross-cutting AOP decorators (Block 2B) can wrap any use case uniformly without primitive obsession.

## Implemented design (`src/application/`)

| Type | DDD / Clean Architecture Stereotype | Layer | Responsibility & Invariants |
| --- | --- | --- | --- |
| `IUseCase<TRequest, TResponse>` | Input Port | Application (`src/application/ports`) | Unified 1-method contract (`execute(request): Promise<TResponse>`) enabling uniform AOP decoration. |
| `IProgressRepository` | Output Port (DIP) | Application (`src/application/ports`) | Intent-based persistence port (`findByVariant`, `save`) with 2 members (ISP). |
| `VariantId` | Value Object | Application (`src/application/value-objects`) | Non-empty trimmed variant identifier; frozen with `equals()`. |
| `HighScore` | Value Object | Application (`src/application/value-objects`) | Non-negative integer (`>= 0`); `isGreaterThan()` and `equals()`. |
| `StarRating` | Value Object | Application (`src/application/value-objects`) | Integer in `[0, 3]`; `isBetterThan()` and `equals()`. |
| `LevelIndex` | Value Object | Application (`src/application/value-objects`) | Positive 1-based integer (`>= 1`); avoids collision with existing `LevelNumber` HUD DTO type alias. |
| `HistoryDirection` | Value Object / Enum | Application (`src/application/value-objects`) | Explicit `UNDO` / `REDO` navigation intent. |
| `GameProgress` | Value Object | Application (`src/application/value-objects`) | Immutable progress aggregate per variant; `withHighScore()` and `withCompletedLevel()` never regress existing records. |
| `StartGameUseCase` | Application Service (`UC-001`) | Application (`src/application/use-cases`) | Validates initial `GameStatus.PLAYING`, starts `GameEngine`, returns active snapshot. |
| `ApplyMoveUseCase` | Application Service (`UC-002`) | Application (`src/application/use-cases`) | Delegates move execution to `GameEngine` and returns immutable `MoveOutcome`. |
| `UndoRedoUseCase` | Application Service (`UC-003`) | Application (`src/application/use-cases`) | Delegates `UNDO`/`REDO` to `GameEngine` and returns `{ outcome, canUndo, canRedo }`. |
| `RecordProgressUseCase` | Application Service (`UC-004`) | Application (`src/application/use-cases`) | Enforces terminal-status precondition, `BR-004-3` (defeated levels never completed), `A1` (skip save if not improved), and `E1` (keep calculated progress on save failure). |

## Clean Architecture & SOLID
- **Layer 2 purity:** Imports strictly from `src/domain/**` and `src/application/**`; zero `instanceof`, `Date.now`, `Math.random`, or `console`.
- **ISP:** `IUseCase` (1 member) and `IProgressRepository` (2 members) both stay well within the `<= 6` automated architecture gate.
- **OCP:** Zero concrete variant literals; all use cases work for any variant.

## Verification
- **3-layer test architecture:**
  - Layer 3 double: `InMemoryProgressRepository` (`test/_support/application/in-memory-progress-repository.ts`).
  - Layer 2 APIs: `GameUseCasesTestAPI` and `RecordProgressTestAPI` (`test/_support/application/`).
  - Layer 1 clean tests: `test/application/game-use-cases.test.ts` (7 tests) and `test/application/record-progress-use-case.test.ts` (6 tests), zero direct `src/**` imports.
- **Rule-break verification:** Temporarily removed `request.status === GameStatus.WON` guard in `RecordProgressUseCase.computeUpdatedProgress` and confirmed `should_not_mark_level_completed_when_player_is_defeated_on_a_level` failed (`Expected: 0, Received: 1`), then restored cleanly.
- **Quality gates:**
  - `npm run check:solid`: 0 lint errors/warnings, 0 TypeScript errors, 55/55 architecture tests green.
  - `npm test -- --runInBand`: 26/26 suites, 267/267 tests green.

## AI usage
- **Prompt:** "si vamos a divirlo" + "dale" (Gate 1 approval for Block 2A).
- **Design observation:** Detected existing `LevelNumber` DTO type alias in `src/application/value-objects/game-hud.dto.ts`; named the new self-validating Value Object `LevelIndex` to prevent barrel export collision and circular dependencies.
