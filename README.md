# Android Agent Toolkit (`v2`)

Reusable AI agent rules (`AGENTS.md`, `DESIGN.md`), Antigravity skills (`.agents/skills/` + native plugin mirror `skills/` and `rules/`), and GitHub Actions reusable workflows (`workflow_call`) for solo native Android development with Kotlin, Jetpack Compose, Material 3 Expressive, coarse Gradle modularisation (`build-logic`), Navigation 3, Hilt, Room, Proto DataStore, WorkManager, Detekt + Compose Rules, JVM screenshot testing, Firebase, and Gradle Play Publisher.

> **Public & secret-free by design.** Never commit keystores, `google-services.json`, Play Service Account keys, or private app credentials to this repository.

## Versioning & Legacy App Compatibility (`v1` vs `v2`)

- **One global plugin, per-app overrides:** Keep a single checkout of `main` (`v2`) registered globally in Antigravity. Greenfield apps inherit all `v2` best practices automatically, while existing `v1` apps (such as `shared-list`) declare an **Architecture Profile Overrides** block in their own root `AGENTS.md` (e.g., single `:app` module, Navigation 2, existing `BaseViewModel`/MockK) while still receiving `DESIGN.md`, Play Store skills, KDoc, localisation, and CI improvements.
- **Frozen `v1` workflows:** GitHub Actions callers pinned to `@v1` remain unaffected; the `release/v1` branch preserves the `v1.1.2` snapshot. New apps should reference `@v2`.

## What's Inside

| Path | Purpose |
| :--- | :--- |
| [`AGENTS.md`](./AGENTS.md) | Core `v2` engineering rules: App Profile Overrides, coarse 4-layer Gradle modularisation + `build-logic`, Navigation 3, state-driven UI feedback, KDoc, explicit error handling, 400-line modularity, Detekt + Compose Rules, Fakes-first & JVM screenshot testing, `en-GB` + EU localisation, and Git/Play hygiene. |
| [`DESIGN.md`](./DESIGN.md) | Pure Material 3 Expressive + Dynamic Color design system, app-prefixed reusable components (`<Prefix>*`), Detekt Compose Rules, Navigation 3 adaptive panes, 400-line UI modularity, and `en-GB` + EU localisation UI resilience rules. |
| [`plugin.json`](./plugin.json), [`rules/AGENTS.md`](./rules/AGENTS.md), [`skills/`](./skills/) | Native Antigravity plugin structure mirroring `.agents/skills/` and root rules so you can register this repo once globally across local Android projects. |
| [`.agents/skills/android-new-feature`](./.agents/skills/android-new-feature/SKILL.md) | Scaffolds a feature honouring App Profile Overrides (coarse `:feature:<name>` or single-module, Nav3, state-driven feedback, reuse-first `<Prefix>*` UI, ≤ 400 lines, KDoc, `@Preview` + JVM screenshot tests, and Fake-first tests). |
| [`.agents/skills/android-play-assets`](./.agents/skills/android-play-assets/SKILL.md) | Runs the local PC emulator screenshot capture → Play Store asset generator → `app/src/main/play/` sync & validation pipeline (`en-GB` + EU). |
| [`.agents/skills/android-release-play`](./.agents/skills/android-release-play/SKILL.md) | Prepares SemVer/versionCode bumps, `en-GB` + EU release notes, pre-flight checks, and automated Play Console Internal releases (AAB + listing/graphics). |
| [`.agents/skills/android-ci-triage`](./.agents/skills/android-ci-triage/SKILL.md) | Diagnoses and fixes failing GitHub Actions CI or Play release runs (including Detekt, R8, multi-module tests, and JVM screenshot diffs) using `gh`. |
| [`.github/workflows/reusable-android-ci.yml`](./.github/workflows/reusable-android-ci.yml) | Push/PR CI (`@v2`): Gradle cache, Detekt/Spotless/ktlint, multi-module Android + pure-JVM unit tests, JVM screenshot tests, Android Lint, `assembleDebug`, optional signing-free `minifyReleaseWithR8` verification, 7-day artifact retention. |
| [`.github/workflows/reusable-play-release.yml`](./.github/workflows/reusable-play-release.yml) | Tag (`v*.*.*`) / manual Play Console Internal release via Gradle Play Publisher (`publishReleaseBundle` + `publishReleaseListing`) with multi-module test pre-flight and ephemeral secret handling. |
| [`templates/`](./templates/) | Copy-paste `@v2` caller workflows, per-app `AGENTS.md` with Architecture Profile Overrides, `.agents/environment.json`, `.gitignore` snippet, Android Studio commit prompt backup, and local `plugins.json` / `skills.json` setup. |

## Quick Adoption

### 1. Local PC (Android Studio ACP + Antigravity App)
Clone this repo into a plugins folder once, e.g. `~/dev/agy-plugins/android-agent-toolkit`, and register it globally in `~/.gemini/config/plugins.json` (see [`templates/plugins.json`](./templates/plugins.json)):

```json
{
  "entries": [
    { "path": "~/dev/agy-plugins" }
  ]
}
```

Alternatively, register only the skills in `~/.gemini/config/skills.json` (see [`templates/skills.json`](./templates/skills.json)). Run `git pull` whenever you update rules or skills.

### 2. GitHub Actions in Each Private App Repo
1. Copy [`templates/workflows/ci.yml`](./templates/workflows/ci.yml) and [`templates/workflows/release-play.yml`](./templates/workflows/release-play.yml) into `<app-repo>/.github/workflows/` (existing `v1` apps can stay on `@v1` or upgrade to `@v2` at their own pace).
2. Add the required Repository Secrets in your private app repo:
   - `ANDROID_KEYSTORE_BASE64`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEY_PASSWORD`
   - `PLAY_SERVICE_ACCOUNT_JSON`
   - *(Optional)* `GOOGLE_SERVICES_JSON_BASE64` (only if `app/google-services.json` is not tracked in the private repo)
3. Ensure `app/src/main/play/listings/*/graphics/` is **tracked in Git** (while keeping `store-assets/raw/` and `store-assets/playstore/` gitignored) so `reusable-play-release.yml` publishes localized screenshots and feature graphics automatically alongside your AAB.

### 3. Remote Projects
Attach `balazs-volcsei/android-agent-toolkit` as a GitHub repository resource in your Antigravity Remote Project, and copy [`templates/AGENTS.app.md`](./templates/AGENTS.app.md) (`AGENTS.md`) and [`templates/environment.json`](./templates/environment.json) (`.agents/environment.json`) into each app repo.

## Maintaining the Plugin Mirror

Edit `AGENTS.md`, `DESIGN.md`, and skills under `.agents/skills/` as the source of truth, then run:

```bash
node scripts/sync-plugin-mirror.mjs
```

CI (`.github/workflows/validate-toolkit.yml`) verifies JSON/YAML syntax, rule byte limits (`<= 24,000 B`), and exact parity for both `rules/AGENTS.md` and `skills/` on every push and PR.
