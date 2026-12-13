# HexaBlock — Variant Design & UX Guidelines

Every game variant in the HexaBlock Suite (Hexa Lines, Hexa Sort, Hexa Merge, Hexa Fit, and any future variant) MUST follow these visual, interaction, and audio standards so the entire suite feels like one cohesive product while preserving Clean Architecture and Open/Closed extensibility.

---

## 1. Gameplay Screen Shell (`GameScreenLayout`)

All play screens MUST render inside `src/infrastructure/game/GameScreenLayout.tsx` rather than building custom headers or HUD bars:

- **Header**: Borderless `HeaderIconButton` for Back (left) and Pause (right), centered mode title, and optional `titleBadge` (e.g., `MilestoneMedalBadge` once a milestone like `2048` is reached).
- **Primary metrics (2 columns)**:
  - Endless variants: `Score` + `Best` (switches to `★ Record` in amber when `isNewBest` is true, with **no** extra box/border around the score card or metric column).
  - Level-based variants: `Score` + `Goal` (e.g., `2 / 6`).
- **Above-board feedback slot (`feedbackSlot`)**: Fixed 46px height between the metrics and the board (`overflow: 'visible'`). All transient combo/record/milestone feedback MUST live here — **never** cover active board tiles with opaque banners or blocking modals during gameplay.
- **Board**: Centered hexagonal board using shared geometry/renderers (`GameBoardView`, `HexBoardSvg`, `HexStackBoardSvg`).
- **Secondary stats bar**: Compact tabular-nums pills (e.g., `Level`, `Moves`, `Time`, `Max tile`).
- **Tray / Controls**: Bottom interaction area (`PieceTray`, `SortStackTray`, `HexDirectionPad`, etc.).

---

## 2. In-Game Feedback & Celebrations (`EndlessFeedbackBanner`)

Reuse `src/infrastructure/game/EndlessFeedbackBanner.tsx` across all variants (endless and level-based):

### Combos (Box-Free Kinetic Typography)
- Rendered in `feedbackNode` above the board — **no** pill box, border, or heavy background.
- Escalates visually across 4 tiers while supporting open-ended multipliers (`×5`, `×6`, `×7`…):
  - **Tier 1 (`×1`)**: Variant single-action label (`LINE!`, `MERGE`, `STACK CLEARED!`, `CASCADE`) + `+pts` in the mode's accent color.
  - **Tier 2 (`×2`)**: `×2 COMBO` in emerald (`theme.modeAccents.emerald`).
  - **Tier 3 (`×3`)**: `×3 SUPER` in violet (`theme.modeAccents.violet`) + expanding hexagonal ring SVG behind the text.
  - **Tier 4+ (`×4`, `×5`, `×6`…)**: `×{N} MEGA` in amber (`theme.modeAccents.amber`) + expanding hexagonal ring SVG. Keep tier-4 color/styling and audio, incrementing `{N}` indefinitely.

### New Personal Best (Endless Variants)
- Use the shared `useNewBestFeedbackState(isNewBest, moveCount)` hook so the celebration fires **once per match** when crossing the previous best and resets on restart:
  - Pass `scoreShimmerTriggerKey` to `GameScreenLayout` to trigger the diagonal golden shimmer sweep across the score section.
  - Switch the Best metric label to `★ Record` with `labelAccentColor={amber}` (no orange box or border).
  - Pass `showNewBestBadge` to `EndlessFeedbackBanner` to display the compact golden `★ NEW BEST!` pill above the board.

### Milestones (e.g., 2048 in Hexa Merge)
- Display a compact non-blocking golden banner in `EndlessFeedbackBanner` (`milestoneValue`) above the board so the player's flow is never interrupted.
- Persist `MilestoneMedalBadge` in `GameScreenLayout.titleBadge` next to the mode title for the remainder of the match.

---

## 3. Audio & Micro-Sound Standards

All gameplay sound effects MUST flow through inner ports (`ISoundEffectPlayer`, `IGameAudioEventListener`, `IGameEventSoundPolicy`) and `AudioFeedbackUseCaseDecorator` (AOP) — never import audio drivers inside `domain` or `application`.

### Micro-Sound Character
- Keep cues short, light, and non-fatiguing (Web `WebAudioSynthDriver` + matching native WAVs in `assets/audio/`):
  - UI clicks/toggles: ~16–30 ms (`ui.toggle` = crisp mechanical switch click).
  - Piece interactions: ~24–50 ms (`piece.select` = warm upward pop, `piece.rotate` = light flick, `piece.place` = tactile mid-body thud).
  - Clears/combos: compact rising chimes (~170–300 ms).

### Strict Cue Separation
- **UI icons / buttons / navigation**: `STANDARD_SOUND_EFFECTS.UI_TAP`
- **Toggles (SFX, music, theme)**: `UI_SOUND_EFFECTS.UI_TOGGLE`
- **Selecting / picking up a piece or stack**: `STANDARD_SOUND_EFFECTS.PIECE_SELECT` (never reuse `UI_TAP`)
- **Placing / sliding a piece**: `STANDARD_SOUND_EFFECTS.PIECE_PLACE` (played automatically once by `GameAudioEventListener` on every successful move)
- **Rotating a piece**: `STANDARD_SOUND_EFFECTS.PIECE_ROTATE`
- **Invalid / blocked move**: `STANDARD_SOUND_EFFECTS.MOVE_REJECTED` (played automatically once by `GameAudioEventListener` on `!outcome.success`)
- **Undo / Redo**: `STANDARD_SOUND_EFFECTS.UNDO` / `REDO`

### Variant Event Sound Policies
- Register one `IGameEventSoundPolicy` per variant in `CompositionRoot.ts` inside `CompositeGameEventSoundPolicy`.
- **Never duplicate** `PIECE_PLACE` or `MOVE_REJECTED` inside a variant policy or controller when `AudioFeedbackUseCaseDecorator` + `GameAudioEventListener` is attached.
- Escalate combo/chain events across 4 tiers (`CLEAR` → `COMBO` → `COMBO_SUPER` → `COMBO_MEGA`) via constructor-injected sound IDs (OCP/DIP).
- If a variant plays multi-step visual animations (like Sort cascades), defer `onGameEvent` playback to each animation step so audio stays synchronized with motion.

---

## 4. Interaction & Gesture Standards

- Reuse shared drag constants and hooks from `src/infrastructure/game/dragInteraction.ts` (`STANDARD_DRAG_FINGER_OFFSET_Y`, `STANDARD_DRAG_GHOST_SIZE`, `STANDARD_DRAG_GHOST_OPACITY`, `useBoardTouchPreview`).
- **Tap-to-rotate vs. drag disambiguation**: Never rotate a selected tray piece on `onPanResponderGrant`. Record `wasSelectedOnGrant` and rotate only on `onPanResponderRelease` when `!hasDragged`.
- Support keyboard shortcuts where applicable (`useUndoKeyboardShortcut`, `useHexArrowKeyboardControls`).

---

## 5. Theming, Motion & Localization

- **Theming**: Use semantic tokens from `src/infrastructure/theme/tokens.ts` (`theme.surface`, `theme.textPrimary`, `theme.modeAccents.*`). Every screen and indicator MUST be verified in both Light and Dark modes.
- **Reduced motion**: Every animated component MUST respect `useReducedMotion()` from `src/infrastructure/motion/`.
- **Localization**: All visible labels MUST be defined in `src/infrastructure/i18n/gameTranslations.ts` (both `es` and `en`). Never hardcode user-facing text in components.

---

## 6. New Variant Checklist

When implementing a new variant (e.g., Hexa Fit or a 5th live-extensibility variant):

- [ ] Domain rules, state, scoring, piece source, and Abstract Factory live under `src/domain/variants/<variant>/` with zero edits to `GameEngine` or existing use cases.
- [ ] Variant `IGameEventSoundPolicy` created in `src/adapters/audio/` (4-tier combo escalation, no duplicate `PIECE_PLACE`/`MOVE_REJECTED`) and registered in `CompositionRoot.ts`.
- [ ] Play screen uses `GameScreenLayout`, `EndlessFeedbackBanner`, and `HeaderIconButton`.
- [ ] Endless variants wire `useNewBestFeedbackState` + `scoreShimmerTriggerKey` + amber `★ Record` label (no orange boxes).
- [ ] Piece selection plays `PIECE_SELECT` (never `UI_TAP`); drag gestures use `dragInteraction.ts` constants.
- [ ] All strings added to `gameTranslations.ts` (`es` + `en`) and all animations honor `useReducedMotion()`.
- [ ] `npm run typecheck`, `npm run lint`, and `npm test` (including `solid-architecture.test.ts`) pass with 0 errors.
