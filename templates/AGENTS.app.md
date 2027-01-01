---
description: App-specific context and architecture profile extending balazs-volcsei/android-agent-toolkit (v2) rules.
---

# <App Name> — Agent Instructions

Follow all rules in `balazs-volcsei/android-agent-toolkit` (`AGENTS.md` and `DESIGN.md`).

## App-Specific Context
- **Application ID:** `com.volcsei.<app>`
- **UI Component Prefix:** `<Prefix>` *(e.g., `SL` for Shared List — inspect `:core:designsystem` or `ui/component/` and reuse existing `<Prefix>*` composables before using raw Material 3 components)*
- **Default Language & Regional Format:** `en-GB` (default `values/strings.xml` and Play `default-language.txt`)
- **Supported Locales:** `en` (`en-GB`), `de` (`de-DE`), `es` (`es-ES`), `fr` (`fr-FR`), `hu` (`hu-HU`), `it` (`it-IT`), `nl` (`nl-NL`), `pl` (`pl-PL`)
- **Backend / Monetization:** *(e.g., 100% Offline Room + Proto DataStore + WorkManager, or Firebase Auth/Firestore + Play Billing + AdMob)*
- **Play Store Graphics Policy:** Keep `store-assets/raw/` and `store-assets/playstore/` gitignored, and **commit** synced graphics under `app/src/main/play/listings/*/graphics/` so `release-play.yml` publishes them automatically.

## Architecture Profile Overrides *(Optional — Omit for Greenfield v2 Defaults)*
Leave blank to use all v2 defaults (coarse multi-module + `build-logic`, Navigation 3, state-driven UI feedback, plain `@HiltViewModel`, Proto DataStore, WorkManager, Baseline Profiles, Fakes over Mocks, Detekt + Compose Rules, JVM screenshot tests). For legacy v1 or small single-module apps, declare explicit overrides:
- **Modules:** *(Default: coarse multi-module `:app`, `:core:*`, `:feature:*` + `build-logic` | Override: Single `:app` module)*
- **Navigation:** *(Default: Navigation 3 | Override: Navigation 2 `@Serializable` + `NavHost`)*
- **ViewModels & Events:** *(Default: plain `@HiltViewModel` + state-driven UI feedback | Override: existing `BaseViewModel` + `Channel` SideEffects)*
- **DataStore:** *(Default: Proto / kotlinx.serialization DataStore | Override: Preferences DataStore)*
- **Tests:** *(Default: Fakes over Mocks + JVM screenshot tests | Override: keep existing MockK suite, use Fakes for new tests)*

## Local Verification
- Static checks & tests: `./gradlew detekt spotlessCheck testDebugUnitTest lintDebug`
- Screenshot tests (when configured): `./gradlew validateDebugScreenshotTest` *(or `verifyRoborazziDebug`)*
- Local screenshots & Play assets (PC only): `.\scripts\capture-screenshots.ps1` → `.\scripts\generate-store-assets.ps1`
