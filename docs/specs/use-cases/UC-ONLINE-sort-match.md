# Play a three-minute online Hexa Sort match

Status: PROPOSED

Two signed-in friends play on separate boards with the same starting challenge.
At the deadline, the higher score wins. Running out of moves or abandoning ends the match
earlier in a loss. The solo level's clearing target does not decide or end a match.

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
5. If the match reaches 180 seconds, the server compares the last
   accepted totals. Each player sees the final scores and the result: win, loss or draw.

## Agreed rules and alternative flows

- **No legal moves (step 4):** the match ends immediately. The player who runs out of moves
  loses even if ahead on points. The opponent wins. Both retain their scores and neither can
  play or undo another move.
- **Undo:** only the latest move can be undone under the existing Sort restriction. The latest score
  can be lower than a previous total. No move or undo is available once the board has finished.
- **Tie (step 5):** equal scores at the deadline produce a draw.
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

After the server confirms the result, each signed-in player submits their own final positive
score to the Sort leaderboard, including a score retained after board exhaustion or abandonment.
Only a server-confirmed result triggers submission. Reopening it in the same session does
not submit it again. The match does not complete a campaign level or update solo progress or
history. An unsuccessful invitation or failed recovery does not submit a score.

## Review

The [client design proposal](../../ai/change-records/feat__sort-online-match.md) describes the
transport, recovery limits and tests to review before implementation.
