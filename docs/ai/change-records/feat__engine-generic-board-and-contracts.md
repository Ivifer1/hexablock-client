# Change record: feat/engine-generic-board-and-contracts

Status: IMPLEMENTED
Author(s): Sebastián Llambí (llamb1315) with Antigravity (Google DeepMind)
Date: 2026-11-29
Approver: Sebastián Llambí (Human Lead) — Explicit Gate 1 approval to generalize Board across topologies (e.g. hex, triangle), add BoardBuilder/HexBoardBuilder, and complete remaining generic engine contracts (`ICoord`, `IMergeable`, `IProgressModel`, `IGameVariantFactory`).

## Spec and traceability
- Requirements:
  - `C-001` (Generic engine contracts including `IProgressModel` and geometry-agnostic `Board`)
  - `C-002` (Extensibility without modifying engine or board logic)
  - `C-003` (Bounded generics via `ICoord` and `IMergeable<T>`)
  - `C-006` (GoF Abstract Factory `IGameVariantFactory`, GoF Builder `BoardBuilder`/`HexBoardBuilder`, GoF Factory Method `Board.createNext`)
  - `C-004` (Pure Layer 1 Domain)

## Problem
While `ITopology<TCoord, TDirection>` and `IBoardShape<TCoord>` were already geometry-agnostic, `HexBoard<TCell>` coupled board storage and cell lookups directly to `HexCoord`, and lacked a GoF Builder for step-by-step board construction. Additionally, the remaining generic engine extension points (`IMergeable<T>`, `IProgressModel<TState>`, `IGameVariantFactory`) needed to be sealed before implementing the four concrete game variants.

## Implemented design (`src/domain/`)

| Type | DDD / GoF Stereotype | Layer | Responsibility & Invariants |
| --- | --- | --- | --- |
| `ICoord` | Capability Interface (Bounded Generic `C-003`) | Domain (`src/domain/topology`) | Minimal coordinate contract (`key`, `toString()`) implemented by `HexCoord` and any future geometry (e.g. `TriangleCoord`). |
| `Board<TCell, TCoord, TDirection>` | Generic Aggregate Root + Factory Method | Domain (`src/domain/board`) | Geometry-agnostic immutable board holding all occupancy, containment, line-projection, and immutable transition invariants once. |
| `HexBoard<TCell>` | Hexagonal Specialization (`extends Board`) | Domain (`src/domain/board`) | Specializes `Board<TCell, HexCoord, HexDirection>` with default `HexTopology` and 3-axis `getLinesOnAxis(axis)` without duplicating generic board code. |
| `BoardBuilder` & `HexBoardBuilder` | GoF Builder | Domain (`src/domain/board`) | Fluent step-by-step builder (`withShape`, `withTopology`, `withCell`, `withCells`, `build`) enforcing required shape/topology and boundary containment. |
| `IMergeable<T>` + `tryMerge` | Capability Interface (Bounded Generic `C-003`) | Domain (`src/domain/rules`) | Contract and pure bounded-generic utility for mergeable tiles/stacks. |
| `IProgressModel<TState>` | Domain Strategy (`C-001`) | Domain (`src/domain/rules`) | Variant-agnostic progress extraction (`extractScore`, `isGoalCompleted`, `calculateStars`). |
| `IGameVariantFactory` | GoF Abstract Factory (`C-006`) | Domain (`src/domain/rules`) | Produces a coherent variant family (`shape`, `topology`, `rules`, `scoring`, `pieceSource`, `undoLimit`, `progressModel`). |

## Architectural note (Visual vs Logical separation)
- `IBoardShape<TCoord>` and `ITopology<TCoord, TDirection>` remain 100% logical/mathematical in Layer 1 (`src/domain/`).
- Future visual board shapes (`HexVisualShape`, `TriangleVisualShape`) in outer layers (`src/adapters/` or `src/infrastructure/`) will maintain a **1-to-1 aggregation** reference to their logical `IBoardShape<TCoord>`.

## Verification
- **3-layer test architecture:**
  - Layer 3 non-hexagonal proof: `FakeTriangleCoord`, `FakeTriangleShape`, `FakeTriangleTopology` (`test/_support/board/fake-triangle-geometry.ts`).
  - Layer 2 API: `GenericBoardBuilderTestAPI` (`test/_support/board/generic-board-builder-test-api.ts`).
  - Layer 1 clean tests: `test/domain/board/generic-board-and-builder.test.ts` (6 tests) + existing `test/domain/board/hex-board.test.ts` (12 tests) — 18/18 green.
- **Rule-break verification:** Temporarily removed the missing-shape check in `BoardBuilder.build()` and confirmed `should_reject_building_a_board_when_shape_or_topology_is_missing` failed, then restored cleanly.
- **Quality gates:**
  - `npm run check:solid`: 0 lint errors/warnings, 0 TypeScript errors, 61/61 architecture tests passing.
  - `npm test -- --runInBand`: 32/32 suites, 321/321 tests passing.
