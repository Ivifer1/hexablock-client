# Screen Spec: Ranking & Amigos (inside PointsScreen)

Status: Draft
Design system tokens: `src/infrastructure/theme/tokens.ts` (`LIGHT_THEME`, `DARK_THEME`, `SPACING`, `RADIUS`, `TYPOGRAPHY`, `BORDER_WIDTH`, `resolveAccentColor`).
Reusable primitives: `MenuScreenShell`, `SettingsHeader`, `PointsProfileCard`, `AppButton`, `UserAvatar`, `EmblemMedal`, `IconBadge`, `HomeBottomMenu`.

## Navigation & Structure
- Reuses the existing bottom navigation `POINTS` / `Ranking` destination (`PointsScreen`). No new bottom-bar tab is added.
- Directly below `PointsProfileCard`, a simple 3-segment pill bar (`theme.surfaceSubdued`, active pill `theme.surface` + `theme.shadowLow`):
  1. **Mis puntos** — Existing personal stats & session match history.
  2. **Ranking** — Friends / Global leaderboard across all registered game modes.
  3. **Amigos** — Friend invitations & friends list (with subtle accent badge count when incoming requests > 0).

## Tab 2: Ranking
- **Audience toggle:** Compact 2-pill switcher: `Amigos` (default) | `Global`.
- **Mode selector:** Horizontal pill row generated dynamically from `IGameModeCatalog.findAll()`, using each mode's `accentColor` (`resolveAccentColor`) and short name.
- **Level selector (only when selected mode has `progressDescriptor === 'levels'`):** Compact horizontal pills (`Nv. 1`, `Nv. 2`, ...) derived from available levels.
- **Leaderboard card (`theme.surface`, `RADIUS.xl`, `BORDER_WIDTH.thin`):**
  - Each row (`minHeight: 52`, `SPACING.s3` padding, `theme.borderSubtle` divider):
    - Rank indicator (`#1` amber, `#2` muted silver, `#3` warm bronze, `#4+` caption).
    - `UserAvatar` (size 32, initial letter).
    - `username` (with subtle `(Tú)` pill + light tint `blendHex(theme.surface, accent, 0.08)` when row is current player).
    - Right-aligned `score` (`TYPOGRAPHY.subtitle`, `fontVariant: ['tabular-nums']`).
  - Empty state: Friendly message + `AppButton` ("Agregar amigos" if friends list is empty).
  - Guest state: Clean card with lock/trophy icon + `AppButton` ("Iniciar sesión").

## Tab 3: Amigos
- **Add friend card (`theme.surface`, `RADIUS.xl`):**
  - Single `TextInput` styled like `AuthTextField` (placeholder: "Usuario de tu amigo") + `AppButton` (`variant="primary"`, `size="m"`, "Enviar invitación").
  - Inline feedback banner (success in `theme.success`, error in `theme.danger`).
- **Solicitudes recibidas (shown when > 0):**
  - Rows with `UserAvatar` + `username` + compact `AppButton` ("Aceptar", `primary`) and `AppButton` ("Rechazar", `outline`).
- **Tus amigos:**
  - Rows with `UserAvatar` + `username` + subtle `AppButton` ("Quitar", `ghost` / `danger`).
- **Enviadas pendientes (collapsible/subtle list when > 0):**
  - Rows with `username` + "Pendiente" caption + "Cancelar" action.
