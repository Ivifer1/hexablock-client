# Online Sort client test catalogue

This catalogue covers the online Sort tests present in this branch. Application scenarios exercise the
client's response to match outcomes; they do not run the backend's game rules. Technical rows identify
selected UI and persistence regressions, not exhaustive adapter coverage. These tests use controlled
in-memory collaborators and do not prove behavior against a live server or on a phone.

## Run

From the client repository, with dependencies installed:

```sh
npx --no-install jest test/application/online test/infrastructure/online test/adapters/local-persistence.test.ts test/adapters/persistent-match-history.test.ts --runInBand
npm test -- --runInBand
npm run typecheck
npm run lint
```

Read the scenario first, then its test-only [Testing APIs](support/online/README.md). Application
scenarios use business-language Given/When/Then; UI and persistence details stay in their technical
tests.

## Domain

There is no separate online-domain suite in this client catalogue. Shared Sort gameplay rules
remain in [hexa-sort.test.ts](domain/variants/hexa-sort/hexa-sort.test.ts); the online application
scenarios below consume confirmed match outcomes rather than reproducing server settlement rules.

## Application

### Online match

Tests: [sort-match.test.ts](application/online/sort-match.test.ts). The client receives match snapshots
and confirmed outcomes; these are not server-side rules tests.

**When:** a player invites an accepted friend.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A01 | Happy path | An accepted friend is selected. | The invitation is sent for that friendship. |

**When:** a player attempts a move during the countdown or after the deadline.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A02 | Boundary | The match is counting down and a move is attempted. | The move is ignored and the shared scores remain unchanged. |
| A03 | Boundary | The match deadline has passed. | Further moves are locked and scores remain unchanged. |

**When:** players join a shared challenge and make moves.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A04 | Happy path | Both players use the same match snapshot. | Both receive identical offered stacks and the match scores are observable. |
| A05 | Boundary | A player reaches the solo goal during an online match. | The match continues and the confirmed score is retained. |
| A06 | Boundary | The last move is undone after scoring. | The lower confirmed total is sent. |
| A07 | Exception | A one-cell match runs out of legal moves. | The exhausted player loses and the opponent wins without another move. |

**When:** a player reconnects or the match cannot be safely restored.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A08 | Recovery | A player rejoins after making a move. | The board and original deadline are restored. |
| A09 | Exception | The replay checkpoint needed to restore a board is missing. | The client does not restart the match without a board. |
| A10 | Session boundary | The active account changes while persistence is pending. | The old session's pending match command is discarded. |
| A11 | Recovery | The leading player forfeits after a score is confirmed. | The forfeiting player sees a loss result. |
| A12 | Happy path | The server confirms equal player totals. | The client presents a draw. |
| A13 | Boundary | Only one player is ready during setup. | The match waits; the unready player cannot move. |
| A14 | Concurrency | An older poll completes after a newer move. | The newer score remains visible and play can continue. |
| A15 | Concurrency | A delayed response arrives after the clock has expired. | The clock stays expired and the accepted move remains recorded. |
| A16 | Exception | Storage discards a write needed to recover the board. | The client does not submit an unrecoverable move. |

### Confirmed results and campaign integration

Tests: [online-composition.test.ts](infrastructure/online/online-composition.test.ts). These scenarios
check how the client composes a confirmed online result with ranking and campaign progress; they do not
calculate or validate server game rules.

**When:** the player abandons or reopens a confirmed loss.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A17 | Result | A cleared stack is abandoned. | The retained score is ranked once and campaign progress is unchanged. |
| A18 | Result | A player reopens a loss caused by having no moves. | The retained score is ranked once and campaign progress is unchanged. |

**When:** time expires and the player reopens the result.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A19 | Result | The confirmed final result is a win with scores 221 and 77. | The winner's 221 is ranked once; campaign progress is unchanged. |
| A20 | Result | The confirmed final result is a draw at 120 points. | The tied score is ranked once; campaign progress is unchanged. |

**When:** a player signs out during the match.

| Case | Type | Given | Then |
| --- | --- | --- | --- |
| A21 | Session boundary | A match is open and the player signs out. | The match is hidden. |

## Technical and adapter scenarios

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
