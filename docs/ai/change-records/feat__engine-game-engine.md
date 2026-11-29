# Change record: feat/engine-game-engine

Status: IMPLEMENTED
Author(s): Sebastián Llambí (llamb1315) with Antigravity (Google DeepMind)
Date: 2026-11-29
Approver: Sebastián Llambí (Human Lead) — Explicit Gate 1 approval after refining Value Objects to eliminate primitive obsession.

## Spec and traceability
- Use cases:
  - UC-001 (Start a game)
  - UC-002 (Apply a move & 5-phase turn lifecycle, including E1 atomic rollback on random failure)
  - UC-003 (Undo / Redo move with anti-cheat PRNG restoration, BR-003-2 unlimited, BR-003-3 single-move)
  - UC-004 (Game status transition & score updates)
- Requirements: C-001 (Generic engine aggregate), C-004 (Clean Architecture layer boundaries), NFR-001 (Deterministic execution)
- Constraints: Turn lifecycle phases (`Validation -> Execution -> Resolution -> Scoring -> Evaluation`), zero raw primitives outside Value Objects, pure Layer 1 Domain.

## Problem
With hexagonal topology (`HexCoord`, `HexBoard`), domain rule contracts (`IGameRules`, `IScoringPolicy`, `BaseGameState`), and piece/random generators (`IPieceSource`, `IRandom`, `SeededRandom`) in place, the generic engine needed its central **Aggregate Root** (`GameEngine`) and its **Undo/Redo Memento Caretaker** (`MoveHistory`), backed by self-validating **Value Objects** to avoid primitive obsession.

## Implemented design (`src/domain/engine/`)

| Type | DDD / GoF Stereotype | Layer | Responsibility & Invariants |
| --- | --- | --- | --- |
| `UndoLimit` | Value Object | Domain (`src/domain/engine`) | Encapsulates undo capacity (`unlimited()`, `singleMove()`, `disabled()`, `of(n)`). Rejects negative, `NaN`, or non-integer finite values. Immutable (`Object.freeze`) with structural `equals()`. |
| `RandomSnapshot` | Value Object | Domain (`src/domain/engine`) | Wraps PRNG state captured from `IRandom.snapshot()`. Rejects `NaN`, `Infinity`, or non-integers. Immutable with `equals()`. |
| `MoveFailureReason` | Value Object | Domain (`src/domain/engine`) | Encapsulates semantic rejection code (`MoveFailureCode`) and non-empty message (`invalidMove()`, `gameAlreadyFinished()`, `nothingToUndo()`, `nothingToRedo()`). Immutable with `equals()`. |
| `MoveRecord<TMove, TState>` | Value Object (Memento / Command Record) | Domain (`src/domain/engine`) | Immutable snapshot of a turn (`move`, `beforeState`, `afterState`, `events`, `scoreResult`, `randomBefore?`, `randomAfter?`). |
| `MoveOutcome<TState>` | Value Object | Domain (`src/domain/engine`) | Immutable turn/history outcome (`succeeded(...)` / `rejected(...)`). Successful outcomes carry no `failureReason`; rejected outcomes always carry a `MoveFailureReason` and empty `events`. |
| `MoveHistory<TMove, TState>` | Entity (Aggregate-internal) / Caretaker | Domain (`src/domain/engine`) | Manages `undoStack` and `redoStack` under an `UndoLimit`. `record()` always clears `redoStack` and evicts the oldest entry when exceeding capacity; `popUndo()`/`popRedo()` transfer records symmetrically. |
| `GameEngine<TCell, TMove, TState>` | Aggregate Root (Strategy + Template Method) | Domain (`src/domain/engine`) | Orchestrates `start()`, `applyMove()`, `undo()`, `redo()`, `getState()`, `canUndo()`, `canRedo()`, `undoCount`, `redoCount`. Enforces active-session precondition, terminal-state rejection, 5-phase atomic turn execution with PRNG rollback on error, and anti-cheat `RandomSnapshot` restoration on undo/redo. |

## Clean Architecture & SOLID
- **Layer 1 (Domain / Entities):** Pure TypeScript, zero outward imports, zero `instanceof`, `Math.random`, `Date.now`, or `console`.
- **SRP:** Value Objects enforce their own primitive invariants; `MoveHistory` manages stacks/capacity; `GameEngine` orchestrates the turn lifecycle; `IGameRules` and `IScoringPolicy` encapsulate variant mechanics and math.
- **OCP:** Variant-agnostic (`GameEngine<TCell, TMove, TState>`) with zero concrete variant conditionals.
- **LSP & DIP:** Depends strictly on domain abstractions (`IGameRules`, `IScoringPolicy`, `IRandom`).

## Verification
- **3-layer testing architecture:**
  - Layer 3 doubles: reused `FakeCell`, `FakeGameRules`, `FakeGameState`, `FakeScoringPolicy`, `SeededRandom`, plus `SeededFakeGameRules` (`test/_support/engine/seeded-fake-game-rules.ts`) to test deterministic PRNG consumption and mid-turn failure rollback.
  - Layer 2 support: `GameStateMother`, `MoveHistoryTestAPI`, `GameEngineTestAPI` (`test/_support/engine/`).
  - Layer 1 clean tests: `test/domain/engine/move-history.test.ts` (9 tests) and `test/domain/engine/game-engine.test.ts` (14 tests), zero direct `src/**` imports, explicit `Given/When/Then`.
- **Rule-break verification:** Temporarily disabled `this.restoreRandomSnapshot(record.randomBefore)` in `GameEngine.undo()` and confirmed `should_restore_previous_state_and_prng_snapshot_when_undo_is_called` failed with mismatched PRNG snapshot (`Expected: 12345, Received: 1831578158`), then restored cleanly.
- **Quality gates:**
  - `npm run check:solid` (`eslint .`, `tsc --noEmit`, `jest test/architecture`): 0 errors, 0 warnings, 55/55 architecture tests passing.
  - Full sequential test suite (`npm test -- --runInBand`): 24/24 suites, 254/254 tests passing.

## AI usage
- **Prompt:** Reviewed `feat__engine-game-engine.md`, `.agents/rules/testing.md`, and `.agents/rules/domain.md`; refined design into explicit DDD stereotypes and Value Objects.
- **Human anomaly catch:** Sebastián flagged that the initial draft leaked raw primitives (`maxUndoSteps: number`, `error: string`, `randomBefore/After: number`) outside Value Objects, violating the course's strict anti-primitive-obsession rule. Refactored the design before writing code to introduce `UndoLimit`, `RandomSnapshot`, `MoveFailureReason`, `MoveRecord`, and `MoveOutcome` as frozen, self-validating Value Objects, and dropped the unused `pieceSource` parameter from `GameEngine` (YAGNI / ISP).
