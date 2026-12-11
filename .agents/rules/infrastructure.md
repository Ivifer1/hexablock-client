---
paths:
  - "src/infrastructure/**"
  - "index.ts"
---
# Frameworks & Infrastructure layer

Purpose: the volatile details — React Native screens and components, navigation, Expo modules, storage, network clients,
audio, i18n setup — and the composition root.

Rules:
- The composition root is the ONLY place that knows concrete classes: it builds adapters, applies AOP decorators to use cases,
  and registers each variant's Abstract Factory in a registry. Adding a variant = adding one registration here plus new classes.
- Screens render view-model state and forward user intents; no game logic, no scoring, no persistence calls in components.
- Lifecycle singletons (AudioManager, SessionManager) are provided as single instances by the composition root (DI with single scope)
  rather than global mutable state.
- Strings shown to users come from i18n resources (Spanish and English at least).
- Configuration (API base URL, feature flags) is read here and injected inward.
- **No Android `elevation > 0` inside opacity-animated containers (rectangular shadow-box artifact):** Never apply `elevation > 0` (including `theme.shadowLow`, `theme.shadowMedium`, `theme.shadowGlowPrimary`, or literal `elevation`) to any view rendered inside an opacity-fading container (`AnimatedFade`, `MenuScreenShell`, `ModalDepthStack`, or `Animated.View` with animated `opacity`). On Android, native elevation shadows do not composite cleanly with fractional parent alpha and produce a visible dark/grey rectangular box flicker during fade-in, fade-out, and modal dismissal. Use `borderWidth` + subtle tonal/surface contrast (or `Platform.OS === 'android' ? { elevation: 0 } : ...` / iOS-only `shadow*` props) for cards, modals, emblems, banners, and buttons inside animated containers.
