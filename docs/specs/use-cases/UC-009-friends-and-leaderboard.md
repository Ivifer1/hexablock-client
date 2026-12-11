# UC-009 Manage friends and view friends leaderboard

| Field | Value |
| --- | --- |
| ID | UC-009 |
| Primary actor | Player |
| Goal | Invite friends, accept/decline incoming invitations, and view personal + friends leaderboards for any registered game mode. |
| Status | Draft |
| Linked requirements | FR-012, FR-013, C-001, C-002 |
| Entities | GameModeDescriptor, LeaderboardEntry, FriendRelationship |

## Preconditions

- Game modes are registered in `IGameModeCatalog` (`GameModeRegistry`).
- For remote friend invitations and leaderboard reads, the player is signed in (guests see a sign-in CTA).

## Trigger

- The player opens the Points / Ranking tab (`PointsScreen`) and switches to `Ranking` or `Amigos`.

## Main success scenario

1. **View Friends Leaderboard:** The player selects the `Ranking` segment in `PointsScreen`, picks any registered mode from the dynamic `IGameModeCatalog` selector (and a level if `progressDescriptor === 'levels'`), and toggles `Amigos` (default) or `Global`.
2. The client calls `LoadLeaderboardUseCase.execute({ gameId, levelId, audience })` via `ILeaderboardGateway`.
3. The screen displays ranked entries (`rank`, `username`, `score`, highlighting the signed-in player) or a clean empty state.
4. **Manage Friends:** The player selects the `Amigos` segment, enters a friend's `username`, and taps "Enviar invitación".
5. The client calls `ManageFriendsUseCase.sendInvitation(username)` via `IFriendsGateway` and refreshes the friends & pending invitations lists.
6. Incoming invitations show "Aceptar" and "Rechazar" actions; accepted friends show a "Quitar" action.
7. **Automatic score submission:** Whenever a game finishes (generic across all modes via `CompositionRoot`), `SubmitGameScoreUseCase` submits the score through `ILeaderboardGateway` (decorated with AOP logging/error handling) so all modes feed the leaderboard automatically.

## Alternative flows

- **A1 — Guest player:** `Ranking` and `Amigos` show a clean Design System card inviting the player to sign in (`AppButton` → `AuthScreen`).
- **A2 — Adding a new game mode:** Registering a new mode in `DEFAULT_HOME_MODE_REGISTRATIONS` automatically adds it to the leaderboard mode selector with zero UI or use-case edits.

## Business rules

- BR-009-1: The leaderboard selector is populated exclusively from `IGameModeCatalog.findAll()`; never hardcode game IDs in UI or use cases.
- BR-009-2: Score submission uses the mode's `remoteGameId` from `GameModeDescriptor` so every mode built on the generic engine feeds the leaderboard consistently.
- BR-009-3: Pending friend invitations display a badge count on the `Amigos` tab when incoming requests exist.
