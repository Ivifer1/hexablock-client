# Change record: feat/sort-online-match

Status: APPROVED

Author(s): Ivifer Pita with Codex

Date: 2026-12-11

## Spec and traceability

Review the [online Sort use case](../../specs/use-cases/UC-ONLINE-sort-match.md) first.
It builds on UC-002, UC-003, UC-008 and UC-009, the existing Sort rules (FR-014–FR-017),
seeded randomness (NFR-001), isolated testing (NFR-002) and the shared engine (C-001).
This document proposes a design, not a change to solo Sort.

## Problem

Two friends need independent boards, identical starting conditions and one 180-second clock.
The solo controller loads level presets, handles goal completion and reports personal progress.
Using the live solo session for a match could change personal records or end play too early.

## Proposed design

The **agreed rules** are in the use case. The following types and HTTP contract are **proposals**.

| Type | Layer | Responsibility |
| --- | --- | --- |
| Online match use cases | Application | Coordinate invitations, readiness, play windows and ordered score updates using ports. |
| IOnlineMatchGateway, IOnlineCheckpoint | Application | Describe participant operations and recovery without HTTP or device storage. |
| HttpOnlineMatchGateway | Adapters | Use the authenticated HttpClient, check response shape and map server errors. |
| OnlineSortMatchController | Adapters | Own one isolated engine session, present server state and invalidate stale work. |
| Online replay store | Adapters | Persist moves, undo and pending submissions by player and match through IKeyValueStoragePort. |
| PointsScreen, online match view, CompositionRoot | Infrastructure | Wire the friends entry, countdown, board, timer and results in both supported languages. |

### Proposed HTTP exchange

Paths are relative to the existing `/api/v1` base. Use authenticated HTTP polling, not a new socket dependency.

| Request | Meaning |
| --- | --- |
| `POST /matches` with `{ matchId, friendshipId, levelId }` | Invite through an accepted friendship. The server resolves the opponent; the client does not supply a player identity. |
| `GET /matches` | Discover invitations and resumable matches for the signed-in player. |
| `GET /matches/:matchId` | Refresh the participant view, challenge, server time, scores and result. |
| `PUT /matches/:matchId/ready` | Confirm readiness; the invitee's readiness also accepts the invitation. |
| `PUT /matches/:matchId/score` with `{ sequence, score, finished }` | Send the latest total, including a lower total after undo or the final total on board exhaustion. |
| `PUT /matches/:matchId/abandon` | Explicitly forfeit. A timeout or background transition is not this command. |

Use a unique UUID as `matchId` and preserve it across creation retries. Creating the match does
not mark the host ready. The list returns `{ matches: [...] }` for waiting, countdown and playing
matches; read a specific ID to recover a result after expiry. Ready and abandon have no body.

Each match includes `id`, `revision`, the immutable `level`, the overriding match `seed`, `status`,
`serverNow`, `startsAt`, `deadlineAt`, `players` and `winnerId`. Times are UTC ISO timestamps;
start and deadline are null until scheduled. Each player has `userId`, `ready`, `sequence`, `score`,
`finished` and `abandoned`. Resolve the signed-in ID via the existing `GET /auth/me` in the same
session, not the display name. A null winner means a draw only when status is `finished`.

The server verifies membership and schedules a three-second countdown once both are ready.
The deadline is exactly 180 seconds after the start. Use server time and the
injected clock to display the countdown; refresh on foreground and reconnect. Only the server
accepts scores and decides the result. At or after the deadline, do not send another move total to the match.

### Play and recovery

1. Build an isolated GameEngine with HexaSortVariantFactory and the agreed seed. Use only the
   snapshot, not local level overrides. Configure free play without a reachable solo clearance
   target; keep ordinary scoring, cascades, board exhaustion and single-move undo unchanged.
2. Reuse HexStackBoardSvg and SortStackTray. Do not offer pause or restart. Freeze the local board
   on its terminal move. The server ends the match immediately with a loss for the player who
   ran out of moves, regardless of their score. Neither player can keep playing.
3. Record moves and undo in an online-only checkpoint. Sequence each accepted local change.
   Start at sequence 1. Retry an uncertain submission with the same sequence and payload.
   Ignore stale polls and reconcile conflicts against the latest server revision.
4. On reconnect, verify the player, challenge and server sequence before replaying the checkpoint.
   Never restart the clock. If replay is unsafe, preserve the confirmed score and report the failure.
5. Bind requests to the session generation. Invalidate queued commands and polling on sign-out or
   account change; recheck identity immediately before dispatch and discard obsolete responses.
   Store no credentials in checkpoints. Never call solo progress or history writers.
6. When the server settles a match, submit only the signed-in player's retained positive score
   through UC-009. Do not include a campaign level, even if the challenge came from one.

## Clean Architecture and SOLID

Dependencies point inward: infrastructure → adapters → application → domain. CompositionRoot
injects the HTTP and checkpoint adapters and the existing IClockPort. The use cases depend on
these ports, not React, storage or HTTP (DIP). The gateway translates transport failures; the
controller presents the match (SRP). An online setup composes existing rules rather than adding
a variant branch to GameEngine or editing the solo flow (OCP).

## Design patterns

| Pattern | Participants | Why reuse it |
| --- | --- | --- |
| Abstract Factory | HexaSortVariantFactory → rules, source, scoring, undo limit | Keeps both players on the same family of policies without copying Sort. |
| Strategy | GameEngine → HexaSortRules and HexaSortScoringPolicy | Preserves ordinary move resolution and scoring without network logic in the engine. |

## Extensibility and infrastructure independence

Another competition would supply its own challenge mapping and presentation, not a new engine.
Replacing polling or device storage changes adapters, not game rules or the application ports.

## Alternatives considered

- WebSockets could reduce update latency but require new connection and deployment handling.
  Polling reuses the authenticated client; the opponent's displayed score may lag.
- Replaying local moves avoids server-side board simulation. It does not detect cheating or
  recover lost device data. The server compares accepted totals, not reconstructed moves.

## Test plan

Use deterministic clocks, seeded real Sort engines and in-memory port doubles. No live accounts.

| Scenario | Proposed test | Level |
| --- | --- | --- |
| Accepted friendship | should_send_friendship_id_when_inviting_a_friend | HTTP adapter |
| Countdown and deadline | should_reject_moves_when_outside_the_server_play_window | Application |
| Shared challenge | should_offer_identical_stacks_when_players_use_the_same_snapshot | Engine adapter |
| Free play | should_continue_when_the_solo_goal_is_reached | Engine adapter |
| Undo | should_send_the_lower_total_when_the_last_move_is_undone | Application |
| Terminal board | should_end_the_match_in_a_loss_when_a_player_runs_out_of_moves | Controller |
| Result | should_show_a_draw_when_the_server_confirms_equal_totals | UI |
| Reconnect | should_restore_the_board_and_original_deadline_when_rejoining | Controller |
| Ordering | should_keep_the_newer_score_when_an_older_poll_finishes_last | Controller |
| Account switch | should_discard_pending_commands_when_the_session_changes | Controller |
| Abandonment | should_show_a_loss_when_the_leading_player_forfeits | UI |
| Isolation | should_rank_the_retained_score_without_campaign_progress_when_a_player_abandons | Composition |
| Settlement | should_rank_the_retained_score_once_when_a_player_reopens_a_loss_by_board_exhaustion | Composition |
| Deadline win | should_rank_the_winner_once_when_time_runs_out | Composition |
| Deadline draw | should_rank_the_tied_score_once_when_time_runs_out | Composition |
| Sign-out | should_hide_the_match_when_the_player_signs_out | Composition |

## Implementation notes

- From Points → Friends, an authenticated player opens Online Hexa Sort, chooses an initial board
  and challenges an accepted friend. Reopen the same panel to find invitations or the last match.
  The invitee's ready action accepts the invitation. Both players must be ready.
- `OnlineSortMatchController` binds one session and a private instance of the existing `GameEngine`.
  `HttpOnlineMatchGateway` maps the snapshot without local preset overrides and replaces the
  solo goal with an unreachable value for these three minutes. No existing Sort logic changed.
- `PlayOnlineMatch` replays accepted actions with the seeded engine and ordinary undo limit.
  Each turn waits for a checkpoint write and read-back before submission. This extra device read
  catches silent quota failures in the shared storage adapter. A missing or inconsistent checkpoint
  blocks recovery rather than restarting a partially played board.
- `OnlineSortPanel` polls every two seconds and on foreground. Its timer estimates server time
  between responses. Stale replies cannot reset the clock. One unacknowledged move can be retried
  with its original sequence after reconnecting. A slow connection therefore delays the next turn.
- The backend adjudicates totals; there is no move-level anti-cheat. Losing local device data
  prevents board reconstruction. Online play stays separate from solo progress and history.
- `OnlineSortMatchController` reports the signed-in participant's final server score only after
  settlement. `CompositionRoot` reuses the decorated `SubmitGameScoreUseCase` without a level ID.
  A set of match IDs per session avoids repeat submissions when reopening the result. As in
  other modes, submission is best effort, not a delivery guarantee across network failures or restarts.

## Verification

### Leaderboard integration

- Before wiring the generic submission, abandonment and board exhaustion each lacked a score
  submission. Both cases and sign-out passed after wiring. Removing deduplication, adding a level,
  selecting the wrong participant or ranking before settlement broke the tests. An equivalent
  duplicate check passed.
- Two additional probes caught omitted winner and draw submissions, including a second-seat
  win. Rereading the same participant score kept all five result scenarios green.
- The online and leaderboard suites passed 28 tests. The full run passed 645 Jest tests in 92
  suites and 19 startup checks. Typechecking passed. Focused lint reported the same four duplicate
  import warnings in `CompositionRoot` as before, with no errors. No live service was contacted.

### Original match implementation

- Focused Jest: 18 tests passed across match behaviour, composition and the friends entry.
  The initial 12 behaviour scenarios failed against an empty controller. Later failing cases exposed
  stale clock samples and silently discarded device writes. The seeded two-stack example scores
  150: five transferred tiles, one cleared stack and one cascade bonus.
- Isolated checks detected 17 deliberately broken behaviours. Equivalent deadline and read-back
  comparisons kept the focused suite green.
- `npm test -- --runInBand`: 19 startup checks and 641 Jest tests in 92 suites passed.
  `npm run typecheck` passed. `npm run lint` found the pre-existing duplicate `BoardBounds`
  export in `src/infrastructure/game/dragInteraction.ts` (lines 21 and 166) and nine warnings.
  No lint error came from online match code.
- Independent review, live two-device play and deployment are not covered by those checks.
  All client scenarios used injected in-memory HTTP and storage substitutes.

## AI usage

Codex drafted the use case and proposal, then implemented the approved three-minute match,
replay, friends UI and tests. The initial test doubles allowed play after one board ran out of
moves. They now model immediate defeat with the final score retained for the leaderboard.
The solo target does not end the competition. Timing and recovery checks were added
after testing stale responses and silent storage failures.

## Client delivery slices (2026-12-12)

The first PR adds delayed-session regression coverage on current dev. This
second PR contains the online gateway, checkpoint, session controller and
application stories, without exposing a UI entry point. A third PR will connect
the panel, composition and confirmed-result ranking. Historical checks in this
record refer to the original complete candidate, not these delivery slices.
Current dev guest, offline-catalog and authentication behavior is preserved.

The third delivery connects the online panel and confirmed-result ranking while
retaining current dev local campaign level sources, ephemeral guest sessions
and the latest authentication UX. It does not change dependencies, app version
or deployment settings. The original online branch and Expo preview remain intact.
