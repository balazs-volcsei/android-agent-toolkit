---
description: App-specific context extending balazs-volcsei/android-agent-toolkit rules.
---

# <App Name> — Agent Instructions

Follow all rules in `balazs-volcsei/android-agent-toolkit` (`AGENTS.md` and `DESIGN.md`).

## App-Specific Context
- **Application ID:** `com.volcsei.<app>`
- **Supported Locales:** `en` (Play: `en-US` / `en-GB`), `de`, `es`, `fr`, `hu`, `it`, `nl`, `pl`
- **Backend / Monetization:** *(e.g., 100% Offline Room + DataStore, or Firebase Auth/Firestore + Play Billing + AdMob)*
- **Play Store Graphics Policy:** Keep `store-assets/raw/` and `store-assets/playstore/` gitignored, and **commit** synced graphics under `app/src/main/play/listings/*/graphics/` so `release-play.yml` publishes them automatically.

## Local Verification
- Unit tests: `./gradlew testDebugUnitTest`
- Lint: `./gradlew lintDebug`
- Local screenshots & assets (PC only): `.\scripts\capture-screenshots.ps1` → `.\scripts\generate-store-assets.ps1`
