# Change record: feat/application-aop-aspects

Status: IMPLEMENTED
Author(s): Sebastián Llambí (llamb1315) with Antigravity (Google DeepMind)
Date: 2026-11-29
Approver: Sebastián Llambí (Human Lead) — Explicit approval for the 4 AOP decorators while keeping DDD Value Objects strictly outside technical AOP aspects (pending professor clarification).

## Spec and traceability
- Use cases / specs: Cross-cutting AOP aspects wrapping `UC-001` through `UC-004` (`IUseCase<TRequest, TResponse>`) per `.agents/rules/application.md`, `.agents/rules/project-overview.md`, and `.agents/rules/patterns.md`
- Requirements: C-007 (at least one AOP aspect without libraries), C-004 (Clean Architecture layer boundaries, zero `console`/`Date.now()` in inner layers), NFR-001 (deterministic clock injection)

## Problem
Application use cases (`StartGameUseCase`, `ApplyMoveUseCase`, `UndoRedoUseCase`, `RecordProgressUseCase`) must remain focused strictly on business orchestration (SRP) without embedded logging, timing, error reporting, or auto-save persistence calls. Cross-cutting concerns need composable, library-free GoF Decorators implementing `IUseCase<TRequest, TResponse>`.

## Implemented design (`src/application/`)

| Type | Stereotype | Layer | Responsibility & Invariants |
| --- | --- | --- | --- |
| `ILoggerPort` | Output Port (DIP) | Application (`src/application/ports`) | Structured `info` / `error` logging without `console` (2 members, ISP). |
| `IClockPort` | Output Port (DIP) | Application (`src/application/ports`) | Injectable `nowMillis()` replacing `Date.now()` (1 member, ISP). |
| `IErrorReporterPort` | Output Port (DIP) | Application (`src/application/ports`) | Error reporting boundary `report(operation, message)` (1 member, ISP). |
| `IGameSessionStore<TState>` | Output Port (DIP) | Application (`src/application/ports`) | Auto-save persistence boundary `saveSnapshot(variantId, state)` (1 member, ISP). |
| `LoggingUseCaseDecorator` | AOP Aspect (GoF Decorator) | Application (`src/application/aspects`) | Logs `started`, `completed`, or `failed: ...` via `ILoggerPort`; rethrows exceptions without swallowing. |
| `TimingUseCaseDecorator` | AOP Aspect (GoF Decorator) | Application (`src/application/aspects`) | Measures elapsed ms via `IClockPort` in `try/finally` (clamping negative clock drift to `0ms`) on both success and failure. |
| `ErrorHandlingUseCaseDecorator` | AOP Aspect (GoF Decorator) | Application (`src/application/aspects`) | Reports exceptions to `IErrorReporterPort` and either delegates to optional `onError` recovery or rethrows. |
| `AutoSaveUseCaseDecorator` | AOP Aspect (GoF Decorator) | Application (`src/application/aspects`) | Persists extracted snapshot via `IGameSessionStore` only when the wrapped use case succeeds and produces a snapshot. |

## Clean Architecture & SOLID
- **Layer 2 purity:** Zero `console`, `Date.now()`, `Math.random()`, `instanceof`, or framework imports.
- **OCP & SRP:** Adding a new cross-cutting concern adds one decorator without touching any use case or domain class.
- **ISP:** All 4 new ports have 1–2 members (well below the `<= 6` automated gate).

## Verification
- **3-layer test architecture:**
  - Layer 3 doubles: `InMemoryLogger`, `FakeClock`, `InMemoryErrorReporter`, `InMemorySessionStore` (`test/_support/application/aop-doubles.ts`).
  - Layer 2 API: `AopAspectsTestAPI` (`test/_support/application/aop-aspects-test-api.ts`) wrapping real `ApplyMoveUseCase` + `GameEngine`.
  - Layer 1 clean tests: `test/application/aop-aspects.test.ts` (9 tests verifying each decorator individually and all 4 stacked in order).
- **Rule-break verification:** Temporarily removed the `snapshot !== undefined` guard in `AutoSaveUseCaseDecorator` and confirmed `should_not_persist_snapshot_when_move_is_rejected_or_throws` failed (`Expected: 0, Received: 1`), then restored cleanly.
- **Quality gates:**
  - `npm run check:solid`: 0 lint errors/warnings, 0 TypeScript errors, 61/61 architecture tests passing.
  - `npm test -- test/application/aop-aspects.test.ts --runInBand`: 9/9 tests passing.

## AI usage
- **Human catches:**
  1. **Gate 1 process anomaly:** AI misinterpreted `"listo"` (after `git pull origin dev`) as Gate 1 approval; paused before committing and reviewed the full proposal against `C-007` and `project-overview.md`.
  2. **DDD boundary catch:** Sebastián flagged that `OperationName` and `DurationMs` are technical AOP concerns outside the game domain and should not be modeled as DDD Value Objects; removed both classes and simplified AOP ports/decorators to plain `string`/`number` pending professor confirmation.
