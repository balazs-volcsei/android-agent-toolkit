---
name: android-release-play
description: >-
  Prepares and executes a Google Play Internal track release: audits git
  branch/state, bumps SemVer versionName and monotonic versionCode, drafts
  en-GB + EU localised release notes, runs pre-flight verification, and
  triggers either a release tag (GitHub Actions Gradle Play Publisher for AAB +
  listing/graphics) or a local Play Publisher upload. Use when the user asks to
  prepare, tag, or publish a release to Google Play.
---

# Android Google Play Release Workflow

## 1. Pre-Flight Git & Safety Checks

1. Verify git branch, sync, and working tree:
   - Run `git fetch origin`, `git status`, `git branch -vv`, and `git log -n 10 --oneline`.
   - Ensure feature branches intended for the release are merged cleanly into the release branch (`main`/`master`) before tagging.
   - Confirm no secret files (`*.jks`, `*.keystore`, `*service-account*.json`, `local.properties`) are tracked or staged.
   - Verify `app/src/main/play/listings/*/graphics/` files are tracked in Git so CI publishes graphics automatically.
2. Read `app/build.gradle.kts` to get current `versionCode`, `versionName`, and `play { ... }` configuration.
3. Read `app/src/main/play/default-language.txt` (default `en-GB`) and list all locale directories under `app/src/main/play/release-notes/`.

## 2. Version Bump & Localised Release Notes (`en-GB` + EU)

1. Inspect changes since the last release tag (`git describe --tags --abbrev=0`, then `git log <last-tag>..HEAD --oneline`).
2. Recommend and confirm the target SemVer `versionName` (`MAJOR.MINOR.PATCH`) and strictly higher `versionCode` with the user if not already specified.
3. Update `versionCode` and `versionName` in `app/build.gradle.kts`.
4. Draft concise, user-facing release notes in **British English (`en-GB`)** first, then translate naturally for **every** locale in `app/src/main/play/release-notes/<locale>/internal.txt`:
   - Keep each file **≤ 500 characters** (Play Console hard limit).
   - Use natural idiomatic phrasing across German, Spanish, French, Hungarian, Italian, Dutch, and Polish.
   - Keep formatting consistent (short bullet list).

## 3. Local Verification

Run verification before tagging or uploading:

```bash
./gradlew testDebugUnitTest lintDebug
```

If local release signing is available and the user wants a local dry-run bundle check:

```bash
./gradlew bundleRelease
```

## 4. Publish to Google Play (`internal` Track)

Never upload straight to `production` from automation—always ship to `internal` first and promote in Google Play Console after testing.

### Path A — GitHub Actions Tag Release (Recommended)
1. Commit the version bump, localised release notes, and any updated `app/src/main/play/` assets:
   `chore(release): bump version to <versionName> (<versionCode>)`
2. **Ask for explicit confirmation**, then create and push an annotated SemVer tag:
   ```bash
   git tag -a v<versionName> -m "Release v<versionName> (<versionCode>)"
   git push origin HEAD
   git push origin v<versionName>
   ```
3. Monitor the triggered `release-play.yml` run with `gh run list --limit 5` and `gh run watch`.
   - By default, `reusable-play-release.yml` runs `publishReleaseBundle` (to `internal`) and `publishReleaseListing` (publishing localised descriptions, screenshots, and feature graphics committed under `app/src/main/play/listings/`).
   - For a fast hotfix where listings didn't change, trigger `release-play.yml` via `workflow_dispatch` with `publish_listing=false`.

### Path B — Local Gradle Play Publisher
When uploading directly from the local PC (using `local.properties` credentials):

```bash
# Upload AAB + release notes to internal track
./gradlew publishReleaseBundle

# Upload localised Play Store listings & graphics
./gradlew publishReleaseListing
```

## 5. Post-Upload & GitHub Maintenance Checklist

Report back to the user with:
- Uploaded `versionName` (`versionCode`), target track (`internal`), whether listings/graphics were published, and commit/tag SHA.
- Reminder to verify in Play Console: App Bundle + R8 mapping/native debug symbols present, localised release notes & graphics rendered cleanly, and Internal test install smoke-checked before promoting.
- Reminder to sync public companion docs/badges (`<app>-android`, portfolio, legal pages) and clean up merged feature branches once the release is approved.
