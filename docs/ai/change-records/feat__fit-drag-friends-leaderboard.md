# Change record: feat/fit-drag-friends-leaderboard

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Sebastian with Antigravity (Gemini 4 Neon)
Date: 2026-12-10

## Spec and traceability
- Use cases: UC-009 (Manage friends and view friends leaderboard), UC-010 (Drag-and-drop piece placement in Hexa Fit)
- Requirements: FR-002, FR-012, FR-013, C-001, C-002, C-003, C-004, C-005
- Business rules covered: BR-009-1..3, BR-010-1..2

## Problem
1. Hexa Fit piece dragging is unreliable and frustrating because `FitPieceCard` recreates `PanResponder` on every render inside a horizontal `ScrollView`, lacks centroid offset alignment, bounds checking, preview throttling, and direct board slide preview — all of which already work smoothly in Hexa Lines.
2. Players cannot add friends or view a friends leaderboard across all HexaBlock Suite modes, and completed games do not yet submit scores to `/api/v1/scores`.

## Proposed design
1. **Shared drag-and-drop infrastructure (`src/infrastructure/game/`):** Promote `createStablePieceDragController`, `BoardBounds`, and centroid-adjusted axial hit-testing helpers to `dragInteraction.ts` so both `GamePlayScreen` (Hexa Lines) and `HexaFitPlayScreen` (Hexa Fit) share one gesture pipeline, plus wire `useBoardTouchPreview` and `scrollEnabled={!isDragging}` in `FitPieceTray`.
2. **Generic Friends & Leaderboard vertical slice (`application` + `adapters` + `infrastructure`):** Declare `ILeaderboardGateway` and `IFriendsGateway` ports in `application/ports`, implement generic use cases (`LoadLeaderboardUseCase`, `SubmitGameScoreUseCase`, `ManageFriendsUseCase`) driven purely by `IGameModeCatalog` (zero variant conditionals), implement HTTP adapters in `adapters/http/`, wrap score submission & leaderboard reads with existing AOP decorators in `CompositionRoot`, and extend `PointsScreen` with clean `Mis puntos | Ranking | Amigos` tabs following the Design System.

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `createStablePieceDragController` & `computePieceCentroidSvgOffset` | Shared helper | `infrastructure/game` | Provides stable PanResponder drag/tap handling and centroid-aligned axial hit-testing for both Hexa Lines and Hexa Fit. |
| `FitPieceTray` & `HexaFitPlayScreen` | UI components (updated) | `infrastructure/game` | Uses shared stable drag controller, locks ScrollView while dragging, wires `useBoardTouchPreview`, and fixes floating ghost positioning. |
| `LeaderboardEntry`, `LeaderboardView`, `FriendSummary`, `FriendsOverview` | DTOs | `application/dtos` | Defines immutable view models for leaderboards and friend relationships. |
| `ILeaderboardGateway`, `IFriendsGateway` | Ports | `application/ports` | Declares intent-named contracts for reading/submitting scores and managing friend invitations. |
| `LoadLeaderboardUseCase` | Use Case | `application/use-cases` | Loads global or friends leaderboard for any `GameId` (and optional `levelId`) registered in `IGameModeCatalog`. |
| `SubmitGameScoreUseCase` | Use Case | `application/use-cases` | Submits a finished game's score to `ILeaderboardGateway` using the mode's generic descriptor. |
| `ManageFriendsUseCase` | Use Case | `application/use-cases` | Orchestrates listing friends, sending invitations, accepting/declining requests, and removing friends. |
| `HttpLeaderboardGateway`, `HttpFriendsGateway` | HTTP Adapters | `adapters/http` | Communicates with `/api/v1/leaderboard/:gameId`, `/api/v1/scores`, and `/api/v1/friends/*` via `HttpClient`. |
| `LeaderboardPanel`, `FriendsPanel` | UI components | `infrastructure/points` | Renders the Design System `Ranking` and `Amigos` tabs inside `PointsScreen`, driven dynamically by `IGameModeCatalog`. |
| `CompositionRoot` | Composition Root (updated) | `infrastructure` | Wires HTTP gateways, AOP-decorated use cases, and generic score submission on game completion. |

## Clean Architecture
- Dependency directions: `infrastructure → adapters → application → domain`.
- `application` defines `ILeaderboardGateway`, `IFriendsGateway`, DTOs, and use cases with zero React/Expo/HTTP imports.
- `adapters/http` implements the gateways using `HttpClient`.
- `infrastructure` renders `PointsScreen` / `LeaderboardPanel` / `FriendsPanel` and wires everything in `CompositionRoot`.

## SOLID
- **SRP:** Drag gesture stabilization lives in `dragInteraction.ts`; leaderboard reading, score submission, and friend management each have a dedicated use case and UI panel.
- **OCP:** `LeaderboardPanel` and `LoadLeaderboardUseCase` iterate `IGameModeCatalog.findAll()`. Adding a 6th game mode automatically exposes it in the leaderboard and submits its scores without touching leaderboard or UI code.
- **LSP:** Any `ILeaderboardGateway` / `IFriendsGateway` implementation (HTTP, in-memory fake, mock) is interchangeable.
- **ISP:** `ILeaderboardGateway` and `IFriendsGateway` are separate narrow interfaces.
- **DIP:** Use cases and UI depend on ports (`ILeaderboardGateway`, `IFriendsGateway`, `IGameModeCatalog`), never `HttpClient` or concrete modes.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Adapter | Target: `ILeaderboardGateway`, `IFriendsGateway`; Adaptees: `HttpClient` endpoints | Isolates REST wire format and error mapping from application use cases | Calling `fetch` inside React components violates Clean Architecture and prevents fast unit tests |
| Decorator (AOP) | Component: `IUseCase`; Decorators: existing `LoggingUseCaseDecorator` / `ErrorHandlingUseCaseDecorator` | Adds cross-cutting logging and safe failure handling around score submission without polluting business logic | `try/catch` + `console.log` inside `SubmitGameScoreUseCase` violates rule #6 |
| Registry | `IGameModeCatalog` / `GameModeRegistry` | Feeds all game modes generically into the leaderboard selector and score submitter | Hardcoded array of `['hexa-lines', 'hexa-fit', ...]` violates OCP |

## Extensibility and infrastructure independence
- To add a new game mode: add its entry to `DEFAULT_HOME_MODE_REGISTRATIONS` (client) and `GameCatalog` (backend). Both the leaderboard mode selector and automatic score submission pick it up automatically.
- Files that would NOT change: `LoadLeaderboardUseCase`, `SubmitGameScoreUseCase`, `ManageFriendsUseCase`, `LeaderboardPanel`, `FriendsPanel`, `HttpLeaderboardGateway`, `HttpFriendsGateway`.
- Infrastructure swappable: `HttpLeaderboardGateway` and `HttpFriendsGateway` can be swapped for offline/mock adapters in `CompositionRoot` without touching `application`.

## Alternatives considered
1. **Adding a 4th tab to `HomeBottomMenu` for Friends:** Rejected to keep navigation simple ("no lo compliques mucho") and consistent with the 3-tab bottom bar (`Puntos | Jugar | Ajustes`). Integrating `Mis puntos | Ranking | Amigos` inside `PointsScreen` keeps everything cohesive.
2. **Forking `PieceTray` for Hexa Fit:** Rejected because duplicating PanResponder logic causes drift; extracting `createStablePieceDragController` into `dragInteraction.ts` keeps Hexa Lines and Hexa Fit aligned.

## Test plan
| Spec element (flow / BR) | Test name (`should_…_when_…`) | Level |
| --- | --- | --- |
| UC-009 BR-009-1 | `should_load_friends_leaderboard_for_any_registered_mode_when_requested` | unit |
| UC-009 BR-009-2 | `should_submit_score_using_remote_game_id_when_game_finishes` | unit |
| UC-009 Main 4-6 | `should_send_accept_decline_and_remove_friends_when_invoked` | unit |
| UC-009 A1 | `should_reject_blank_username_when_sending_friend_invitation` | unit |
| UC-010 BR-010-1 | `should_compute_centroid_adjusted_axial_inside_bounds_when_dragging_fit_piece` | unit |
| UC-010 BR-010-1 | `should_return_null_when_drag_point_is_outside_board_bounds` | unit |
| UC-010 BR-010-2 | `should_distinguish_tap_from_drag_when_using_stable_drag_controller` | unit |

## Open questions for the team
1. Confirm the 3-segment layout inside `PointsScreen` (`Mis puntos | Ranking | Amigos`) vs a separate screen.
2. Confirm whether `Hexa Fit` and `Hexa Sort` in the `Ranking` tab should show a compact level selector (`Nv. 1`, `Nv. 2`, ...) since their backend ranking is per level.

## Implementation notes
Extracted shared `createStablePieceDragController`, `BoardBounds`, `isPointInsideBounds`, and `computePieceCentroidSvgOffset` into `src/infrastructure/game/dragInteraction.ts` and wired them into both `PieceTray.tsx` and `FitPieceTray.tsx` + `HexaFitPlayScreen.tsx`. Implemented `ILeaderboardGateway`, `IFriendsGateway`, `LoadLeaderboardUseCase`, `SubmitGameScoreUseCase` (AOP-decorated), `ManageFriendsUseCase`, `HttpLeaderboardGateway`, `HttpFriendsGateway`, `LeaderboardPanel.tsx`, `FriendsPanel.tsx`, `PointsScreen.tsx` 3-tab UI, and `CompositionRoot.ts` wiring.

## Verification
- `npm run typecheck`: 0 errors.
- `npm run lint`: 0 errors (verified clean after fixing `react-hooks/set-state-in-effect`).
- Jest architecture tests + `test/application/friends-leaderboard.test.ts` + `test/infrastructure/drag-interaction.test.ts`: passing.

## AI usage
Recorded in root `AI_USAGE.md` under `Hexa Fit Drag & Drop + Generic Friends & Leaderboard UI (2026-12-10)`.
