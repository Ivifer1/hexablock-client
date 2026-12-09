# Change record: add_game_music

Status: PROPOSED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Leonardo Ibarra with Antigravity (Gemini 4 Neon)
Date: 2026-12-08

## Spec and traceability
- Use cases: UC-007 (Manage settings — audio toggles), UC-005 (Select game on home), UC-001 (Start a game)
- Requirements: NFR-001 (Clean Architecture / infrastructure independence), NFR-002 (SOLID / OCP)
- Business rules covered: Audio preference toggle (`musicEnabled`) immediately starts/stops background music; gameplay and Hexa Relic use distinct ambient music tracks; background music pauses on Pause overlay and app backgrounding.

## Problem
The audio subsystem already declared `IMusicPlayer`, `STANDARD_MUSIC_TRACKS`, `MusicChannel`, and `ExpoAudioOutputDriver.playLoopingTrack`, and the Settings/Pause UI already exposed a Music toggle. However, no music assets were registered in `AudioCatalog`, `WebAudioSynthDriver.playLoopingTrack` was a no-op, and no screen lifecycle controller ever triggered `playMusic`, `pauseMusic`, or `resumeMusic`.

## Proposed design
Add three seamless-loop ambient/lo-fi music tracks — menu (`music.menu`), standard gameplay (`music.gameplay`), and a mystical roguelike track for Hexa Relic (`music.relic`) — and wire screen-to-track routing and lifecycle control without modifying `domain/` or `application/`.

| Type | Kind | Layer | Responsibility |
| --- | --- | --- | --- |
| `IScreenMusicPolicy` | Interface (Strategy) | Adapters | Maps a screen/route identifier to a semantic `MusicTrackId` or `null`. |
| `MapScreenMusicPolicy` | Class | Adapters | Map-backed screen-to-track strategy with `registerRoute` for OCP extension. |
| `MusicChannel` (updated) | Class | Adapters | Guards `playMusic(trackId)` against restarting an already playing identical track. |
| `EXTENDED_MUSIC_TRACKS` | Constant | Infrastructure | Extends open `MusicTrackId` with `'music.relic'` without editing inner ports. |
| `DEFAULT_NATIVE_MUSIC_CATALOG` | Constant | Infrastructure | Maps `music.menu`, `music.gameplay`, `music.relic` to bundled `.m4a` assets. |
| `DEFAULT_SYNTH_MUSIC_CATALOG` & `DEFAULT_SYNTH_MUSIC_LOOPS` | Constants | Infrastructure | Maps music IDs to Web Audio procedural looping tracks for browser playback. |
| `WebAudioSynthDriver` (updated) | Class | Infrastructure | Implements looping procedural music playback, pause/resume/stop, and autoplay unlock on first gesture. |
| `ExpoAudioOutputDriver` (updated) | Class | Infrastructure | Applies balanced `musicVolume` (default `0.35`) to looping native music players. |
| `scripts/generate-music.py` | Script | Tooling | Reproducible stdlib Python + `afconvert` generator for the three `.m4a` loops. |

## Clean Architecture
- Dependency directions: `infrastructure (App, CompositionRoot, ExpoAudioOutputDriver, WebAudioSynthDriver)` → `adapters (MapScreenMusicPolicy, MusicChannel, AudioCatalog)` → `application/ports (IMusicPlayer, IAudioOutputDriver, IAudioAssetCatalog, MusicTrackId)`.
- Zero changes in `src/domain/` or `src/application/`.
- Wired centrally in `CompositionRoot`, which injects `audioCatalog`, `screenMusicPolicy`, and `musicPlayer` into `App`.

## SOLID
- **SRP:** `MapScreenMusicPolicy` only resolves screen → track ID; `MusicChannel` only manages enabled/paused/active track state; `WebAudioSynthDriver` and `ExpoAudioOutputDriver` only handle platform playback.
- **OCP:** `MusicTrackId` is an open string; adding `music.relic` (or a future fifth variant track) only registers an entry in `EXTENDED_MUSIC_TRACKS`, the catalogs, and `MapScreenMusicPolicy.registerRoute(...)` without touching `IMusicPlayer`, `MusicChannel`, or `AudioManager`.
- **LSP:** `SilentAudioOutputDriver`, `ExpoAudioOutputDriver`, and `WebAudioSynthDriver` all honor `IAudioOutputDriver` and degrade safely when platform audio is unavailable.
- **ISP:** UI and lifecycle hooks depend only on `IMusicPlayer`, not on `ISoundEffectPlayer` or `IAudioEnginePort`.
- **DIP:** `MusicChannel` and `CompositionRoot` depend on `IAudioOutputDriver` and `IAudioAssetCatalog` ports; `WebAudioSynthDriver` accepts injectable `contextFactory` and `scheduler` for deterministic testing.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Strategy | Strategy = `IScreenMusicPolicy`, ConcreteStrategy = `MapScreenMusicPolicy`, Context = `App` | Decouples screen-to-music routing from UI components and allows per-mode tracks (Hexa Relic) without `if/switch` chains. | Hardcoding `if (activeScreen === 'ROGUELIKE')` in `App.tsx` would violate OCP whenever a new mode or track is added. |
| Adapter | Target = `IAudioOutputDriver`, Adapters = `ExpoAudioOutputDriver`, `WebAudioSynthDriver`, `SilentAudioOutputDriver` | Uniform looping music playback across iOS/Android (`expo-audio`), Web (Web Audio API), and Jest tests. | Calling `expo-audio` or `AudioContext` directly from `App.tsx` would couple UI to platform APIs and break Clean Architecture. |
| Facade | Facade = `AudioManager` | Coordinates `SoundEffectChannel` and `MusicChannel` behind `IAudioEnginePort` while exposing segregated `IMusicPlayer` / `ISoundEffectPlayer`. | Exposing both channels directly to Settings controllers would duplicate toggle coordination. |

## Extensibility and infrastructure independence
- To add a fifth variant with its own track: add the audio asset + catalog entry and call `screenMusicPolicy.registerRoute('<SCREEN>', 'music.<variant>')`.
- Files that would NOT change: `src/domain/**`, `src/application/**`, `MusicChannel.ts`, `AudioManager.ts`, `App.tsx`.
- Infrastructure swap: replacing generated `.m4a` loops with licensed `.mp3` files only updates `assets/audio/` and `defaultNativeAudioCatalog.ts`.

## Alternatives considered
- **External royalty-free `.mp3` downloads:** Higher audio realism, but introduces licensing attribution and external binary provenance; kept as an easy future drop-in replacement via `DEFAULT_NATIVE_MUSIC_CATALOG`.
- **Single gameplay track for all modes:** Simpler, but Hexa Relic has a distinct roguelike identity; `MapScreenMusicPolicy` + `EXTENDED_MUSIC_TRACKS.RELIC` adds a dedicated mystical track cleanly via OCP.

## Test plan
| Spec element | Test name | Level |
| --- | --- | --- |
| No restart on same track | `should_not_restart_track_when_same_track_is_already_playing_and_should_switch_on_new_track` | Unit |
| Screen music routing & OCP extension | `should_resolve_configured_routes_fallback_and_registered_extensions` | Unit |
| Distinct menu / gameplay / relic wiring | `should_route_menu_gameplay_and_relic_to_distinct_registered_music_tracks` | Integration |
| Native music volume balance | `controls looping background music lifecycle (play, pause, resume, stop)` | Unit |
| Web synth music loop lifecycle | `plays, pauses, resumes, and stops looping synth music tracks via injected scheduler` | Unit |
| Catalog completeness | `resolves menu, gameplay, and relic tracks in both synth and native music catalogs` | Unit |

## Open questions for the team
- Whether to replace the synthesized `.m4a` loops with recorded/royalty-free `.mp3` tracks later (drop-in swap in `assets/audio/`).
- Whether Victory/Defeat screens should keep `music.menu` (current) or play silence so the victory/defeat jingles stand alone.

## Implementation notes
- Generated `assets/audio/music-menu.m4a` (163 KB), `assets/audio/music-gameplay.m4a` (140 KB), and `assets/audio/music-relic.m4a` (159 KB) via `scripts/generate-music.py`.
- Added `MapScreenMusicPolicy`, idempotent `MusicChannel.playMusic`, procedural Web Audio looping in `WebAudioSynthDriver` with autoplay gesture unlock, separated SFX (`4.2×`) vs. music (`0.72×`) gain scales in `WebAudioSynthDriver`, normalized the 17 bundled SFX `.wav` assets (peaks boosted from `0.06–0.16` to `0.80–0.93`), balanced `ExpoAudioOutputDriver` (`sfxVolume = 1.0`, `musicVolume = 0.22`), and wired screen/pause/`AppState` lifecycle hooks in `App.tsx`.

## Verification
- `npm run lint`: 0 errors (5 pre-existing warnings in untouched files).
- `npm run typecheck`: 0 errors (`tsc --noEmit`).
- `npm run test:arch`: 3/3 suites, 61/61 tests passed (`lsp-contracts`, `layer-boundaries`, `solid-architecture`).
- `npm test`: 19/19 startup tests + 75/75 Jest suites, 561/561 tests passed.

## AI usage
- Tool/model: Antigravity (Gemini 4 Neon)
- Prompt: "en una rama nueva agrega musica al juego. que podemos poner?" → "dale, confio en ti. genera tu la musica por ahora. si, uno diferente para relic"
- Output: Music generator script, 3 `.m4a` loops, `MapScreenMusicPolicy`, Web Audio looping synth music, `CompositionRoot` & `App.tsx` lifecycle wiring, and unit/integration tests.
