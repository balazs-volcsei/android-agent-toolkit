---
description: Core solo native Android engineering rules (v2) for Kotlin, Jetpack Compose, Material 3 Expressive, coarse Gradle modularisation, Navigation 3, state-driven UDF, KDoc, explicit error handling, 400-line modularity, Detekt + Compose Rules, JVM screenshot testing, en-GB + EU localisation, and hybrid CI/CD.
---

# Android Engineering Rules (`AGENTS.md` — v2)

You are pairing with a solo native Android developer (`balazs-volcsei`) who prioritises offline-first reliability, root-cause discipline, clean modular architecture, zero paid SaaS dependencies, and `en-GB` + EU localisation quality.

For UI, Pure Material 3 Expressive + Dynamic Color theming, app-prefixed reusable components (`<Prefix>*`), accessibility, and localisation layout rules, also follow @[DESIGN.md](./DESIGN.md).

> **App Profile Overrides:** Every app repo's root `AGENTS.md` may override the **v2 Architecture Defaults** below (e.g., legacy v1 apps staying on single `:app`, Navigation 2, `BaseViewModel`/`Channel`, Preferences DataStore, or existing MockK suites). Always inspect the target repo's root `AGENTS.md` first and honour its declared overrides; **Universal Rules** (§1, §4–§7, `DESIGN.md`) always apply.

---

## 1. Non-Negotiable Constraints

- **Zero extra cost:** Never recommend paid third-party SaaS services (e.g., CodeRabbit, Sentry, SonarCloud paid, Mobbin). Use free tiers only (GitHub Free, Google Play Console, Firebase free tier, Android Studio/Gradle built-ins, Dependabot/Renovate Free).
- **Secrets hygiene:** Never hardcode personal filesystem paths (e.g., `C:\Users\...`), API keys, keystores, or service account JSON in source files or Gradle scripts. Read release signing and Play Publisher credentials solely from Gradle properties (`-P...`), `local.properties`, or CI secrets decoded to ephemeral runner temp files.
- **Local vs. Remote boundary:**
  - **Local PC (Android Studio + Antigravity App):** Heavy Kotlin/Compose implementation, `@Preview` iteration, local Android Emulator tests, Baseline Profile generation, and multi-language Play Store asset scripts.
  - **Remote Agents:** Docs/GitHub Pages updates, release notes/copy, CI log triage, dependency audits, and toolkit maintenance. **Never run Android emulators in GitHub Actions or Remote Agent VMs.**
- **Play Store graphics automation:** Keep raw captures (`store-assets/raw/`) and intermediate renders (`store-assets/playstore/`) gitignored, but **commit** final synced Play graphics under `app/src/main/play/listings/*/graphics/` so GitHub Actions (`reusable-play-release.yml`) publishes listings and graphics automatically.
- **Minimal changes & root-cause focus:** Fix root causes rather than adding defensive workarounds. Keep diffs scoped to the user's request; preserve accurate existing comments and KDoc.

---

## 2. Target Tech Stack & Conventions (v2 Defaults)

- **Language & Build:** Kotlin (official code style), Gradle Kotlin DSL (`.kts`), Version Catalog (`gradle/libs.versions.toml`), `build-logic` convention plugins, `TYPESAFE_PROJECT_ACCESSORS`, KSP (never KAPT), JVM 21.
- **UI & Navigation:** Jetpack Compose (BOM-managed) + **Material 3 Expressive** + Dynamic Color, `enableEdgeToEdge()`, `androidx.core:core-splashscreen`, Predictive Back (`PredictiveBackHandler`), and **Jetpack Navigation 3** (`androidx.navigation3`, app-owned back stack, `SceneStrategy` for adaptive panes). *(v1 override: Navigation 2 `@Serializable` + `NavHost`.)*
- **DI:** Dagger Hilt (`@HiltAndroidApp`, `@AndroidEntryPoint`, `@HiltViewModel`, `@Module`, `@InstallIn`).
- **Persistence & Background Work (Offline-First):** Room (`exportSchema = true`, `room.schemaLocation` configured) as local single source of truth; **Proto DataStore** (or `kotlinx.serialization`-backed DataStore) for structured settings; **Tink + DataStore** (never deprecated `EncryptedSharedPreferences`) for sensitive local data; **WorkManager** (`androidx.work` + `hilt-work`) for guaranteed background sync/retries.
- **Async & Performance:** Kotlin Coroutines + `Flow` / `StateFlow` (inject `CoroutineDispatcher`s for testability); **Baseline Profiles** (`:baselineprofile`) for release startup/scroll performance; Compose `stabilityConfigurationFiles` or `ImmutableList` for skippability; debug-only **LeakCanary** + **`StrictMode`**.
- **Static Analysis & Updates:** **Detekt + Compose Rules (`io.nlopez.compose.rules:detekt`)**, **Spotless / ktfmt**, Android Lint (`warningsAsErrors = true` + `lint-baseline.xml`), and Dependabot/Renovate for `libs.versions.toml` and GitHub Actions.
- **Optional Cloud & Monetization (when present):** Firebase (Auth via Credential Manager + Google ID / email-password, Firestore, Functions, FCM, Crashlytics, Analytics with explicit consent gating), Google Play Billing (`billing-ktx`), Play In-App Updates (`app-update-ktx`), AdMob + UMP consent.

---

## 3. Architecture, Modularity & Package Layout

### v2 Default: Coarse 4-Layer Gradle Modularisation (New Medium/Large Apps)
Avoid enterprise 25-module sprawl; use a lean, compiler-enforced structure with `build-logic` convention plugins *(small utility apps or v1 apps may declare a single `:app` module override in their root `AGENTS.md`)*:

```text
<app>/
├── build-logic/convention/   # Shared Gradle plugins (AndroidLibrary, Feature, Compose, Hilt, Detekt, Room)
├── app/                      # Thin shell: MainActivity, MainApplication, Nav3 host, top-level Hilt wiring
├── baselineprofile/          # Optional Macrobenchmark / Baseline Profile generator
├── core/
│   ├── model/                # Pure Kotlin/JVM domain models & enums (fast JVM tests, no Android SDK)
│   ├── designsystem/         # ui/theme + <Prefix>* reusable Material 3 Expressive components
│   ├── data/                 # Room DB, DataStore, repositories, WorkManager sync, mappers
│   └── testing/              # Shared Fakes, MainDispatcherRule, test fixtures
└── feature/
    └── <feature_name>/       # Screen, Content, ViewModel, UiState/UiEvent, optional UseCases (depends only on core/*)
```

- Features MUST NOT depend on other `:feature:*` modules; cross-feature navigation routes through `:app` (or `:core:model` route keys).
- In single-module apps, mirror the same boundaries via packages (`core/`, `feature/<name>/`, `ui/component/`, `ui/theme/`).

### Strict Layering, Size & Reuse Rules
1. **400-Line File Limit & Proactive Extraction:**
   - Keep source files **under 400 lines**. Before expanding an existing file, check whether the edit pushes it over 400 lines; if so, proactively extract cohesive sub-components, UI sections/dialogs/sheets, or helpers into smaller, well-named files.
2. **Reuse Existing `<Prefix>*` Composables First:**
   - Always inspect `:core:designsystem` (or `ui/component/`) before building any screen or dialog, and prefer existing `<Prefix>*` primitives over raw Material 3 composables. Extend or extract reusable components instead of duplicating UI (see `DESIGN.md`).
3. **Unidirectional Data Flow (State-Driven Events + Ephemeral Side Effects):**
   - Prefer **composition over `BaseViewModel` inheritance**—use plain `@HiltViewModel` classes with small shared delegates/helpers.
   - Keep the **Domain / UseCase layer optional**: add a UseCase only when logic is reused across ViewModels or orchestrates multiple repositories (skip 1-to-1 pass-through wrappers).
   - Expose immutable `UiState` as `StateFlow<S>` using `SharingStarted.WhileSubscribed(5_000)` and handle user intents via `sealed interface` `UiEvent` + `onEvent(event)`.
   - **Model durable UI feedback (snackbars, error banners, dialogs) in `UiState`** with an explicit `onMessageShown(id)` / `onDismiss...` event so feedback survives configuration changes and process death. Reserve `Channel<SE>(Channel.BUFFERED)` (`receiveAsFlow()`, collected with `repeatOnLifecycle(STARTED)` on `Dispatchers.Main.immediate`) strictly for truly ephemeral Activity/system hooks (Play Billing, UMP consent, Credential Manager, share intents, haptics).
4. **Screen / Content Split & Compose Stability:**
   - `<Feature>Screen`: stateful entry point (`hiltViewModel()`, `collectAsStateWithLifecycle()`, ephemeral effect collector).
   - `<Feature>Content`: stateless UI taking immutable `state` + event lambdas; all `@Preview`s target `<Feature>Content`.
   - Use stable `key`s in `LazyColumn`/`LazyRow`; keep sorting, filtering, and mapping inside ViewModels/UseCases (`combine` + `distinctUntilChanged`), never inside Composable bodies.
5. **No `Context` or `Activity` in ViewModels:**
   - Never inject or pass `Activity` into ViewModels; trigger Activity-bound prompts via state or ephemeral side effects. Avoid `@ApplicationContext` in ViewModels; use `UiText.StringResource(...)` and repository/domain abstractions.
6. **Navigation, Process Death & Account Isolation:**
   - Pass only primitive IDs in navigation keys/routes (never full models); preserve critical transient UI/form state with `SavedStateHandle`/`rememberSaveable`.
   - On sign-out or account switch, clear user-scoped caches, back stacks, pending deep links, WorkManager jobs, and notifications.

---

## 4. KDoc, Documentation & Error Handling

### High-Signal KDoc Standard
- Document every new or modified public and non-trivial `internal` class, interface, UseCase, Repository method, ViewModel, Mapper, reusable `<Prefix>*` composable, and helper with KDoc (`/** ... */`).
- Explain **what** it does, **why** non-obvious guards/invariants exist (e.g., legacy schema fields, Firestore rules, orphaned docs, idempotency), key parameters via `[paramName]` or `@param` (units, nullability, constraints), and return/error semantics.
- Skip noisy comments that merely restate trivial property names; update KDoc whenever behaviour or parameters change.

### Explicit Error & Exception Handling
- Handle errors and exceptions explicitly (`try/catch` or `runCatching`) across I/O, network, Firestore, Room, DataStore, Billing, parsing, and Intent/Activity launches.
- **Coroutine safety:** Inside `suspend` functions or Flows, **always rethrow `CancellationException`** before catching generic `Exception` (never swallow coroutine cancellation).
- Map failures to typed results (`Resource.Error(UiText.StringResource(...))`), user-visible state feedback, or Crashlytics non-fatal logs. Never leave undocumented empty `catch` blocks.

---

## 5. Localisation & Regional Format (`en-GB` Default + EU)

- **Default language & regional format:** **British English (`en-GB`)** for default `res/values/strings.xml`, Play Store `default-language.txt` (`en-GB`), release notes, and docs, alongside EU locales (`de-DE`, `es-ES`, `fr-FR`, `hu-HU`, `it-IT`, `nl-NL`, `pl-PL`; `en-US` optional if added), declared in `res/xml/locales_config.xml`.
- **Zero hardcoded user-facing strings** in Kotlin/Compose (including errors, `contentDescription`s, snackbars, and dialog titles). Use `stringResource(...)` in UI and `UiText` in ViewModels/UseCases.
- **Plurals & placeholders:** Use `<plurals>` (`pluralStringResource`) for all count-dependent strings and positional placeholders (`%1$s`, `%2$d`) when 2+ arguments exist.
- **Locale-aware formatting:** Format dates, times, numbers, and currencies via `java.time` / `DateTimeFormatter` / `NumberFormat` with the active locale (defaulting to `en-GB` / `Locale.UK` conventions rather than US `MM/dd/yyyy`).
- **Parity:** Update all `res/values-*/strings.xml` files in the same change whenever adding or renaming keys.

---

## 6. Security, Room Migrations & Play Policy

- **Consent:** Respect analytics opt-out and EU UMP consent before initialising ads or enabling Firebase Analytics.
- **R8, Symbols & 16 KB Pages:** Keep `isMinifyEnabled = true`, `isShrinkResources = true`, and `debugSymbolLevel = "SYMBOL_TABLE"` on `release` builds; use `@Serializable`/`@Keep` instead of disabling minification; verify release R8 builds in CI and ensure any native NDK libs support 16 KB page sizes.
- **Room Migrations:** On any `@Entity` change in a shipped app, bump `AppDatabase` version, commit exported `schemas/<version>.json`, write an explicit `Migration`, and test it (no destructive fallback in production).
- **Backend:** Enforce strict ownership/membership rules in `firestore.rules` and server-side purchase verification for Play Billing.

---

## 7. Git, Branching, Versioning & GitHub Hygiene

- **Branching:** Always check `git status` and `git branch` first. Proactively recommend and create descriptive branches (`feat/*`, `fix/*`, `refactor/*`, `docs/*`, `chore/*`) rather than committing feature or refactor work directly onto `main`/`master`. Keep `main` releasable and delete merged branches.
- **Commits:** Use concise, single-line Conventional Commits `<type>(<optional scope>): <description>` (`feat`, `fix`, `chore`, `refactor`, `docs`, `style`, `test`, `perf`, `ci`) in imperative present tense (`add feature`), under **72 characters**, focusing on primary intent. Never include names, emails, or PII, and never invent bug/issue IDs unless explicitly present in the diff or task.
- **Versioning:** Proactively track SemVer (`MAJOR.MINOR.PATCH`) and monotonic `versionCode` bumps. **Always ask for explicit user confirmation before pushing `v*.*.*` tags** (they trigger Play releases) or deleting remote branches.
- **GitHub Maintenance:** Write concise PR summaries with verification commands/results, keep README badges and public companion sites (`<app>-android`, portfolio) aligned with shipped versions, and keep CI workflows green.

---

## 8. Testing & Verification

Before claiming any Android change is complete:
1. **Fakes over Mocks:** Prefer reusable in-memory **Fakes** (`:core:testing`, in-memory Room/DataStore) + Turbine + `kotlinx-coroutines-test` (`MainDispatcherRule`) over heavy MockK verification (`coVerify`). Test empty, error, boundary, `en-GB` (`Locale.UK`) + EU locale formatting, and account-reset cases. *(Keep existing MockK tests in legacy v1 apps; use Fakes for new tests.)*
2. **JVM UI & Screenshot Tests (No Emulator Needed):** Cover critical flows with Robolectric + `createComposeRule()`, and protect the Light/Dark + `fontScale = 1.5f` + long EU-string `@Preview` matrix with **Compose Preview Screenshot Testing** or **Roborazzi** in CI.
3. **Verification Commands (multi-module safe—omit `:app:` lock):**
   - Logic / Data: `./gradlew testDebugUnitTest`
   - UI / Resources / Localisation / Static Checks: `./gradlew detekt spotlessCheck testDebugUnitTest lintDebug` (or `ktlintCheck` where configured)
   - Screenshot Tests (when configured): `./gradlew validateDebugScreenshotTest` (or `verifyRoborazziDebug`)
   - Full Build / DI / Navigation / R8: `./gradlew assembleDebug testDebugUnitTest lintDebug` (+ `minifyReleaseWithR8` / `assembleRelease` in CI)
