# Client test cases

Business scenarios are being migrated incrementally to Object Mother -> Testing API -> clean test.
The clean test provides a complete Given, a parameterless When and semantic Then assertions.
Expectations live in the subject's Testing API and exercise the real subject through public behaviour.

## Engine stories

Tests: [game-engine.test.ts](domain/engine/game-engine.test.ts).
Support: [GameEngineMother](support/engine/game-engine.mother.ts) and
[GameEngineTestAPI](support/engine/game-engine.test-api.ts).
These stories use fake cells/rules and seeded randomness, with no variant, UI, network or storage.

**When:** the prepared move is applied.

| Case    | Type       | Given                                                                      | Then                                                                                               |
| ------- | ---------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| M01     | Happy path | An active game, a free cell and a placement worth 15 points.               | The cell is occupied, 15 points are awarded and undo is available.                                 |
| M02     | Exception  | An existing move and a placement outside the board.                        | It is rejected with no events; board, score, status, history and randomness remain unchanged.      |
| M03     | Exception  | An existing move and a random source that fails during the next placement. | The error is reported; the previous board, score, status, history and randomness remain unchanged. |
| M04     | Exception  | A game already won and another placement.                                  | The move is rejected as finished without changing the result.                                      |
| Combo   | Happy path | Two occupied cells and a placement triggering the fake rule's combo.       | The engine exposes the combo event, multiplier 2, 60 earned points and 70 total points.            |
| Victory | Happy path | 40 points, target 50 and a placement worth 10.                             | The game is won with 50 points.                                                                    |
| Defeat  | Boundary   | One empty cell and no reachable target.                                    | Filling it ends the game in defeat.                                                                |

**When:** a new game is started.

| Case | Type       | Given                                                                | Then                                                                        |
| ---- | ---------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| M05  | Happy path | A game with both undo and redo available, and a fresh game prepared. | The new game is active and empty, with zero score/moves and no old history. |

**When:** the prepared history operation is requested.

| Case                | Type       | Given                                         | Then                                                                                                        |
| ------------------- | ---------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| M06                 | Happy path | An opening move, or that move already undone. | Undo restores previous state/randomness; redo restores the move, score result, events and later randomness. |
| M07                 | Boundary   | No move can be undone or redone.              | The requested operation is rejected and the game remains unchanged.                                         |
| Single-step history | Boundary   | Two moves with history limited to one.        | Only the latest move can be undone; redo becomes available.                                                 |
| Resume after defeat | Happy path | A losing move with undo available.            | Undo restores an active game and the cell becomes empty again.                                              |

**When:** a prepared move is played after undo.

| Case                    | Type       | Given                                                                     | Then                                                                            |
| ----------------------- | ---------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Reproducible randomness | Happy path | An opening move already undone and another placement using the same draw. | The draw is reproduced, the old cell remains empty and the new one is occupied. |
| New history branch      | Happy path | An opening move already undone and a different placement.                 | The abandoned redo is removed; only the new move can be undone.                 |

**When:** a prepared operation is requested before starting.

| Case              | Type      | Given                                                                    | Then                                                                       |
| ----------------- | --------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Unstarted session | Exception | A game not yet started; separate examples for read, move, undo and redo. | The engine reports that the game has not started; no history is available. |

The original 14 scenarios are preserved as 20 single-action examples. Case rows group related
examples and are not a test count. Other suites have not yet been certified as migrated.
Existing shared helpers remain under `test/_support/` until their consumers are migrated;
engine-only support now lives under `test/support/engine/`. UI, adapter, architecture and tooling
coverage is retained; this unit does not move those files or change the runner.

## Commands

```sh
npm test -- --runInBand
npx --no-install jest test/domain/engine/game-engine.test.ts --runInBand
npm run typecheck
npm run lint
```

The full test command runs the Node startup checks followed by Jest.
