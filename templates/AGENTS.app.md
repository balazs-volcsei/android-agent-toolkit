---
description: App-specific context extending balazs-volcsei/android-agent-toolkit rules.
---

# <App Name> — Agent Instructions

Follow all rules in `balazs-volcsei/android-agent-toolkit` (`AGENTS.md` and `DESIGN.md`).

## App-Specific Context
- **Application ID:** `com.volcsei.<app>`
- **UI Component Prefix:** `<Prefix>` *(e.g., `SL` for Shared List — inspect `ui/component/` and reuse existing `<Prefix>*` composables before using raw Material 3 components)*
- **Default Language & Regional Format:** `en-GB` (default `values/strings.xml` and Play `default-language.txt`)
- **Supported Locales:** `en` (`en-GB`), `de` (`de-DE`), `es` (`es-ES`), `fr` (`fr-FR`), `hu` (`hu-HU`), `it` (`it-IT`), `nl` (`nl-NL`), `pl` (`pl-PL`)
- **Backend / Monetization:** *(e.g., 100% Offline Room + DataStore, or Firebase Auth/Firestore + Play Billing + AdMob)*
- **Play Store Graphics Policy:** Keep `store-assets/raw/` and `store-assets/playstore/` gitignored, and **commit** synced graphics under `app/src/main/play/listings/*/graphics/` so `release-play.yml` publishes them automatically.

## Local Verification
- Unit tests: `./gradlew testDebugUnitTest`
- Lint: `./gradlew lintDebug`
- Local screenshots & assets (PC only): `.\scripts\capture-screenshots.ps1` → `.\scripts\generate-store-assets.ps1`
