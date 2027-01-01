---
name: android-play-assets
description: >-
  Orchestrates the local PC Android emulator screenshot capture and Play Store
  asset generation pipeline across en-GB and all configured EU languages, syncs
  final graphics into app/src/main/play/ for Git tracking and automated CI
  publishing, and validates listing limits. Use when the user asks to recapture
  screenshots, regenerate Play Store graphics, or audit localised store
  listings.
---

# Android Play Store Assets Pipeline (Local PC Only)

> **Environment Guard:** This skill requires a **local PC** with the Android SDK/Emulator (`adb`, `emulator`), PowerShell (Windows) or shell, Node.js ≥ 22, and Chrome/Edge for headless CDP rendering. **Never run Android emulators in GitHub Actions or Remote Agent Linux VMs.** If running remotely, limit work to copy/metadata edits (`scripts/store-assets/copy.json`, `app/src/main/play/listings/`) and remind the user to run the capture/render scripts locally.

## 1. Pre-Flight & Locale Parity Audit (`en-GB` Default + EU)

Inspect the repository before launching the emulator:
1. Check `git status` and `git branch` (prefer a dedicated branch like `chore/update-play-assets` when refreshing listings).
2. Read `app/src/main/res/xml/locales_config.xml` to list supported app languages.
3. Read `scripts/store-assets/rules.json` and `scripts/store-assets/copy.json`:
   - Confirm `rules.playDefaultLocale` and `app/src/main/play/default-language.txt` are `en-GB` (unless an app explicitly specifies otherwise).
   - Confirm `rules.languages` matches `locales_config.xml` and every language has an entry in `rules.playLocaleMap` plus full slide & feature graphic copy in `copy.json`.
   - Confirm `store-assets/shared/ic_launcher-playstore.png` (512×512 PNG) exists.
4. Verify prerequisites locally:
   - `node --version` (must be ≥ 22 for built-in WebSocket CDP client)
   - `adb version` and `emulator -list-avds`

## 2. Capture Localised Raw Screenshots (Local Emulator)

Run the capture script from the repository root (pass `-Languages` to test a subset first if iterating):

```powershell
# Full multi-language capture (boots configured AVD, enables clean SystemUI demo bar, pulls PNGs to store-assets/raw/<lang>/)
.\scripts\capture-screenshots.ps1

# Optional flags:
# -Languages en,de,hu          # Capture subset while debugging
# -AvdName Pixel_10_Pro        # Override AVD name
# -SkipBuild                   # Reuse existing debug + androidTest APKs
# -KeepEmulatorRunning         # Keep AVD open for follow-up runs
```

Verify raw output:
- Every language folder under `store-assets/raw/<lang>/` contains all filenames referenced in `scripts/store-assets/rules.json` (`phone.slides[*].raw` and `featureGraphic.raw`).

## 3. Generate Play Store Graphics & Sync into `app/src/main/play/`

Run the zero-dependency CDP asset generator:

```powershell
.\scripts\generate-store-assets.ps1
# Or directly with Node:
# node scripts/store-assets/generate.mjs --languages en,de,es,fr,hu,it,nl,pl --targets phone,feature
```

Verify generated output:
- `store-assets/playstore/<lang>/phone/*.png` — 1080×1920 PNGs matching `rules.phone.slides`.
- `store-assets/playstore/<lang>/feature-graphic/feature-graphic-playstore.png` — 1024×500 PNG.
- `app/src/main/play/listings/<playLocale>/graphics/phone-screenshots/` and `feature-graphic/feature-graphic.png` are synced and non-empty.

## 4. Validate Play Store Listing Copy & Limits

Check every locale under `app/src/main/play/listings/<playLocale>/` against Google Play hard limits:
- `title.txt`: **≤ 30 characters** (trimmed)
- `short-description.txt`: **≤ 80 characters** (trimmed)
- `full-description.txt`: **≤ 4,000 characters**
- `app/src/main/play/release-notes/<playLocale>/*.txt`: **≤ 500 characters**
- `app/src/main/play/default-language.txt` matches `en-GB` (and exists as a listing locale directory).

## 5. Commit Synced Play Graphics for CI Automation

1. Verify `.gitignore` ignores `store-assets/raw/` and `store-assets/playstore/`, and does **not** ignore `app/src/main/play/listings/*/graphics/`.
2. Spot-check the generated PNGs (especially German, Hungarian, and Polish for headline wrapping/clipping).
3. Stage and commit only `app/src/main/play/` (plus any `scripts/store-assets/` copy/rule edits) so `reusable-play-release.yml` publishes updated graphics and listings automatically on the next release tag or manual dispatch.
