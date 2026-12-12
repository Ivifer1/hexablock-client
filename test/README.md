# Client test cases

This catalogue explains the reviewed domain and application scenarios in business terms.
Each section states a common **When** above its **Case / Type / Given / Then** table.
`D` identifies a domain case and `A` an application case; a row can cover several concrete tests.
These identifiers are navigation aids, not a test count or a claim of complete client coverage.
The reviewed domain and application blocks have been adapted; unrelated suites are retained,
not certified as fully reviewed by this catalogue.

## Run and review

From the client repository, with dependencies installed:

```sh
npm test -- --runInBand
npm run typecheck
npm run lint
```

To run one group, pass its linked test file to Jest. For example:

```sh
npx --no-install jest test/domain/variants/hexa-fit/hexa-fit.test.ts --runInBand
```

The full test command runs the Node startup checks followed by Jest, including retained
technical, adapter, UI and architecture suites. A passing test run is not proof that every
possible game rule or platform interaction is covered.

Read the clean scenario first, then its subject's Testing API and Object Mother under
`support/` when preparation details are needed. Mothers supply fresh examples; APIs own
assembly, parameterless actions and semantic assertions. Shared legacy support stays under
`_support/` while unrelated consumers still use it.

## Domain

### Common game engine

Tests: [game-engine.test.ts](domain/engine/game-engine.test.ts).

**When:** the prepared move is applied.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D01 | Happy path | An active game, a free cell and a placement worth 15 points. | The cell is occupied, 15 points are awarded and undo is available. |
| D02 | Exception | An existing move and a placement outside the board. | It is rejected with no events; board, score, status, history and randomness remain unchanged. |
| D03 | Exception | An existing move and a random source that fails during the next placement. | The error is reported; the previous board, score, status, history and randomness remain unchanged. |
| D04 | Exception | A game already won and another placement. | The move is rejected as finished without changing the result. |
| D05 | Happy path | Two occupied cells and a placement triggering the fake rule's combo. | The engine exposes the combo event, multiplier 2, 60 earned points and 70 total points. |
| D06 | Happy path | 40 points, target 50 and a placement worth 10. | The game is won with 50 points. |
| D07 | Boundary | One empty cell and no reachable target. | Filling it ends the game in defeat. |

**When:** a new game is started.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D08 | Happy path | A game with both undo and redo available, and a fresh game prepared. | The new game is active and empty, with zero score/moves and no old history. |

**When:** the prepared history operation is requested.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D09 | Happy path | An opening move, or that move already undone. | Undo restores previous state/randomness; redo restores the move, score result, events and later randomness. |
| D10 | Boundary | No move can be undone or redone. | The requested operation is rejected and the game remains unchanged. |
| D11 | Boundary | Two moves with history limited to one. | Only the latest move can be undone; redo becomes available. |
| D12 | Happy path | A losing move with undo available. | Undo restores an active game and the cell becomes empty again. |

**When:** a prepared move is played after undo.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D13 | Happy path | An opening move already undone and another placement using the same draw. | The draw is reproduced, the old cell remains empty and the new one is occupied. |
| D14 | Happy path | An opening move already undone and a different placement. | The abandoned redo is removed; only the new move can be undone. |

**When:** a prepared operation is requested before starting.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D15 | Exception | A game not yet started; separate examples for read, move, undo and redo. | The engine reports that the game has not started; no history is available. |

These engine scenarios use fake cells/rules and seeded randomness, not a concrete variant.

### Hexa Lines

Tests: [hexa-lines.test.ts](domain/variants/hexa-lines/hexa-lines.test.ts).

**When:** the prepared piece is placed.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D16 | Exception | The piece is outside the board, overlaps an occupied cell, partly overhangs the edge or uses an already consumed tray slot. | Placement is rejected without events or changes to board, tray, score, moves, streak or history availability. |
| D17 | Happy path | A line has only its centre missing; separate examples cover all three hex axes. | The five cells are cleared; one-cell placement plus line bonus awards 110 points and streak 1. |
| D18 | Happy path | Two crossing lines share their only empty cell. | The nine cells clear simultaneously; multiplier 2 awards 410 points. |
| D19 | Happy path / boundary | Zero, one or two tray pieces were already consumed. | Placing the next leaves two, one or three pieces respectively; new pieces are supplied only after the last original piece is used. |
| D20 | Boundary | Filling one gap leaves holes but no room for the remaining three-cell bar. | The game is lost despite remaining empty cells. |
| D21 | Happy path | The same Lines rules use triangular geometry with one missing cell in a row. | The completed row clears and awards 110 points. |

**When:** a standard Lines session starts.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D22 | Happy path | Standard configuration with deterministic randomness. | An active empty 61-cell board and three tray pieces; undo is unavailable. |

**When:** the Lines progress policy is evaluated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D23 | Happy path | The Lines endless-progress policy. | No completed level goal and no stars are reported. |

### Hexa Fit

Tests: [hexa-fit.test.ts](domain/variants/hexa-fit/hexa-fit.test.ts).

**When:** the prepared puzzle move is applied.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D24 | Exception | A placement outside the figure, or overlapping an existing piece. | Reject without changing board, tray, rotations, points, move count, clock, telemetry or history; no move events are emitted. |
| D25 | Happy path | The first or second piece of a seven-cell figure is ready to place. | With three or five cells covered, the game remains active, without completed progress or stars. |
| D26 | Happy path | Two pieces placed and the final placement prepared; 18 seconds elapsed. | All seven cells are covered, the tray is empty and the game is won with three stars and a completion event. |
| D27 | Boundary | The same puzzle will finish in 4 moves/30s, 5/30, 4/31, 7/90, 8/90 or 7/91. | Awards 3, 2, 2, 2, 1 and 1 stars respectively. Both movement and time limits are inclusive and must be satisfied. Original 3-move examples at 45s and 150s still award 2 and 1 stars. |
| D28 | Happy path | A piece in the tray is prepared for a 60-degree rotation; in a separate example it is already rotated and ready for placement. | Rotation consumes one move and emits its event; placement retains that orientation and occupies the expected cells. |
| D29 | Happy path | A placed piece is prepared for removal. | Its cells become free, the piece returns to the tray and the removal is counted and reported. |
| D30 | Happy path | Each of the 15 official levels has all but the final supplied solution placement played. | Every preceding placement succeeds; the final one covers its figure, empties its tray and wins. |

**When:** the prepared history operation is executed.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D31 | Happy path | Four previous actions: rotate, place, place and remove; or all four already undone. | Four undos restore the initial board/tray/orientations. Two redos restore the first two actions, including score, clock, telemetry and events; changing the injected clock does not recalculate the replayed state. |

The eight star-rating combinations have individually named stories. The fifteen official
level solutions are played through the real engine; no new levels are invented by these tests.

### Hexa Sort

Tests: [hexa-sort.test.ts](domain/variants/hexa-sort/hexa-sort.test.ts).

**When:** the prepared stack is placed.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D32 | Exception | An occupied cell, outside coordinate or level hole. | Reject without changing the board, offered stack, score, moves, goals, telemetry, random state or history; no events. |
| D33 | Happy path | An empty cell and a two-cyan offer followed by two violet tiles. | Place the offer, draw violet, count the move and report its position/event. |
| D34 | Happy path | Matching adjacent groups of four and two, or tied groups of three. | Transfer into the larger group; on a tie favor the newly placed pile. |
| D35 | Happy path | Transferring rose exposes emerald next to an emerald pile. | Continue both transfers until equilibrium. |
| D36 | Boundary | Six cyan above two amber, and an adjacent offer of four cyan. | Clear the ten cyan, preserve both amber, empty the offered cell, add one goal and report the clear. |
| D37 | Happy path | Two of three goals and a final clear within reach. | Win at three goals and report completion. |
| D38 | Exception | Only one free cell remains, and no goal can be reached. | Filling it leaves no moves and loses. |
| D39 | Boundary | Real level five, seven rose tiles and a separate offer of three or five. | Ten stays below the twelve-tile threshold without a clear or goal; twelve clears and adds one goal. |

**When:** the prepared undo is requested.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D40 | Happy path / exception | Two valid moves played with the real Sort factory; separately the latest move already undone. | Undo restores the previous board, offered stack, score, moves and random snapshot; redo becomes available. A second undo rejects without effects. |

**When:** the turn score is calculated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D41 | Happy path | Four transferred tiles, one clear and three cascade steps. | Earn exactly 170 points. |

**When:** game progress is read.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D42 | Happy path / Boundary | One of three goals and 120 points; separately all three goals completed in a won game. | Return 120 points and the corresponding incomplete/completed goal, without stars. |

These stories follow the confirmed team rules: clear the matching top group while retaining
lower colors, respect each level's threshold and allow undo of the latest move only.

### Sort stack values

Tests: [color-stack.test.ts](domain/variants/hexa-sort/color-stack.test.ts).

**When:** the top group is read.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D43 | Happy path | Six tiles: two amber, one emerald and three rose tiles on top. | Report six tiles in total, rose as the top color and three tiles in its top group. |

**When:** the matching top group is extracted for transfer.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D44 | Happy path | Two emerald tiles above amber. | Extract the two emerald tiles, retain amber below and leave the original stack unchanged. |

**When:** more tiles are pushed onto the stack.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D45 | Happy path | A stack with two cyan tiles receives three more cyan tiles. | Return five cyan tiles while the original stack retains its two tiles. |

### Hexa Merge

Tests: [hexa-merge-rules.test.ts](domain/variants/hexa-merge/hexa-merge-rules.test.ts).

**When:** the prepared slide is applied.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D46 | Happy path | One tile at the center; separate examples for east, west, northeast, southwest, northwest and southeast. | Move it to (2,0), (-2,0), (2,-2), (-2,2), (0,-2) or (0,2) respectively, and spawn one additional tile. |
| D47 | Exception | A tile already at the east edge. | Reject without changing the board, move count or randomness and without emitting events. |
| D48 | Happy path | Independent pairs of twos and fours. | Create four and eight, award exactly 12 points and report a merge. |
| D49 | Boundary | Two 1024 tiles, target 2048 and endless mode. | Report the 2048 milestone, remain active and expose 2048 score with no completed goal or stars. |
| D50 | Boundary | The same target setup with stop-on-target enabled. | Win when the configured target is reached. |
| D51 | Boundary | A nearly full board with no compatible neighbors after the last spawn. | Fill all 19 cells and lose. |
| D52 | Happy path | Zero, one, two or three previous turns reusing the merged tile; separately an unrelated pair. | Report chains 1, 2, 3 and 4 respectively; an unrelated pair restarts the chain at 1. |

### Merge sessions and history

Tests: [hexa-merge-engine.integration.test.ts](domain/variants/hexa-merge/hexa-merge-engine.integration.test.ts).

Despite its historical filename, this suite exercises only the in-memory engine, not external I/O.

**When:** a standard Merge session starts.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D53 | Happy path | The real variant factory and seed 99. | Start with 19 cells, two occupied tiles, zero score, active play and no undo; the same seed reproduces the board. |

**When:** the prepared second move is applied.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D54 | Boundary | One valid move already played. | The move succeeds and only one undo is stored. |

**When:** the prepared undo is requested.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D55 | Happy path | Two valid moves with seed 777. | Restore the preceding board, score, telemetry and randomness; undo becomes unavailable and redo available. |
| D56 | Exception | The latest of those two moves has already been undone. | Reject without effects; the first move remains and the initial board/randomness cannot be recovered by another undo. |

**When:** the undone slide is replayed.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D57 | Happy path | A slide with seed 2026 has already been undone. | Reproduce the same board, state and spawned-tile position. |

### Merge lines

Tests: [line-slide-resolver.test.ts](domain/variants/hexa-merge/line-slide-resolver.test.ts).

**When:** the prepared line is slid toward its leading edge.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D58 | Happy path | The line is [empty, 2, empty, 2, 4]. | Produce [4, 4, empty, empty, empty], report one merged four and movement; preserve exact original source/destination and merge flags. |
| D59 | Boundary | Separate lines [2, 2, 4], [2, 2, 2, 2] and [4, 2, 2]. | Produce two separate fours; no newly created tile merges again during that turn. The four-twos case reports two merges. |
| D60 | Boundary | The compact line [8, 4, 2, empty]. | Keep it unchanged, with no merge and no movement. |

### Merge tile values

Tests: [merge-tile.test.ts](domain/variants/hexa-merge/merge-tile.test.ts).

**When:** the two tiles are combined.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D61 | Happy path / Boundary | Equal tiles 4/4 or 1024/1024. | Produce 8 or 2048 respectively. |
| D62 | Exception | Unequal tiles 2/4. | The optional merge produces no result; the direct incompatible merge rejects and compatibility is false. |

**When:** a Merge tile is created.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D63 | Exception | A value of 0, -2, 1, 3, 6 or 2.5; each has its own example. | Reject each value instead of creating a tile. |

### Hexa Relic

Tests: [hexa-relic.test.ts](domain/variants/hexa-relic/hexa-relic.test.ts).

**When:** a seeded Relic session starts.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D64 | Happy path | Seed 123 and the real factory. | Start in the playing phase with eight unmodified hand tiles and an empty board. |

**When:** the prepared hand is played.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D65 | Exception | No tile has been placed. | Reject without changing the state or emitting events. |
| D66 | Happy path | Two distant tiles placed; six unplayed tiles identified by ID and order. | Consume both placed tiles, award positive round points, clear the board and retain exactly those six unplayed tiles. |
| D67 | Happy path | The seed-77 triangle prepared with two wild-painted tiles. | Trigger Geometer, score more than 200 round points and clear the board. |
| D68 | Happy path | Three unmodified cyan tiles worth 10 each, triangle level 1 and Geometer. | Score exactly (28 + 30 + 35) × 3 = 279 round points, with the expected pattern and scoring breakdown; keep playing and clear the board. |
| D69 | Boundary | The 279-point triangle, prior round score 271 and two hands remaining. | Reach exactly 550, spend one hand, open the shop and reward four coins (three to seven); game status remains active. |
| D70 | Boundary | The same triangle with prior score 270. | Reach 549, stay in play with three coins and no shop/reward. |

**When:** the prepared tile is placed.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D71 | Happy path | The initial first tile at (0,0); separately the second tile at (2,-1) after the first is placed. | Accept each placement, associate the correct hand tile with its cell and preserve the hand until play. |

**When:** the placed pattern is detected.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D72 | Happy path | Two distant tiles. | Choose the high-tile fallback with one coordinate. |
| D73 | Happy path | The seed-77 triangle with two painted tiles. | Recognize the triangle pattern. |

**When:** the first hand tile is painted.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D74 | Happy path | A valid unplaced tile and two wild-paint charges. | Only that tile becomes wild; spend one charge, preserve other tiles and leave the previous inventory unchanged. |

**When:** the pattern pack is opened.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D75 | Happy path | The shop reached through the real seeded paint/double-hand flow. | Spend five coins, offer three choices and remain in the shop. |

**When:** the first prepared pattern upgrade is chosen.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D76 | Happy path | An opened pack whose first option upgrades a level-one pattern. | Raise it to level two without another charge, close the pack and remain in the shop. |

**When:** Geometer is sold.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D77 | Happy path | The shop after the pattern upgrade, with Geometer equipped. | Add three coins, remove that relic and free its equipment slot without exceeding the limit. |

Round score is not assumed interchangeable with the generic engine score when entering
the shop. These tests protect the reviewed round/reward rules without claiming that the
existing scoring distinction has been fixed. The 279-point oracle uses the explicit fixture,
not an arbitrary seeded hand.

### Power-up inventory

Tests: [power-up-inventory.test.ts](domain/power-up-inventory.test.ts).

**When:** a power-up charge is consumed.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D78 | Happy path | Two bombs and one hammer. | The returned inventory has no hammer charge; the original retains its hammer. |

**When:** charges are added.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D79 | Happy path | An inventory with two bombs receives three bombs. | The returned inventory has five bombs and the original remains unchanged. |

### Progress input validation

Tests: [progress-validation.test.ts](domain/progress-validation.test.ts).

**When:** a progress input value is validated.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D80 | Exception | A whitespace-only game ID. | Reject it with the expected empty-ID message. |
| D81 | Exception | A score of -5. | Reject it with the expected non-negative-score message. |
| D82 | Exception | A star award of 4 or -1, in separate examples. | Reject it with the expected 0..3-star message. |
| D83 | Exception | A level number of 0. | Reject it with the expected positive-level message. |

### Initial game progress

Tests: [game-progress.test.ts](domain/game-progress.test.ts).

**When:** progress is started.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D84 | Happy path | A player has no recorded result for the selected game. | Start with score zero and no completed levels. |

### Personal best progress

Tests: [game-progress.test.ts](domain/game-progress.test.ts).

**When:** the prepared score is recorded.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D85 | Happy path | A best score of 120 and a new score of 250. | Improve the best score to 250. |
| D86 | Boundary | A best score of 250 and a new score of 120 or 250, in separate examples. | Keep the best score at 250. |
| D87 | Happy path | A best score of 100, level 3 completed with two stars, and a new score of 200. | Improve the score to 200 without losing level 3 or its stars. |
| D88 | Exception | A fractional score of 1.5. | Reject the score. |

### Completed levels and best star ratings

Tests: [game-progress.test.ts](domain/game-progress.test.ts).

**When:** the prepared level result or results are recorded.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D89 | Happy path | Level 2 previously completed with one star; a new three-star result. | Improve level 2 to three stars. |
| D90 | Boundary | Level 2 has three stars and receives one; separately, it has two and receives two. | Keep the previous best rating in each example. |
| D91 | Happy path | Prepared results for level 5 with one star, level 2 with three, and level 5 again with two. | List completed levels as 2 then 5, count each once, and retain two stars for level 5. |
| D92 | Happy path | Score 200 and level 3 with one star; a new two-star result. | Keep score 200 and improve level 3 to two stars. |
| D93 | Happy path | Level 1 has three stars and level 4 has one; level 4 improves to two. | Keep level 1 at three stars and list completed levels 1 and 4. |
| D94 | Boundary | New progress, score zero and a zero-star completion of level 1. | Accept score zero and record level 1 as completed with zero stars. |
| D95 | Exception | A fractional level number of 1.5, or a fractional rating of 1.5 stars, in separate examples. | Reject the invalid result. |

### Move history

Tests: [move-history.test.ts](domain/engine/move-history.test.ts).

**When:** the prepared history operation is requested.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D96 | Happy path | Two recorded moves, the latest undone, and a different next move. | Record the new move, retain two undo steps and discard the abandoned redo. |
| D97 | Happy path | An opening move with its before/after random state. | Undo and redo recover the same move and its random state; the restored move can be undone again. |
| D98 | Boundary | Two moves and history limited to the latest move. | Only the second move can be undone; it becomes available for redo. |
| D99 | Boundary | Two prepared moves and undo disabled. | Retain no undo or redo steps. |
| D100 | Happy path | Two moves, one already undone. | Clearing history removes both undo and redo availability. |

### Board contents

Tests: [hex-board.test.ts](domain/board/hex-board.test.ts).

**When:** the prepared board operation is performed.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D101 | Happy path | An empty radius-two arena. | It contains 19 free cells and no pieces. |
| D102 | Exception | A piece prepared outside the arena. | Reject placement outside the board. |
| D103 | Happy path | A piece ready for a free cell; separately, an occupied cell ready to clear. | Update the new board while preserving the previous board contents. |
| D104 | Happy path | An arena with several pieces. | Clearing all pieces leaves all cells free and preserves the previous board. |
| D105 | Boundary | A single-cell board, empty or occupied, in separate examples. | Report the corresponding empty or full state. |
| D106 | Happy path | An arena with identified occupied and free cells. | Both sets account for the board without overlapping. |
| D107 | Happy path | Identified cells along each of the three hexagonal line directions. | Return each requested line with its expected cells and order. |

### Board construction across geometries

Tests: [generic-board-and-builder.test.ts](domain/board/generic-board-and-builder.test.ts).

**When:** the prepared board is built.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D108 | Happy path | A triangular board definition with starting pieces. | Build its four playable cells, retain the two starting pieces and leave the other two cells free. |
| D109 | Exception | A board definition missing its shape or topology, in separate examples. | Reject the incomplete definition. |
| D110 | Happy path | A hexagonal board definition with two starting pieces. | Build 19 cells and preserve both starting values. |
| D111 | Exception | A starting piece outside the selected board shape. | Reject the board definition. |
| D112 | Happy path | A regular triangular or hexagonal arena, in separate examples. | Build the selected shape with its starting piece. |

### Playable board shapes

Tests: [board-shape.test.ts](domain/topology/board-shape.test.ts).

**When:** the prepared board shape is created or inspected.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D113 | Boundary | A radius-zero arena. | Only its central cell is playable. |
| D114 | Happy path | Radius-two and radius-four arenas, in separate examples. | Include all boundary cells and exclude cells beyond each boundary. |
| D115 | Exception | A negative radius. | Reject the invalid arena size. |
| D116 | Happy path | A custom puzzle figure. | Its playable cells match the supplied figure. |
| D117 | Boundary | A figure definition containing a repeated cell. | Include that playable cell only once. |
| D118 | Boundary | An empty figure. | Reject a figure with no playable cells. |
| D119 | Happy path | A board shape whose returned cell list is modified by its caller. | Keep the original playable area unchanged. |

### Movement on a hexagonal board

Tests: [hex-topology.test.ts](domain/topology/hex-topology.test.ts).

**When:** the prepared movement or neighborhood query is performed.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D120 | Happy path | A piece facing east. | A clockwise turn reaches the expected adjacent position. |
| D121 | Happy path | The center and an adjacent target. | Report distance one in both directions. |
| D122 | Happy path | An interior position. | Return six distinct neighboring cells, each one step away. |
| D123 | Happy path | The center and requested adjacent directions. | Find the expected neighboring positions. |

### Playable level definitions

Tests: [level.test.ts](domain/level/level.test.ts).

**When:** the prepared level is built and its starting board is initialized.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D124 | Happy path | A valid hexagonal level with pieces, a goal and two starting cells. | Retain the level details and initialize its 19-cell board with both starting values. |
| D125 | Happy path | A valid triangular level. | Initialize the six-cell triangular board and its starting piece. |
| D126 | Exception | A definition without pieces or goals. | Reject the incomplete level. |
| D127 | Exception | A starting cell outside the level board. | Reject the invalid starting arrangement. |
| D128 | Exception | Two starting entries for the same cell. | Reject the duplicate starting position. |

### Piece supply

Tests: [piece-source.test.ts](domain/pieces/piece-source.test.ts).

**When:** the prepared piece request is fulfilled.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D129 | Happy path | A reproducible supply with known candidate pieces. | Draw available pieces from that pool while retaining the expected draw history. |
| D130 | Exception | A random piece supply with no candidates. | Reject the empty candidate pool. |
| D131 | Happy path | A finite ordered piece supply. | Return pieces in their defined order and update availability and remaining quantity. |
| D132 | Boundary | An exhausted finite supply. | Report exhaustion and reject drawing another piece. |
| D133 | Happy path | A requested tray and a known candidate pool. | Fill the tray with pool members and protect its returned contents from mutation. |
| D134 | Boundary | A request larger than the remaining finite supply. | Return only the remaining pieces. |
| D135 | Boundary | A zero-size request. | Return no pieces without consuming the supply. |
| D136 | Exception | A negative or fractional request size. | Reject the invalid quantity. |

### Turn rules

Tests: [game-rules.test.ts](domain/rules/game-rules.test.ts).

**When:** the prepared move is checked, applied or resolved.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D137 | Happy path / Exception | A free interior position, an occupied position or a position outside the board, in separate examples. | Accept only the free interior placement. |
| D138 | Happy path | An active game and a legal move. | Produce the updated game while preserving its previous state. |
| D139 | Exception | An illegal placement outside the board. | Reject the move. |
| D140 | Happy path | A prepared combo-triggering move. | Report the combo and its multiplier without altering the prepared turn result. |
| D141 | Boundary | A reached target, an exhausted board or a continuing game, in separate examples. | Resolve the status as won, lost or still active respectively. |
| D142 | Happy path | A prepared move with known score and completion metrics. | Report its exact points, multiplier and stars. |

### Turn execution and piece placement

Tests: [domain-services.test.ts](domain/services/domain-services.test.ts).

**When:** the prepared turn is executed or the prepared placement is checked.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D143 | Happy path | An active game with a prepared scoring move. | Coordinate its state update, score, events and resulting status. |
| D144 | Happy path | A piece fully contained in free hexagonal cells. | Accept the complete placement. |
| D145 | Exception | An empty footprint, repeated cell, outside cell or occupied cell, in separate examples. | Reject the invalid placement. |
| D146 | Happy path / Exception | A triangular board with either a fully free placement or an overlapping placement. | Accept the free placement and reject the overlap. |

### Lines piece variety and increasing difficulty

Tests: [quota-lines-piece-source.test.ts](domain/variants/hexa-lines/quota-lines-piece-source.test.ts).

**When:** the prepared catalog or tray sequence is requested.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| D147 | Happy path | The expanded Lines piece catalog. | Provide 25 unique pieces with footprints from one to five cells, including the required large-piece variety. |
| D148 | Boundary | Ten successive trays spanning the difficulty stages. | Increase large-piece quotas at the defined stage boundaries. |
| D149 | Happy path | Two runs with the same starting random conditions. | Provide the same sequence of trays. |

## Application

### Start a game

Tests: [game-use-cases.test.ts](application/game-use-cases.test.ts).

**When:** the prepared game is started.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A01 | Happy path | A valid initial game. | Return an active state with zero score and moves. |
| A02 | Exception | An initial state already marked won. | Report the exact terminal-start error and leave the engine unstarted. |

### Apply a move

Tests: [game-use-cases.test.ts](application/game-use-cases.test.ts).

**When:** the prepared move is submitted.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A03 | Happy path | An active game and a placement at (0,0), piece-1, worth 20 points. | Return success, increase score to 20 and move count to 1, and remain active. |
| A04 | Exception | A placement outside the board. | Return INVALID_MOVE without changing the game. |
| A05 | Exception | The random source fails during the placement. | Propagate the expected random-source error and preserve the previous state/randomness. |

### Navigate game history

Tests: [game-use-cases.test.ts](application/game-use-cases.test.ts).

**When:** the prepared history operation is requested.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A06 | Happy path | An opening move worth 15 points. | Undo restores the initial game; undo is unavailable and redo available. |
| A07 | Happy path | The same opening move already undone. | Redo restores its state and random roll with move count 1; undo is available and redo unavailable. |
| A08 | Exception | A single-move history with no previous move. | Return NOTHING_TO_UNDO without changing state; neither undo nor redo is available. |

### Record game progress

Tests: [record-progress-use-case.test.ts](application/record-progress-use-case.test.ts).

**When:** the finished result is recorded.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A09 | Happy path | A victory with 250 points, level 1 and three stars, without previous progress. | Return a saved new record with score 250 and one completed three-star level; persist the score and completion. |
| A10 | Boundary | A record of 500 points and three stars; a weaker victory with 300 points and two stars. | Retain 500/three stars in the response and saved progress, without a write or new record. |
| A11 | Happy path | A defeat with 120 points and level 2, after a record of 100. | Save/return the improved score, but do not complete the level. |
| A12 | Exception | A 400-point victory after a record of 100, but saving fails. | Return calculated progress of 400 and its persistence error with saved=false; storage remains at 100. |

**When:** progress is requested to be recorded before the game ends.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A13 | Exception | An active game with 50 points. | Reject with the expected still-in-progress error, return no result and perform no save. |

### Load variant levels

Tests: [load-variant-levels.use-case.test.ts](application/load-variant-levels.use-case.test.ts).

**When:** the selected variant level is loaded.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A14 | Happy path | The primary in-memory source provides Fit level 3 of 15. | Return Fit, the selected level, total 15 and source primary. |
| A15 | Exception / Recovery | The primary source fails with HTTP 503 and the fallback provides Sort level 2 of 10. | Return Sort, the selected level, total 10 and source fallback. |

### Online scope

The following online scenarios use controlled in-memory collaborators. Match outcomes are confirmed
inputs, not a duplicate of backend settlement rules; they do not certify a live server or phone.
The online application cases continue the shared numbering at A16.

### Online match

Tests: [sort-match.test.ts](application/online/sort-match.test.ts). The client receives match snapshots
and confirmed outcomes; these are not server-side rules tests.

**When:** a player invites an accepted friend.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A16 | Happy path | An accepted friend is selected. | The invitation is sent for that friendship. |

**When:** a player attempts a move during the countdown or after the deadline.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A17 | Boundary | The match is counting down and a move is attempted. | The move is ignored and the shared scores remain unchanged. |
| A18 | Boundary | The match deadline has passed. | Further moves are locked and scores remain unchanged. |

**When:** players join a shared challenge and make moves.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A19 | Happy path | Both players use the same match snapshot. | Both receive identical offered stacks and the match scores are observable. |
| A20 | Boundary | A player reaches the solo goal during an online match. | The match continues and the confirmed score is retained. |
| A21 | Boundary | The last move is undone after scoring. | The lower confirmed total is sent. |
| A22 | Exception | A one-cell match runs out of legal moves. | The exhausted player loses and the opponent wins without another move. |

**When:** a player reconnects or the match cannot be safely restored.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A23 | Recovery | A player rejoins after making a move. | The board and original deadline are restored. |
| A24 | Exception | The replay checkpoint needed to restore a board is missing. | The client does not restart the match without a board. |
| A25 | Session boundary | The active account changes while persistence is pending. | The old session's pending match command is discarded. |
| A26 | Recovery | The leading player forfeits after a score is confirmed. | The forfeiting player sees a loss result. |
| A27 | Happy path | The server confirms equal player totals. | The client presents a draw. |
| A28 | Boundary | Only one player is ready during setup. | The match waits; the unready player cannot move. |
| A29 | Concurrency | An older poll completes after a newer move. | The newer score remains visible and play can continue. |
| A30 | Concurrency | A delayed response arrives after the clock has expired. | The clock stays expired and the accepted move remains recorded. |
| A31 | Exception | Storage discards a write needed to recover the board. | The client does not submit an unrecoverable move. |

### Confirmed results and campaign integration

Tests: [online-composition.test.ts](infrastructure/online/online-composition.test.ts). These scenarios
check how the client composes a confirmed online result with ranking and campaign progress; they do not
calculate or validate server game rules.

**When:** the player abandons or reopens a confirmed loss.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A32 | Result | A cleared stack is abandoned. | The retained score is ranked once and campaign progress is unchanged. |
| A33 | Result | A player reopens a loss caused by having no moves. | The retained score is ranked once and campaign progress is unchanged. |

**When:** time expires and the player reopens the result.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A34 | Result | The confirmed final result is a win with scores 221 and 77. | The winner's 221 is ranked once; campaign progress is unchanged. |
| A35 | Result | The confirmed final result is a draw at 120 points. | The tied score is ranked once; campaign progress is unchanged. |

**When:** a player signs out during the match.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A36 | Session boundary | A match is open and the player signs out. | The match is hidden. |

## Online technical and adapter scenarios

These tests pin selected UI, persistence and session-isolation behavior. They are deliberately separate
from the application case catalogue because they exercise framework or storage boundaries.

**When:** the player opens Online Sort from the friend list.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| T01 | UI integration | An accepted friend is shown in the online panel. | The player can invite them and sees the match countdown without a pause control. |

**When:** the active progress scope changes during an operation.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| T02 | Adapter / session isolation | Alice's local progress exists; the active scope changes to Bob. | Bob cannot read Alice's progress; clearing Alice and legacy keys removes those entries. |
| T03 | Adapter / delayed response | A guest reads locally, then Alice's remote read is delayed until the scope changes to Bob. | Guest operations skip remote calls; Alice's stale response is discarded and not written to Bob's scope. |
| T04 | Adapter / delayed write | Alice's local save is pending when the scope changes. | The pending save remains associated with Alice, not the newly active account. |

**When:** match history is restored across sign-out or a delayed hydration.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| T05 | Adapter / session isolation | Alice's history is hydrated, then the active scope changes to Bob. | Bob sees no Alice or legacy history, and those old keys are cleared. |
| T06 | Adapter / delayed response | Alice's history hydration completes after switching to Bob. | Alice's late history is discarded and nothing is written to Bob's scope. |

The adapter cases link to [local-persistence.test.ts](adapters/local-persistence.test.ts) and
[persistent-match-history.test.ts](adapters/persistent-match-history.test.ts); the UI case links to
[online-sort.test.tsx](infrastructure/online/online-sort.test.tsx). Other tests in those files remain
outside this scoped catalogue.

## Scope and separate checks

- The catalogue covers the reviewed engine, five variants, board/shape/movement, history,
  level, piece supply, progress, inventory, turn rules/services and scoped application stories.
  It does not claim exhaustive coverage of every possible rule or every source file. Technical
  value, geometry, random-generator and composition contracts are listed separately below.
- Gameplay/application unit scenarios use real subjects with deterministic in-memory ports.
  Their success does not demonstrate actual phone storage, HTTP synchronization, Render,
  MongoDB, audio, gestures or visual rendering.
- Technical/transversal, adapter, composition, UI, infrastructure, architecture and startup
  checks remain identifiable. They are not extra gameplay rules and have not been deleted
  to make the business catalogue smaller.
- A catalogue row may group several concrete tests. No fixed test total is embedded here:
  inspect the runner output for the actual checked-out revision.
- Online match, confirmed-result and session-isolation cases are included above; their Testing APIs
  are documented under [support/online/](support/online/README.md).

| Separate subject | Existing coverage |
| --- | --- |
| [Engine value objects](technical/engine/engine-value-objects.test.ts) | Undo-limit and random-snapshot validation, failure messages and equality. |
| [Board/engine construction](technical/board/board-engine-contracts.test.ts) | Generic engine/board wiring, lifecycle contracts and missing regular-geometry factory. |
| [Shape modifiers](technical/topology/board-shape-modifier.contract.test.ts) | Shape translation and composition contracts. |
| [Coordinate values](technical/topology/hex-coord.test.ts) | Axis balance, arithmetic, equality and normalization. |
| [Topology geometry](technical/topology/hex-topology.contract.test.ts) | Direction/opposite pairs, full rotations, distance invariants, projections and axes. |
| [Level values](technical/level/level-values.test.ts) | Level identifier equality and goal validation. |
| [Seeded generator](technical/random/seeded-random.test.ts) | Repeatability, number ranges, invalid parameters and exact snapshot replay. |
| [Lines quota composition](technical/variants/hexa-lines-quota-composition.test.ts) | Variant factory supplies the quota source and initial tray. |
| [Lines catalog/Builder](technical/variants/hexa-lines-catalog.test.ts) | The 25-piece catalog and duplicate-cell rejection. |
| [Fit source/catalog](technical/variants/hexa-fit-catalog.test.ts) | Fixed order/exhaustion, the 15 level definitions and progressive size/piece counts. |
| [Sort source/catalog](technical/variants/hexa-sort-catalog.test.ts) | Deterministic source and actual level configuration checks. |
| [Merge geometry/source/genericity](technical/variants/hexa-merge-technical.test.ts) | Six disjoint partitions, exact east/west center order, repeated-seed draws of twos/fours and fake mergeable tokens. |
| [Relic configuration](technical/variants/hexa-relic-config.test.ts) | Targets 550/1400/1210/1390/6360, four literal frozen cells, one-hand/hidden-color bosses and 19/21/23-cell shapes. |
| [Local level adapters](technical/adapters/local-level-sources.test.ts) | Real local Fit/Sort catalog responses, separately from application doubles. |
| [Mode registry adapter](technical/adapters/game-mode-registry.test.ts) | Lookup, unknown/duplicate errors, public descriptor values, registration order, fifth-mode extension and DIRECT/LEVELS kinds. |
| [Individual aspects](technical/application/aop-aspects.test.ts) | Logging, timing/clamping, report/rethrow/recovery and autosave; rejected and thrown moves are separate stories. |
| [Standard pipeline](technical/application/standard-use-case-aspect-pipeline.test.ts) | Returned result, exact duration logs and error reporting. |
| [Real composition](technical/composition/standard-game-pipeline.test.ts) | Existing real starts and pipeline logs for the four original classic variants. Its task boundary stays technical, not a business-unit guarantee. |

Run the retained categories explicitly when reviewing their boundaries:

```sh
npx --no-install jest test/technical --runInBand
npx --no-install jest test/adapters --runInBand
npx --no-install jest test/infrastructure --runInBand
npm run test:arch -- --runInBand
npm run test:startup
```

These commands retain the current runner configuration. No live account, remote service or
real player data is required for the reviewed business-unit scenarios.

## Folder guides

- [_support/](_support/README.md)
- [adapters/](adapters/README.md)
- [application/](application/README.md)
- [architecture/](architecture/README.md)
- [domain/](domain/README.md)
- [infrastructure/](infrastructure/README.md)
- [support/](support/README.md)
- [technical/](technical/README.md)
- [tooling/](tooling/README.md)
