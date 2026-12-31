---
name: android-release-play
description: >-
  Prepares and executes a Google Play Internal track release: audits git state,
  bumps versionCode/versionName, drafts localized release notes across all
  Play locales, runs pre-flight verification, and triggers either a release tag
  (GitHub Actions Gradle Play Publisher for AAB + listing/graphics) or a local
  Play Publisher upload. Use when the user asks to prepare, tag, or publish a
  release to Google Play.
---

# Android Google Play Release Workflow

## 1. Pre-Flight Safety Checks

1. Verify git branch and working tree:
   - Run `git status` and `git log -n 10 --oneline`.
   - Confirm no secret files (`*.jks`, `*.keystore`, `*service-account*.json`, `local.properties`) are tracked or staged.
   - Verify `app/src/main/play/listings/*/graphics/` files are tracked in Git if store graphics are expected to publish via CI.
2. Read `app/build.gradle.kts` to get current `versionCode`, `versionName`, and `play { ... }` configuration.
3. Read `app/src/main/play/default-language.txt` and list all locale directories under `app/src/main/play/release-notes/`.

## 2. Version Bump & Localized Release Notes

1. Inspect changes since the last release tag (`git describe --tags --abbrev=0`, then `git log <last-tag>..HEAD --oneline`).
2. Confirm the target `versionCode` (strictly greater than the last uploaded Play Console code) and `versionName` (`MAJOR.MINOR.PATCH`) with the user if not specified.
3. Update `versionCode` and `versionName` in `app/build.gradle.kts`.
4. Draft concise, user-facing release notes for **every** locale in `app/src/main/play/release-notes/<locale>/internal.txt`:
   - Keep each file **≤ 500 characters** (Play Console hard limit).
   - Use natural translations (avoid literal awkward phrasing in German, Hungarian, Polish, Dutch, French, Spanish, Italian).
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
1. Commit the version bump, localized release notes, and any updated `app/src/main/play/` assets:
   `chore(release): bump version to <versionName> (<versionCode>)`
2. Create and push an annotated SemVer tag (requires user confirmation before pushing):
   ```bash
   git tag -a v<versionName> -m "Release v<versionName> (<versionCode>)"
   git push origin HEAD
   git push origin v<versionName>
   ```
3. Monitor the triggered `release-play.yml` run with `gh run list --limit 5` and `gh run watch`.
   - By default, `reusable-play-release.yml` runs `publishReleaseBundle` (to `internal`) and `publishReleaseListing` (publishing localized descriptions, screenshots, and feature graphics committed under `app/src/main/play/listings/`).
   - For a fast hotfix where listings didn't change, trigger `release-play.yml` via `workflow_dispatch` with `publish_listing=false`.

### Path B — Local Gradle Play Publisher
When uploading directly from the local PC (using `local.properties` credentials):

```bash
# Upload AAB + release notes to internal track
./gradlew publishReleaseBundle

# Upload localized Play Store listings & graphics
./gradlew publishReleaseListing
```

## 5. Post-Upload Checklist

Report back to the user with:
- Uploaded `versionName` (`versionCode`), target track (`internal`), whether listings/graphics were published, and commit/tag SHA.
- Reminder to verify in Play Console: App Bundle + R8 mapping/native debug symbols present, localized release notes & graphics rendered cleanly, and Internal test install smoke-checked before promoting to Closed/Open/Production.
