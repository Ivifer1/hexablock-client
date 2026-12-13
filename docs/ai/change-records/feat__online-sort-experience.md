# Change record: feat/online-sort-experience

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Sebastian with Antigravity (Gemini)
Date: 2026-12-12

## Spec and traceability
- Use cases: `docs/specs/use-cases/UC-ONLINE-sort-match.md`, UC-002 (apply move), UC-003 (undo), UC-009 (friends & leaderboard)
- Requirements: FR-014–FR-017 (Hexa Sort visuals, cascades, undo), NFR-001 (seeded randomness), NFR-002 (isolated testing), C-001 (shared generic engine)
- Business rules covered:
  - Online Hexa Sort matches must preserve all existing server-adjudicated rules (180s timer, immediate loss on no moves/abandon, no pause, isolated from solo campaign progress, confirmed score ranking).
  - Online gameplay must match solo Hexa Sort visual polish, cascade/undo animations, drag ghost, and sound feedback.
  - Both players can observe the opponent's live board state during play.
  - Online mode must also be accessible directly from the Hexa Sort level selector via an Online button, with a mini-map preview of selectable levels and friend challenge selection.
  - Match conclusion (victory, defeat, draw) must present gratifying visual animations and sound cues.

## Problem
The initial online Hexa Sort UI (`OnlineSortPanel`) renders a bare ScrollView without cascade/undo animations, drag ghost, sound effects, combo feedback, or opponent board visibility. Additionally, online play is only reachable from Points → Friends, level choices are plain numbered buttons without a map preview, and match results appear as a single static text label with no celebratory/defeat animation or audio.

## Proposed design
Upgrade the online Hexa Sort experience across application DTOs/ports, presentation/HTTP adapters, and infrastructure UI components while keeping the generic `GameEngine` and solo `HexaSortGameController` untouched:

1. **Animations & Sound Parity (Adapters + Infrastructure):**
   - Extend `PlayOnlineMatch` to expose the last `MoveOutcome` (events, score delta) without breaking its existing replay/checkpoint contract.
   - Inject `IGameAudioEventListener`, `ISoundEffectPlayer`, and configurable `animationStepDelayMs` (default `165ms` in production, `0ms` in unit tests) into `OnlineSortMatchController`.
   - Reuse `playSortCascadeAnimation` and `playSortUndoAnimation` inside `OnlineSortMatchController` to emit `activePlacement`, `activeTransfer`, `activeClear`, `isAnimating`, `lastPointsEarned`, `lastStacksCleared`, and `lastCascadeDepth` on `OnlineBoard`.
   - Add an optional `subscribe(listener)` method on `IOnlineLobby` so UI updates immediately on animation frames and state changes instead of waiting for a 500ms timer.
   - Render the active online board with `GameScreenLayout`-aligned HUD, `HexStackBoardSvg` (with placement/transfer/clear overlays), `SortStackTray`, `AnimatedDragGhost`, `useBoardTouchPreview`, and `EndlessFeedbackBanner`.

2. **Live Opponent Board (DTOs + Gateway + Controller + UI):**
   - Extend `Submission` and `Participant` DTOs with optional `board?: OnlineBoardSnapshot` (`{ cells: readonly { key: string; tokens: readonly string[] }[] }`).
   - Update `HttpOnlineMatchGateway` to send the player's current board snapshot in `PUT /matches/:id/score` and parse each participant's `board` from server responses.
   - Expose `opponentBoard?: readonly SortCellViewDTO[]` and `opponentName?: string` on `OnlineView`.
   - Create `OnlineOpponentBoardCard` (Infrastructure) rendering a live, scaled, read-only `HexStackBoardSvg` of the opponent's board (tappable to expand/collapse) and poll every ~1000ms while playing.

3. **Level Selector Entry & Mini-Map Lobby (Infrastructure + Gateway):**
   - Add an optional `headerAction?: ReactNode` or `onlineAction` slot to `LevelSelectionScreen` (OCP: `LevelSelectionScreen` never branches on `gameId`; `App.tsx` configures the Online button for Hexa Sort via mode capabilities). Move the Online entry exclusively to Hexa Sort's level selector (removing it from `FriendsPanel` / `PointsScreen`) and update `online-sort.test.tsx` accordingly.
   - Extend `HttpOnlineMatchGateway.levels()` to map `name`, `boardCells`, and `colors` from the existing `GET /api/v1/levels?gameId=hexa-sort` response (no extra API calls).
   - Create `OnlineLevelMiniMap` (Infrastructure) to render a crisp miniature hexagonal map preview (board shape, holes, and color dots) for each selectable level in the Online Lobby, alongside accepted friends to challenge and active/pending matches.

4. **Gratifying Victory / Defeat / Draw Outcome (Infrastructure + Audio):**
   - Create `OnlineMatchOutcomeView` (Infrastructure) with Reanimated spring entrance, celebratory confetti/particle burst for victory, dramatic shake/emblem for defeat, balanced emblem for draw, score comparison card (You vs Opponent), match end reason, and action buttons.
   - Play `STANDARD_SOUND_EFFECTS.VICTORY` on win, `STANDARD_SOUND_EFFECTS.DEFEAT` on loss, and `STANDARD_SOUND_EFFECTS.UI_CONFIRM` on draw when the match transitions to `finished`.

| Type | Kind | Layer | Responsibility |
| --- | --- | --- | --- |
| `OnlineBoardSnapshot`, `OnlineLevelOption`, `OnlineBoard`, `OnlineView` | DTOs | Application | Carry animation frames, combo deltas, level map preview metadata, and opponent board snapshot. |
| `IOnlineLobby` | Port | Application | Add optional `subscribe(listener)` for reactive frame updates while preserving existing interface methods. |
| `PlayOnlineMatch` | Use case | Application | Execute moves/undo on isolated `GameEngine` and expose turn events/score delta for animation playback. |
| `HttpOnlineMatchGateway` | HTTP adapter | Adapters | Map rich level metadata (`boardCells`, `colors`, `name`) and serialize/parse optional `board` snapshots. |
| `OnlineSortMatchController` | Presentation adapter | Adapters | Coordinate cascade/undo animations, audio cues, board snapshot submission, opponent board view mapping, and reactive change notifications. |
| `OnlineLevelMiniMap` | UI component | Infrastructure | Render a compact SVG hexagonal map preview for selectable online Sort levels. |
| `OnlineOpponentBoardCard` | UI component | Infrastructure | Render the opponent's live board snapshot using read-only `HexStackBoardSvg` with expand toggle. |
| `OnlineMatchOutcomeView` | UI component | Infrastructure | Render animated victory/defeat/draw celebration with score comparison and sound cue. |
| `OnlineSortPanel` | UI screen/modal | Infrastructure | Compose the improved lobby (mini-map selector + friends), live match view (animations, drag ghost, opponent board), and outcome view. |
| `LevelSelectionScreen`, `App.tsx`, `CompositionRoot.ts` | Infrastructure / Wiring | Infrastructure | Expose the Online button in Hexa Sort level selection via an OCP slot and inject audio/animation dependencies into `OnlineSortMatchController`. |

## Clean Architecture
- Dependency directions: `infrastructure → adapters → application → domain`.
- Domain (`GameEngine`, `HexaSortRules`, `HexaSortVariantFactory`) is completely untouched.
- Application (`PlayOnlineMatch`, DTOs, ports) imports no React, React Native, Expo, or HTTP libraries.
- `OnlineSortMatchController` depends only on `IGameAudioEventListener`, `ISoundEffectPlayer`, `IClockPort`, `IOnlineMatchGateway`, and `IOnlineCheckpoint` (DIP).
- `CompositionRoot` injects the concrete audio and animation dependencies.

## SOLID
- **SRP:** `OnlineLevelMiniMap`, `OnlineOpponentBoardCard`, and `OnlineMatchOutcomeView` each handle a single visual concern; `OnlineSortMatchController` coordinates session state, animation frames, and audio triggers; `HttpOnlineMatchGateway` handles wire mapping.
- **OCP:** `LevelSelectionScreen` accepts a generic `onlineAction` slot instead of checking `view.gameId === 'sort'`. Reusing `HexStackBoardSvg` for both mini-board and main board avoids duplicating board renderers.
- **LSP:** New fields on `OnlineBoard`, `OnlineView`, and `Submission` are optional or backward-compatible, keeping all existing test doubles and callers valid.
- **ISP:** `IOnlineLobby` / `IOnlineMatchController` remain small and focused; UI subcomponents receive only the narrow view slices they render.
- **DIP:** Audio feedback and timing are injected through `ISoundEffectPlayer`, `IGameAudioEventListener`, and `IClockPort`.

## Design patterns
| Pattern | Participants | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Observer | `IOnlineLobby.subscribe` → `OnlineSortMatchController` → `OnlineSortPanel` | Drives smooth multi-frame cascade/undo animations without high-frequency polling timers in React. | Re-rendering on a 500ms `setInterval` drops intermediate cascade frames and makes animations feel frozen. |
| Strategy / Composition | `playSortCascadeAnimation`, `playSortUndoAnimation` | Reuses exact solo Hexa Sort animation choreography in online mode without inheriting from `HexaSortGameController`. | Inheriting from `HexaSortGameController` would couple online play to solo campaign progress and pause logic. |
| Adapter | `HttpOnlineMatchGateway` | Translates backend level responses and board snapshots into clean application DTOs. | Passing raw API payloads to UI components would leak backend schema into React views. |

## Extensibility and infrastructure independence
- Adding online mode to another level-based variant (e.g. Hexa Fit) only requires registering an online launcher for that `gameId` in `App.tsx` and providing its controller; `LevelSelectionScreen` does not change.
- Swapping audio drivers (Web Audio synth vs Expo Audio) or transport (polling vs WebSockets) only touches infrastructure/adapter implementations.

## Alternatives considered
- **Duplicating `HexaSortPlayScreen` for online:** Rejected because it would copy drag-and-drop and board rendering logic; instead we reuse `HexStackBoardSvg`, `SortStackTray`, `AnimatedDragGhost`, `useHexDragAndDrop`, `useBoardTouchPreview`, and `EndlessFeedbackBanner`.
- **Reusing solo `VictoryScreen` / `DefeatScreen` directly:** Rejected because solo outcome screens model campaign stars/next-level/retry flows, whereas online outcomes need head-to-head score comparison (You vs Opponent), draw state, and immediate-loss reason messaging.

## Test plan
| Spec element | Test name | Level |
| --- | --- | --- |
| Board snapshot submission | `should_include_board_snapshot_when_submitting_a_move` | Unit (Application/Controller) |
| Opponent live board | `should_expose_opponent_board_cells_when_server_returns_opponent_snapshot` | Unit (Controller) |
| Cascade animations & audio | `should_play_audio_cues_and_emit_animation_frames_when_playing_a_move` | Unit (Controller) |
| Victory / defeat audio | `should_play_victory_or_defeat_sound_when_match_finishes` | Unit (Controller) |
| Level selector Online entry | `should_render_online_button_in_level_selection_when_configured` | UI |
| Mini-map & outcome UI | `should_display_level_mini_map_and_animated_outcome_card` | UI |
| Existing regression suite | All existing `test/application/online/`, `test/infrastructure/online/`, and `test/architecture/` tests | Unit / UI / Architecture |

## Open questions for the team
- Resolved: Online entry lives exclusively in Hexa Sort's Level Selector (removed from Points → Friends), with UI tests updated accordingly.

## Implementation notes
- Extended online DTOs (`OnlineBoardSnapshot`, `OnlineLevelOption`, animation/combo fields on `OnlineBoard`, and `opponentBoard`/reason flags on `OnlineView`) and added optional `subscribe` on `IOnlineLobby` for smooth frame-by-frame animation rendering.
- Extracted pure board/opponent view mapping helpers to `src/adapters/presentation/online-sort-view-mapper.ts` (SRP) and enhanced `OnlineSortMatchController` with `playSortCascadeAnimation`, `playSortUndoAnimation`, injected `IGameAudioEventListener` / `ISoundEffectPlayer` (DIP), board snapshot submission, and victory/defeat/draw audio cues.
- Updated `HttpOnlineMatchGateway` to map level names, `boardCells`, and `colors` from `GET /api/v1/levels?gameId=hexa-sort` and validate/transmit optional `board` snapshots.
- Built `OnlineLevelMiniMap`, `OnlineOpponentBoardCard` (tap-to-expand live opponent board), and `OnlineMatchOutcomeView` (Reanimated victory confetti/bounce, defeat shake, head-to-head score comparison bars).
- Moved the Online entry exclusively to Hexa Sort's `LevelSelectionScreen` via an OCP `headerAction` slot wired in `App.tsx`, removing the duplicate entry from `PointsScreen` / `FriendsPanel`.
- Updated `OnlineSortPanel` for full visual/audio parity with solo `HexaSortPlayScreen` (`MenuBackground`, `HexStackBoardSvg` animations, `SortStackTray` with `AnimatedDragGhost`, `useBoardTouchPreview`, `EndlessFeedbackBanner`, 1s active-match polling).

## Verification
- `npm run typecheck` — passed (0 errors).
- Focused `eslint` on all touched/created files — passed (0 errors).
- `test/architecture/` (`layer-boundaries`, `lsp-contracts`, `solid-architecture`) — passed (3/3 suites, 61/61 tests).
- `test/application/online/sort-match.test.ts` — passed (19/19 tests).
- `test/infrastructure/online/online-composition.test.ts` and `test/infrastructure/online/online-sort.test.tsx` — passed.

## AI usage
- **Tool & model:** Antigravity (Gemini 4 Neon).
- **Prompt summary:** Upgrade Ivifer's online Hexa Sort mode to match solo animations/sounds, add live opponent board visibility, move the Online entry into Hexa Sort's level selector with a mini-map level picker, add gratifying victory/defeat animations and sounds, strictly follow SOLID/Clean Architecture/harness, record AI usage, and mount locally for testing.
- **Human oversight:** Human reviewed the design proposal, decided to place the Online entry exclusively in Hexa Sort's level selector (removing it from FriendsPanel) with updated tests, and approved both change records before implementation. Recorded in `AI_USAGE.md`.

## Follow-up: Layout stability & skeleton loading (2026-12-12)
- Replaced the scrolling active-play container with a fixed non-scrolling flex viewport (`ActivePlayViewport`), dynamic board sizing, an absolute `EndlessFeedbackBanner` overlay (zero layout shift on piece placement), and a pinned `SortStackTray` anchor.
- Updated `OnlineOpponentBoardCard` to maintain a fixed 68px compact height in-flow and expand via a modal overlay so expanding never pushes the board or tray.
- Added `Skeleton` loading states for lobby levels/mini-map preview, friends list, and match hydration (`online-lobby-levels-skeleton`, `online-lobby-friends-skeleton`, `online-match-loading-skeleton`).
