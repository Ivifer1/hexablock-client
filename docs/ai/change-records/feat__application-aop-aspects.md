# Change record: feat/application-aop-aspects

Status: IMPLEMENTED
Author(s): Sebastián Llambí (llamb1315) with Antigravity (Google DeepMind)
Date: 2026-11-29
Approver: Sebastián Llambí (Human Lead) — Explicit Gate 1 approval to implement Block 2B (AOP Decorators, ports, and Value Objects).

## Spec and traceability
- Use cases / specs: Cross-cutting AOP aspects wrapping `UC-001` through `UC-004` (`IUseCase<TRequest, TResponse>`) per `.agents/rules/application.md` and `.agents/rules/patterns.md`
- Requirements: C-004 (Clean Architecture layer boundaries, zero `console`/`Date.now()` in inner layers), NFR-001 (deterministic clock injection)

## Problem
Application use cases (`StartGameUseCase`, `ApplyMoveUseCase`, `UndoRedoUseCase`, `RecordProgressUseCase`) must remain focused strictly on business orchestration (SRP) without embedded logging, timing, error reporting, or auto-save persistence calls. Cross-cutting concerns need composable, library-free GoF Decorators implementing `IUseCase<TRequest, TResponse>`.

## Implemented design (`src/application/`)

| Type | DDD / GoF Stereotype | Layer | Responsibility & Invariants |
| --- | --- | --- | --- |
| `OperationName` | Value Object | Application (`src/application/value-objects`) | Non-empty trimmed operation identifier; frozen with `equals()`. |
| `DurationMs` | Value Object | Application (`src/application/value-objects`) | Non-negative finite elapsed duration in ms; `between(start, end)` clamps negative clock drift to `0ms`. |
| `ILoggerPort` | Output Port (DIP) | Application (`src/application/ports`) | Structured `info` / `error` logging without `console` (2 members, ISP). |
| `IClockPort` | Output Port (DIP) | Application (`src/application/ports`) | Injectable `nowMillis()` replacing `Date.now()` (1 member, ISP). |
| `IErrorReporterPort` | Output Port (DIP) | Application (`src/application/ports`) | Error reporting boundary `report(operation, message)` (1 member, ISP). |
| `IGameSessionStore<TState>` | Output Port (DIP) | Application (`src/application/ports`) | Auto-save persistence boundary `saveSnapshot(variantId, state)` (1 member, ISP). |
| `LoggingUseCaseDecorator` | AOP Aspect (GoF Decorator) | Application (`src/application/aspects`) | Logs `started`, `completed`, or `failed: ...` via `ILoggerPort`; rethrows exceptions without swallowing. |
| `TimingUseCaseDecorator` | AOP Aspect (GoF Decorator) | Application (`src/application/aspects`) | Measures elapsed `DurationMs` via `IClockPort` in `try/finally` so duration is logged on both success and failure. |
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
  - Layer 1 clean tests: `test/application/aop-aspects.test.ts` (10 tests verifying each decorator individually, Value Object invariants, and all 4 stacked in order).
- **Rule-break verification:** Temporarily removed the `snapshot !== undefined` guard in `AutoSaveUseCaseDecorator` and confirmed `should_not_persist_snapshot_when_move_is_rejected_or_throws` failed (`Expected: 0, Received: 1`), then restored cleanly.
- **Quality gates:**
  - `npm run check:solid`: 0 lint errors/warnings, 0 TypeScript errors, architecture tests passing.
  - `npm test -- --runInBand`: full suite passing.

## AI usage
- **Prompt:** "listo" (after syncing `dev` with PRs #30–#33, implementing Block 2B on `feat/application-aop-aspects`).
- **Notes:** Extracted pure `formatErrorMessage` helper without `instanceof` to satisfy `eslint.config.js` purity rules; verified interaction contracts for all 4 AOP aspects per `.agents/rules/testing.md`.
