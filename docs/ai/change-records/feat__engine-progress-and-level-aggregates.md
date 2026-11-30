# Change record: feat/engine-progress-and-level-aggregates

Status: IMPLEMENTED
Author(s): Sebastián Llambí (llamb1315) with Antigravity (Google DeepMind)
Date: 2026-11-29
Approver: Sebastián Llambí (Human Lead) — Explicit Gate 1 approval to elevate `GameProgress` to Domain Aggregate Root #3 (`src/domain/progress/`) and introduce generic `Level` Aggregate Root #4 (`src/domain/level/`) + `LevelBuilder` + `LevelBoardInitializationService` + `ILevelSource`.

## Spec and traceability
- Use cases / specs: `UC-001` (A1 level-based start), `UC-004` (`Progress`), `FR-008`, `FR-013`, `FR-018`, `FR-024`, `FR-026`, `C-001`, `C-004`, `C-006`

## Implemented design

### 1. Aggregate Root #3: `GameProgress` (`src/domain/progress/`)
- Relocated `GameProgress` (Aggregate Root), `VariantId`, `HighScore`, `StarRating`, and `LevelIndex` from `src/application/value-objects/` to `src/domain/progress/` so all persistent domain invariants live in Layer 1 (`src/domain/`).
- Updated imports in `IProgressRepository`, `IGameSessionStore`, `RecordProgressUseCase`, `AutoSaveUseCaseDecorator`, and Layer 2/3 test support (Layer 1 clean tests required zero changes).

### 2. Aggregate Root #4: `Level` + `LevelBuilder` (`src/domain/level/`)
- `LevelId` (Value Object: `VariantId` + `LevelIndex`)
- `LevelGoal` (Value Object: non-empty `type`, positive integer `targetCount >= 1`)
- `Level<TCell, TPiece, TCoord extends ICoord>` (Aggregate Root: enforces initial cells inside `shape`, no duplicate initial cells, and at least one piece or goal)
- `LevelBuilder<TCell, TPiece, TCoord extends ICoord>` (GoF Builder)

### 3. Domain Service #3 (`src/domain/services/level-board-initialization.service.ts`) & Output Port (`src/application/ports/ILevelSource.ts`)
- `LevelBoardInitializationService<TCell, TPiece, TCoord, TDirection>`: single public method `execute(level, topology)` bridging the `Level` Aggregate Root and the `Board` Aggregate Root via `BoardBuilder`.
- `ILevelSource<TCell, TPiece, TCoord>`: minimal 2-method output port (`findById`, `findAllByVariant`) in `src/application/ports/`.

## Verification
- `test/domain/level/level.test.ts` + `test/application/**`: 5/5 suites, 34/34 tests green (tested on both hexagonal and triangular boards).
- `npm run check:solid`: 0 lint errors/warnings, 0 TypeScript errors, 61/61 architecture tests passing.
