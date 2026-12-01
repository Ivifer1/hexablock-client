# Change record: feat/engine-board-cell-state

Status: IMPLEMENTED
Author(s): Sebastián Llambí (llamb1315) with Antigravity (Google DeepMind)
Date: 2026-11-29
Approver: Sebastián Llambí (Human Lead) — Explicit Gate 1 approval to add `IBoard` abstraction and model board cells with GoF State (`ICellState`, `EmptyCellState`, `OccupiedCellState`, `BoardCell`).

## Spec and traceability
- Requirements: `C-001`, `C-002`, `C-004`, `C-006` (GoF State pattern on board cells + DIP `IBoard` contract)

## Implemented design (`src/domain/board/`)
- **`ICellState<TCell>`**, **`EmptyCellState<TCell>`**, **`OccupiedCellState<TCell>`** (`src/domain/board/cell-state.ts`): GoF State pattern modeling empty vs occupied cell behavior and immutable transitions (`place`, `clear`), open to extension (e.g. `BlockedCellState`) without conditionals in `Board`.
- **`BoardCell<TCell, TCoord>`** (`src/domain/board/board-cell.ts`): Immutable State Context pairing a coordinate (`ICoord`) with its current `ICellState<TCell>`.
- **`IBoard<TCell, TCoord, TDirection>`** (`src/domain/board/iboard.ts`): Geometry-agnostic board contract implemented by `Board` (DIP).
- **`Board<TCell, TCoord, TDirection>`** (`src/domain/board/board.ts`): Refactored to implement `IBoard` and own `1..N` `BoardCell<TCell, TCoord>` instances delegating occupancy and transitions to `ICellState`, with 100% backwards compatibility across `HexBoard` and all existing suites.

## Verification
- `test/domain/board/generic-board-and-builder.test.ts` + `test/domain/board/hex-board.test.ts`: 22/22 tests green.
- `npm run check:solid`: 0 errors, 0 warnings, 61/61 architecture tests passing.
