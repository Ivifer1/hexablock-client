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
examples and are not a test count. The engine, five variant blocks and scoped application subjects are now adapted; unrelated suites are not certified as migrated.
Existing shared helpers remain under `test/_support/` until their consumers are migrated;
exclusive support for the migrated subjects now lives under `test/support/`. UI, adapter, architecture and tooling
coverage is retained; this unit does not move those files or change the runner.

## Commands

```sh
npm test -- --runInBand
npx --no-install jest test/domain/engine/game-engine.test.ts --runInBand
npm run typecheck
npm run lint
```

The full test command runs the Node startup checks followed by Jest.

## Lines stories

Gameplay: [hexa-lines.test.ts](domain/variants/hexa-lines/hexa-lines.test.ts).
Support: [HexaLinesMother](support/variants/hexa-lines/hexa-lines.mother.ts) and
[HexaLinesTestAPI](support/variants/hexa-lines/hexa-lines.test-api.ts).

**When:** the prepared piece is placed.

| Case            | Type                  | Given                                                                                                                       | Then                                                                                                                               |
| --------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| L01             | Exception             | The piece is outside the board, overlaps an occupied cell, partly overhangs the edge or uses an already consumed tray slot. | Placement is rejected without events or changes to board, tray, score, moves, streak or history availability.                      |
| L02             | Happy path            | A line has only its centre missing; separate examples cover all three hex axes.                                             | The five cells are cleared; one-cell placement plus line bonus awards 110 points and streak 1.                                     |
| L03             | Happy path            | Two crossing lines share their only empty cell.                                                                             | The nine cells clear simultaneously; multiplier 2 awards 410 points.                                                               |
| L04             | Happy path / boundary | Zero, one or two tray pieces were already consumed.                                                                         | Placing the next leaves two, one or three pieces respectively; new pieces are supplied only after the last original piece is used. |
| L05             | Boundary              | Filling one gap leaves holes but no room for the remaining three-cell bar.                                                  | The game is lost despite remaining empty cells.                                                                                    |
| Triangular line | Happy path            | The same Lines rules use triangular geometry with one missing cell in a row.                                                | The completed row clears and awards 110 points.                                                                                    |

**When:** a standard session starts, or its endless-progress policy is evaluated in a separate example.

| Case             | Type       | Given                                                 | Then                                                                      |
| ---------------- | ---------- | ----------------------------------------------------- | ------------------------------------------------------------------------- |
| Initial session  | Happy path | Standard configuration with deterministic randomness. | An active empty 61-cell board and three tray pieces; undo is unavailable. |
| Endless progress | Happy path | The Lines endless-progress policy.                    | No completed level goal and no stars are reported.                        |

Technical catalog/Builder coverage is retained separately in
[hexa-lines-catalog.test.ts](technical/variants/hexa-lines-catalog.test.ts), supported by its
[Testing API](support/variants/hexa-lines/lines-catalog.test-api.ts): the standard catalog has
25 pieces, and a piece with repeated cells is rejected. These are not gameplay stories.

The former 8 mixed Lines examples are preserved as 15 gameplay and 2 technical examples.
Explicit axis and invalid-placement cases refine the reviewed scenarios; production is unchanged.
Every clean scenario uses `api` with fluent calls on following lines, even for a single call.
This intentional reading style is retained rather than collapsed by a formatter.

## Fit stories

Gameplay: [hexa-fit.test.ts](domain/variants/hexa-fit/hexa-fit.test.ts).
Support: [FitLevelMother](support/variants/hexa-fit/fit-level.mother.ts) and
[FitTestAPI](support/variants/hexa-fit/fit.test-api.ts). The Mother owns fresh puzzle/move
examples; the API assembles the real factory/engine and observes public outcomes.

**When:** the prepared puzzle move is applied.

| Case               | Type       | Given                                                                                                                          | Then                                                                                                                                                                                  |
| ------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F01                | Exception  | A placement outside the figure, or overlapping an existing piece.                                                              | Reject without changing board, tray, rotations, points, move count, clock, telemetry or history; no move events are emitted.                                                          |
| F02                | Happy path | The first or second piece of a seven-cell figure is ready to place.                                                            | With three or five cells covered, the game remains active, without completed progress or stars.                                                                                       |
| F03                | Happy path | Two pieces placed and the final placement prepared; 18 seconds elapsed.                                                        | All seven cells are covered, the tray is empty and the game is won with three stars and a completion event.                                                                           |
| F04                | Boundary   | The same puzzle will finish in 4 moves/30s, 5/30, 4/31, 7/90, 8/90 or 7/91.                                                    | Awards 3, 2, 2, 2, 1 and 1 stars respectively. Both movement and time limits are inclusive and must be satisfied. Original 3-move examples at 45s and 150s still award 2 and 1 stars. |
| F05                | Happy path | A piece in the tray is prepared for a 60-degree rotation; in a separate example it is already rotated and ready for placement. | Rotation consumes one move and emits its event; placement retains that orientation and occupies the expected cells.                                                                   |
| F06                | Happy path | A placed piece is prepared for removal.                                                                                        | Its cells become free, the piece returns to the tray and the removal is counted and reported.                                                                                         |
| Official solutions | Happy path | Each of the 15 official levels has all but the final supplied solution placement played.                                       | Every preceding placement succeeds; the final one covers its figure, empties its tray and wins.                                                                                       |

**When:** the prepared history operation is executed.

| Case | Type       | Given                                                                               | Then                                                                                                                                                                                                                |
| ---- | ---------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F07  | Happy path | Four previous actions: rotate, place, place and remove; or all four already undone. | Four undos restore the initial board/tray/orientations. Two redos restore the first two actions, including score, clock, telemetry and events; changing the injected clock does not recalculate the replayed state. |

The former eight mixed scenarios are preserved as 33 gameplay examples and three technical
examples. Fifteen gameplay examples play the existing official solutions, not new levels.
Each star-rating example is an individually named Given/When/Then story, not a positional numeric table.
Six explicit boundary examples isolate movement/time limits; the original 18/45/150-second
examples remain. Full six-step rotations arrange extra spent moves without changing shape.

[Technical checks](technical/variants/hexa-fit-catalog.test.ts), supported by
[FitCatalogTestAPI](support/variants/hexa-fit/fit-catalog.test-api.ts), retain fixed piece order
and exhaustion, the 15 definitions' identity/connectivity/area/piece/threshold checks, and
progressive figure size/piece count. The independent connectivity check is a data oracle,
not a reimplementation of the game's scoring or completion rule. Production is unchanged.

## Sort stories

Gameplay: [hexa-sort.test.ts](domain/variants/hexa-sort/hexa-sort.test.ts), using
[SortMother](support/variants/hexa-sort/sort.mother.ts),
[SortTestAPI](support/variants/hexa-sort/sort.test-api.ts) and
[SortProgressTestAPI](support/variants/hexa-sort/sort-progress.test-api.ts).

**When:** the prepared stack is placed, except S09 (undo) and S10 (score/progress read).

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| S01 | Exception | An occupied cell, outside coordinate or level hole. | Reject without changing the board, offered stack, score, moves, goals, telemetry, random state or history; no events. |
| S02 | Happy path | An empty cell and a two-cyan offer followed by two violet tiles. | Place the offer, draw violet, count the move and report its position/event. |
| S03 | Happy path | Matching adjacent groups of four and two, or tied groups of three. | Transfer into the larger group; on a tie favor the newly placed pile. |
| S04 | Happy path | Transferring rose exposes emerald next to an emerald pile. | Continue both transfers until equilibrium. |
| S05 | Boundary | Six cyan above two amber, and an adjacent offer of four cyan. | Clear the ten cyan, preserve both amber, empty the offered cell, add one goal and report the clear. |
| S06 | Happy path | Two of three goals and a final clear within reach. | Win at three goals and report completion. |
| S07 | Exception | Only one free cell remains, and no goal can be reached. | Filling it leaves no moves and loses. |
| S08 | Boundary | Real level five, seven rose tiles and a separate offer of three or five. | Ten stays below the twelve-tile threshold without a clear or goal; twelve clears and adds one goal. |
| S09 | Happy path / exception | Two valid moves played with the real Sort factory; separately the latest move already undone. | Undo restores the previous board, offered stack, score, moves and random snapshot; redo becomes available. A second undo rejects without effects. |
| S10 | Happy path | Four transferred tiles, one clear and three cascade steps; separately incomplete/won progress. | Earn 170 points; extract score and completion without stars. |

The former 18 mixed examples are represented by 18 gameplay/scoring/progress stories,
three [ColorStack domain stories](domain/variants/hexa-sort/color-stack.test.ts) and three
[technical source/catalog checks](technical/variants/hexa-sort-catalog.test.ts).
Top-run extraction preserves lower colors during transfers and goal clearing. The team-defined
rules were explicitly confirmed by the user on 2026-12-11: clear only the matching top group,
respect each level's configured threshold, and permit undo of the latest move only. This
supersedes the earlier whole-pile, fixed-ten and no-undo interpretations; the historical RED
results are retained in the change record. No production rule was changed to make tests pass.

## Merge stories

Gameplay and latest-move history remain under `domain/variants/hexa-merge/`;
`hexa-merge-engine.integration.test.ts` exercises only the in-memory engine, not external I/O.
Fresh arrangements come from [MergeMother](support/variants/hexa-merge/merge.mother.ts).
Focused gameplay, line and tile Testing APIs own construction, parameterless actions and assertions.

| Subject | Given | When | Then |
| --- | --- | --- | --- |
| Six directions | One center tile; each direction has its own example. | Slide. | Reach the literal edge coordinate and spawn one additional tile. |
| Invalid slide | A tile already at the leading edge. | Slide. | Reject without changing board, moves, random state or emitting events. |
| Score | Independent pairs of twos and fours. | Slide. | Produce four and eight, award exactly twelve points and report a merge. |
| Endless | Two 1024 tiles, target 2048, endless mode. | Slide. | Report the milestone, remain active and expose score-only progress. |
| Objective | The same tiles with stop-on-target enabled. | Slide. | Win at the configured target. |
| Defeat | A nearly full board without compatible neighbors after the last spawn. | Slide. | Fill all nineteen cells and lose. |
| Chain | Zero, one, two or three prior turns reusing the merged tile; separately an unrelated pair. | Slide. | Report chains one through four; an unrelated pair restarts at one. |
| Session | Standard factory with seed 99. | Start. | Two tiles on nineteen cells, no score/history, reproducible board. |
| History | Two prior moves; separately the latest already undone. | Undo. | Restore the previous board, score, telemetry and RNG; reject the second undo without effects. |
| Replay | A seeded slide already undone. | Repeat that slide. | Reproduce the entire state and spawn position. |
| Line | Gaps, three no-double-merge arrangements or a compact distinct line. | Slide line. | Compact and merge each source tile at most once, with exact movements. |
| Tile | Equal/unequal tiles or each of six invalid values. | Try merge, direct merge or construction. | Double compatible values; reject incompatible merges and invalid values. |

The former 22 mixed examples are preserved as 37 gameplay/session/line/tile examples
and 10 [technical examples](technical/variants/hexa-merge-technical.test.ts): six directional
partitions, two center-line orders, seeded source reproducibility and generic fake-token support.
No production, shared support, dependency, runner, UI or diagram changes.

## Relic stories

[Gameplay](domain/variants/hexa-relic/hexa-relic.test.ts) uses fresh
[RelicMother](support/variants/hexa-relic/relic.mother.ts) arrangements and a focused
[RelicTestAPI](support/variants/hexa-relic/relic.test-api.ts).
The five former mixed stories are retained as fifteen gameplay examples, two generic
[inventory examples](domain/power-up-inventory.test.ts), and eight
[configuration examples](technical/variants/hexa-relic-config.test.ts).

| Given | When | Then |
| --- | --- | --- |
| Seeded initial session or no placed tiles. | Start or play. | Eight unmodified hand tiles on an empty board; empty play rejects without effects. |
| One or two distant tiles, with six unplayed tiles identified. | Place, detect or play in separate stories. | Placements preserve the hand; fallback selects one high tile; playing consumes both placements and keeps the six IDs/order. |
| Two wild-painted tiles in the seeded triangle. | Detect or play. | Triangle recognized, Geometer triggered and board cleared. |
| Three unmodified cyan tens, triangle level one and Geometer. | Play. | Exactly `(28 + 30 + 35) * 3 = 279` round points, with exact hand telemetry. |
| Prior round score 271 or 270, two hands remaining. | Play the 279-point triangle. | Exactly 550 opens the shop and rewards four coins; 549 continues without reward. |
| A fresh target tile and two paint charges. | Paint. | Only the target becomes wild and one charge is spent, without mutating prior state. |
| Shop reached through the real paint/double-hand flow. | Open pack, select upgrade or sell, separately. | Five-coin pack with three options; level one to two without extra charge; Geometer sale adds three coins and frees its slot. |

Configuration protects targets 550/1400/1210/1390/6360, four literal frozen cells,
one-hand/hidden-color bosses and 19/21/23-cell shapes. Inventory protects immutable
hammer consumption and adding three bombs to two. These are not all Relic product rules.
Round score is not assumed equivalent to the generic engine score when entering the shop;
that existing semantic distinction remains documented, not silently repaired by tests.

## Application stories and retained technical contracts

The six former application suites (34 examples) are preserved as 42 examples across nine
suites, without changing application code or shared fakes.

| Subject | Location | Observable contract |
| --- | --- | --- |
| Game use cases (8) | `application/game-use-cases.test.ts` | Fresh start, terminal-start rejection, valid/invalid move, random failure rollback, independent undo/redo and empty-history rejection. |
| Progress recording (5) | `application/record-progress-use-case.test.ts` | Response plus persistence, score/star maxima, defeat without level completion, save-failure result and active-game rejection. |
| Progress validators (5) | `domain/progress-validation.test.ts` | Empty game ID, negative score, stars outside 0..3 and invalid level number are rejected. |
| Level loading (2) | `application/load-variant-levels.use-case.test.ts` | Primary Fit level 3/15 and fallback Sort level 2/10 through in-memory source ports. |
| Local source adapters (2) | `technical/adapters/local-level-sources.test.ts` | Retain the same real catalog adapter responses separately from application isolation. |
| Aspects (10) | `technical/application/aop-aspects.test.ts` | Exact logs, timing/clamping, reporting/rethrow/recovery and autosave; rejection and thrown failure are separate stories. |
| Mode registry (7) | `technical/adapters/game-mode-registry.test.ts` | Public descriptor data, unknown/duplicate errors, registration order, fifth-mode extension and DIRECT/LEVELS kinds. |
| Standard pipeline (2) | `technical/application/standard-use-case-aspect-pipeline.test.ts` | Returned result, exact duration logs and error reporting. |
| Composition (1) | `technical/composition/standard-game-pipeline.test.ts` | Retain real starts and pipeline logs for the original four classic variants; existing task boundary remains technical. |

Focused application Mothers/APIs live under `support/application/`; validator, adapter and
composition support has its own subject directories. `GameStateMother`, the shared in-memory
progress repository and AOP doubles are reused unchanged. Registry assertions compare public
values, not object identity. Technical/transversal contracts are retained, not mislabeled
as gameplay or silently deleted. Existing unrelated UI/adapter/architecture/tooling suites
remain untouched and are not certified as fully migrated by this work.
