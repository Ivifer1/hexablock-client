# Change record: feat/engine-geometry-factory

Status: IMPLEMENTED
Author(s): Sebastián Llambí (llamb1315) with Antigravity (Google DeepMind)
Date: 2026-11-29
Approver: Sebastián Llambí (Human Lead) — Explicit approval to add polymorphic geometry/shape factories (`IGridGeometryFactory` + `HexGeometryFactory`) integrated directly into `BoardBuilder` and `HexBoardBuilder`.

## Spec and traceability
- Requirements: `C-001`, `C-002`, `C-003`, `C-004`, `C-006` (GoF Abstract Factory + GoF Builder composition)

## Problem
`BoardShape.hexagonal()` and `BoardShape.fromCoords()` were static factory methods rather than a polymorphic factory contract, requiring `BoardBuilder` callers to manually supply shape and topology separately and risking geometry mismatches across shapes (e.g. hexagonal vs triangular boards).

## Implemented design (`src/domain/`)
- **`IGridGeometryFactory<TCoord extends ICoord, TDirection>`** (`src/domain/topology/igrid-geometry-factory.ts`, GoF Abstract Factory): produces coherent `(ITopology, regular IBoardShape, custom IBoardShape)` families.
- **`HexGeometryFactory`** (`src/domain/topology/hex-geometry-factory.ts`): hexagonal concrete implementation producing `HexTopology` + `BoardShape`.
- **`BoardBuilder.fromFactory(factory)`** (`src/domain/board/board-builder.ts`): adds `.withGeometryFactory(factory)`, `.withRegularShape(radius)`, and `.withCustomShape(coords)` delegating figure and topology creation directly to the injected factory.
- **`HexBoardBuilder`** (`src/domain/board/board-builder.ts`): pre-wired with `HexGeometryFactory`, adding `.withRegularHexagon(radius)` and `.withCustomFigure(coords)`.

## Verification
- `test/domain/board/generic-board-and-builder.test.ts` + `test/domain/board/hex-board.test.ts`: 21/21 tests green, proving both `HexGeometryFactory` and `FakeTriangleGeometryFactory` work identically through `BoardBuilder.fromFactory(...)`.
- `npm run check:solid`: 0 lint errors/warnings, 0 TypeScript errors, 61/61 architecture tests passing.
