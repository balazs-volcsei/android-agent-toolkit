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
| **Kotlin / Compose compile error** | Recent API change, missing import, Compose BOM / Material 3 version mismatch in `libs.versions.toml`. |
| **KSP / Hilt / Room error** | Missing `@Module` / `@InstallIn`, schema export mismatch (check `app/schemas/`), KSP vs. Kotlin version compatibility. |
| **Unit test failure** | Read the failed assertion & test class; check `MainDispatcherRule`, coroutine timing, or locale/timezone assumptions (`Locale.US` vs runner default). |
| **Android Lint failure** | Inspect `app/build/reports/lint-results-debug.txt` or log output; fix the root issue (especially missing translations, invalid plurals, or deprecated APIs) instead of blindly suppressing. |
| **Missing `google-services.json`** | Verify whether the repo commits `app/google-services.json` or expects `GOOGLE_SERVICES_JSON_BASE64` secret. |
| **Release signing / Play Publisher error** | Check that all 5 release secrets are set, `versionCode` is strictly higher than the latest uploaded build, Play Service Account has Release Manager permissions, and no `pull_request` event triggered the release job. |
| **Play listing / graphics error** | Verify title (≤ 30), short description (≤ 80), full description (≤ 4,000), release notes (≤ 500), and PNG dimensions under `app/src/main/play/listings/*/graphics/`. |
| **Gradle OOM / cache corruption** | Check `org.gradle.jvmargs` and `--workers` flags; retry once only if transient runner/network issue. |

## 3. Reproduce, Fix & Verify

1. Reproduce locally (or in the remote sandbox if Android SDK/JDK is available) by running only the failing Gradle task first (e.g., `./gradlew :app:testDebugUnitTest --tests "com.example.MyTest"`).
2. Apply the minimal root-cause fix and add a regression unit test when appropriate.
3. Re-run the full CI command (`./gradlew testDebugUnitTest lintDebug assembleDebug`).
4. Push the fix (or open a PR) and confirm the new workflow run turns green via `gh run list --limit 5`.
