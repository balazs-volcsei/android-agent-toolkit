---
name: android-ci-triage
description: >-
  Diagnoses and fixes failing GitHub Actions CI or Play release runs for
  Android repositories using the gh CLI. Use when a workflow fails, checks are
  red on a PR, or the user asks why CI or a Play upload failed.
---

# Android CI Triage Workflow

This skill works seamlessly in both **Remote Agents** and local environments using the GitHub CLI (`gh`).

## 1. Identify the Failing Run

```bash
gh run list --limit 10
gh run view <run-id>
gh run view <run-id> --log-failed
```

Never guess the error—read the exact failing step and stack trace from `--log-failed`.

## 2. Classify the Root Cause

| Failure Category | What to Check |
| :--- | :--- |
| **Kotlin / Compose compile error** | Recent API change, missing import, Compose BOM / Material 3 version mismatch in `libs.versions.toml`, or illegal cross-feature module import. |
| **KSP / Hilt / Room error** | Missing `@Module` / `@InstallIn`, schema export mismatch (check `schemas/`), KSP vs. Kotlin version compatibility. |
| **Detekt / Compose Rules / Spotless** | Modifier ordering, mutable collection params, formatting drift, or file/complexity rules — run `detekt` / `spotlessCheck` (`spotlessApply` locally) rather than suppressing rules blindly. |
| **Unit / Robolectric test failure** | Read the failed assertion & test class; check `MainDispatcherRule`, Fake state reset, coroutine timing, unhandled `CancellationException`, or locale/timezone assumptions (`Locale.UK` / `en-GB` & EU locales vs. runner default). |
| **JVM Screenshot test failure** | Inspect diff PNG artifacts from `validateDebugScreenshotTest` / `verifyRoborazziDebug`; verify whether UI change was intentional (regenerate golden references locally if so) or a regression (e.g., EU text clipping, `fontScale = 1.5f` overflow). |
| **R8 / Release build failure** | Inspect `minifyReleaseWithR8` / `assembleRelease` stack trace; add targeted `@Keep` / `@Serializable` / `proguard-rules.pro` rules instead of disabling minification. |
| **Android Lint failure** | Inspect `build/reports/lint-results-debug.txt` or log output; fix the root issue (especially missing translations, invalid plurals, or deprecated APIs) instead of blindly suppressing. |
| **Missing `google-services.json`** | Verify whether the repo commits `app/google-services.json` or expects `GOOGLE_SERVICES_JSON_BASE64` secret. |
| **Release signing / Play Publisher error** | Check that all 5 release secrets are set, `versionCode` is strictly higher than the latest uploaded build, Play Service Account has Release Manager permissions, and no `pull_request` event triggered the release job. |
| **Play listing / graphics error** | Verify title (≤ 30), short description (≤ 80), full description (≤ 4,000), release notes (≤ 500), `default-language.txt` (`en-GB`), and PNG dimensions under `app/src/main/play/listings/*/graphics/`. |
| **Gradle OOM / cache corruption** | Check `org.gradle.jvmargs` and `--workers` flags; retry once only if transient runner/network issue. |

## 3. Reproduce, Fix & Verify

1. Check `git status` and `git branch` — create a `fix/ci-<topic>` branch if fixing a failure on `main`/`master`.
2. Reproduce locally (or in the remote sandbox if Android SDK/JDK is available) by running only the failing Gradle task first (e.g., `./gradlew testDebugUnitTest --tests "com.example.MyTest"` or `./gradlew detekt`).
3. Apply the minimal root-cause fix (keeping files under 400 lines with KDoc where appropriate) and add a regression unit/screenshot test.
4. Re-run the full CI command across all modules (`./gradlew testDebugUnitTest lintDebug assembleDebug`, plus `detekt` / `spotlessCheck` / screenshot tests if configured).
5. Push the fix (or open a concise PR with verification output) and confirm the new workflow run turns green via `gh run list --limit 5`.
