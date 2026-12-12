# Play a three-minute online Hexa Sort match

Status: PROPOSED

Two signed-in friends play on separate boards with the same starting challenge.
The higher final score wins. The solo level's clearing target does not decide or end a match.

| Field | Value |
| --- | --- |
| Primary actor | Player |
| Related flows | [Authenticate](UC-008-authenticate-player.md), [Friends](UC-009-friends-and-leaderboard.md), [Apply a move](UC-002-apply-move.md), [Undo](UC-003-undo-redo-move.md) |
| Existing foundations | FR-014–FR-017 (solo Sort), NFR-001–NFR-002, C-001, C-004 |
| Entities | Level, ColorStack, GameState, Score / HighScore, Progress |

Online competition is an extension. The references above describe existing foundations, not a
requirement in the original brief to provide multiplayer.

## Preconditions and trigger

Both players are authenticated and already friends. One challenges the other to Hexa Sort
from the friends view. A pending friend request is not an accepted friendship.

## Main success scenario

1. The invited player accepts the match. Both players indicate readiness.
2. Both receive the same board setup, seeded stack sequence and countdown. Neither can move early.
3. At the shared start, each plays independently. The screen shows both scores and time remaining.
4. Players use ordinary Sort placements, cascades, scoring and single-move undo. Clearing stacks
   earns points, but completing the original level goal does not stop free play.
5. At 180 seconds, or earlier if both boards have finished, the server compares the last
   accepted totals. Each player sees the final scores and the result: win, loss or draw.

## Agreed rules and alternative flows

- **No legal moves:** that board stops immediately. Its score remains in contention; the other
  player continues until their board also stops or time expires. Neither can restart a finished board.
- **Undo:** only the latest move can be undone under the existing Sort restriction. The latest score
  can be lower than a previous total. No move or undo is available once the board has finished.
- **Tie:** equal final scores produce a draw, not a time-based tiebreaker.
- **Interruption:** there is no pause. Reconnecting before expiry resumes the same match with
  the original deadline. Losing connectivity is not an explicit forfeit.
- **Explicit abandonment:** the player who abandons loses, regardless of the score.

## Proposed handling of failures

- If the session changes, stop the previous player's requests and hide their board. Do not submit
  their pending score with another player's credentials.
- On a network interruption, refresh the match before resuming. After expiry, show the server's
  result rather than accepting late moves or awarding unconfirmed points.
- If an in-progress board cannot be recovered safely, report that it cannot be restored.
  Never substitute a fresh board, another player's moves or a different challenge.

## Postconditions

The match result is separate from solo progress, personal bests, history and leaderboards.
An unsuccessful invitation or failed recovery must not alter any of these records.

## Review

The [client design proposal](../../ai/change-records/feat__sort-online-match.md) describes the
transport, recovery limits and tests to review before implementation.
