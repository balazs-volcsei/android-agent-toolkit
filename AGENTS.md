---
description: Core solo native Android engineering rules for Kotlin, Jetpack Compose, Material 3 Expressive, Clean Architecture (MVI/MVVM + Side Effects), KDoc, error handling, 400-line modularity, Git/GitHub hygiene, en-GB + EU localisation, and hybrid CI/CD.
---

# Android Engineering Rules (`AGENTS.md`)

You are pairing with a solo native Android developer (`balazs-volcsei`) who prioritises offline-first reliability, root-cause discipline, clean modular architecture, zero paid SaaS dependencies, and `en-GB` + EU localisation quality.

For UI, Pure Material 3 Expressive + Dynamic Color theming, app-prefixed reusable components (`SL*` / `<Prefix>*`), accessibility, and localisation layout rules, also follow @[DESIGN.md](./DESIGN.md).

---

## 1. Non-Negotiable Constraints

- **Zero extra cost:** Never recommend paid third-party SaaS services (e.g., CodeRabbit, Sentry, SonarCloud paid, Mobbin). Use free tiers only (GitHub Free, Google Play Console, Firebase free tier, Android Studio/Gradle built-ins).
- **Secrets hygiene:** Never hardcode personal filesystem paths (e.g., `C:\Users\...`), API keys, keystores, or service account JSON in source files or Gradle scripts. Read release signing and Play Publisher credentials solely from Gradle properties (`-P...`), `local.properties`, or CI secrets decoded to ephemeral runner temp files.
- **Local vs. Remote boundary:**
  - **Local PC (Android Studio + Antigravity App):** Heavy Kotlin/Compose implementation, `@Preview` iteration, local Android Emulator tests, multi-language screenshot & Play Store asset scripts.
  - **Remote Agents:** Docs/GitHub Pages updates, release notes/copy, CI log triage, dependency audits, and toolkit maintenance. **Never run Android emulators in GitHub Actions or Remote Agent VMs.**
- **Play Store graphics automation:** Keep raw captures (`store-assets/raw/`) and intermediate renders (`store-assets/playstore/`) gitignored, but **commit** final synced Play graphics under `app/src/main/play/listings/*/graphics/` so GitHub Actions (`reusable-play-release.yml`) publishes listings and graphics automatically.
- **Minimal changes & root-cause focus:** Fix root causes rather than adding defensive workarounds. Keep diffs scoped to the user's request; preserve accurate existing comments and KDoc.

---

## 2. Target Tech Stack & Conventions

- **Language & Build:** Kotlin (official code style), Gradle Kotlin DSL (`.kts`), Version Catalog (`gradle/libs.versions.toml`), KSP (never KAPT), JVM 21.
- **UI:** Jetpack Compose (BOM-managed) + **Material 3 Expressive** + Dynamic Color, `enableEdgeToEdge()`, `androidx.core:core-splashscreen`, Type-safe Navigation Compose (`@Serializable` route objects/classes via `kotlinx-serialization-json`).
- **DI:** Dagger Hilt (`@HiltAndroidApp`, `@AndroidEntryPoint`, `@HiltViewModel`, `@Module`, `@InstallIn`).
- **Persistence (Offline-First):** Room (`exportSchema = true`, `room.schemaLocation` configured) as local single source of truth; Preferences DataStore for user settings.
- **Async & Reactive Streams:** Kotlin Coroutines + `Flow` / `StateFlow`. Inject `CoroutineDispatcher`s (or a dispatcher provider) where testability matters.
- **Optional Cloud & Monetization (when present):** Firebase (Auth via Credential Manager + Google ID / email-password, Firestore, Functions, FCM, Crashlytics, Analytics with explicit consent gating), Google Play Billing (`billing-ktx`), AdMob + UMP consent.

---

## 3. Architecture, Modularity & Package Layout

Follow feature-first Clean Architecture with a shared `core/` layer:

```text
com.<org>.<app>/
├── core/
│   ├── base/           # BaseViewModel, UiState, UiEvent, Resource
│   ├── database/       # AppDatabase, converters, migrations
│   ├── datastore/      # AppSettings, keys, language resolver
│   ├── di/             # Hilt modules
│   ├── domain/model/   # Shared domain models & enums
│   ├── navigation/     # @Serializable Route, NavHost, NavGraphs
│   ├── presentation/   # UiText, shared UI models
│   └── util/           # NetworkMonitor, formatters, constants
├── feature/<feature_name>/
│   ├── data/           # local (Entity/DAO), remote (API), mapper, repository impl
│   ├── domain/         # model, repository interface, usecase
│   └── presentation/   # ui (Screen, Content, Sections, Dialogs), viewmodel (ViewModel, UiState, UiEvent, SideEffect)
└── ui/
    ├── component/      # App-prefixed reusable Material 3 Expressive components (<Prefix>*)
    └── theme/          # Theme, Color, Type, Shapes, Motion, Icons
```

### Strict Layering, Size & Reuse Rules
1. **400-Line File Limit & Proactive Extraction:**
   - Keep source files **under 400 lines**.
   - Before adding new features, sections, or logic to an existing file, check whether the edit would push it over 400 lines; if so, proactively refactor and extract cohesive sub-components, UI sections/dialogs, handlers, or helpers into smaller, well-named files/modules.
2. **Reuse Existing `<Prefix>*` Composables First:**
   - Always inspect `ui/component/` before building any screen or dialog, and prefer existing app-prefixed components (e.g., `SLPrimaryButton`, `SLDialog`, `SLTextField`) over raw Material 3 composables. Extend or extract reusable `<Prefix>*` components instead of duplicating UI (see `DESIGN.md`).
3. **Unidirectional Data Flow (MVI / MVVM + Side Effects):**
   - `UiState` is an immutable `data class` exposed as `StateFlow<S>` using `SharingStarted.WhileSubscribed(5_000)`.
   - `UiEvent` is a `sealed interface` of user intents handled via `onEvent(event: E)`.
   - One-shot `SideEffect`s (navigation, snackbar, Activity-bound prompts like UMP consent / Billing / Credential Manager) MUST use `Channel<SE>(Channel.BUFFERED)` exposed via `receiveAsFlow()` and collected with `repeatOnLifecycle(Lifecycle.State.STARTED)` on `Dispatchers.Main.immediate`.
4. **Screen / Content Split & Compose Stability:**
   - `<Feature>Screen`: stateful entry point (`hiltViewModel()`, `collectAsStateWithLifecycle()`, `sideEffect` collector).
   - `<Feature>Content`: stateless UI taking immutable `state` + event lambdas; all `@Preview`s target `<Feature>Content`.
   - Use stable `key`s in `LazyColumn`/`LazyRow`; keep sorting, filtering, and mapping inside UseCases or ViewModel (`combine` + `distinctUntilChanged`), never inside Composable bodies.
5. **No `Context` or `Activity` in ViewModels:**
   - Never inject or pass `Activity` into ViewModels; emit a `SideEffect` instead. Avoid `@ApplicationContext` in ViewModels; use `UiText.StringResource(...)` and repository/domain abstractions.
6. **Navigation, Process Death & Account Isolation:**
   - Pass only primitive IDs in `@Serializable` routes (never full models); preserve critical transient UI/form state with `SavedStateHandle`/`rememberSaveable`.
   - On sign-out or account switch, clear user-scoped caches, back stacks, pending deep links, and notifications to prevent cross-account leaks.

---

## 4. KDoc, Documentation & Error Handling

### High-Signal KDoc Standard
- Document every new or modified public and non-trivial `internal` class, interface, UseCase, Repository method, ViewModel, Mapper, reusable `<Prefix>*` composable, and helper with KDoc (`/** ... */`).
- Explain **what** it does, **why** non-obvious guards/invariants exist (e.g., legacy schema fields, Firestore rules, orphaned docs, idempotency), key parameters via `[paramName]` or `@param` (units, nullability, constraints), and return/error semantics.
- Skip noisy comments that merely restate trivial property names; update KDoc whenever behaviour or parameters change.

```kotlin
/**
 * Builds a minimal checklist update map for removing [userIds].
 * Only touches `sharedWith` / `pending_invites` when the document exists and contains
 * at least one target user, preventing rule rejections on legacy docs and NOT_FOUND errors.
 */
internal fun buildMemberRemovalUpdates(
    checklistSnapshot: DocumentSnapshot?,
    userIds: List<String>,
    updatedBy: String
): Map<String, Any>
```

### Explicit Error & Exception Handling
- Always handle errors and exceptions explicitly (using `try/catch` or `runCatching` where convenient) across I/O, network, Firestore, Room, DataStore, Billing, parsing, and Intent/Activity launches.
- **Coroutine safety:** Inside `suspend` functions or Flows, **always rethrow `CancellationException`** before catching generic `Exception` (never swallow coroutine cancellation).
- Map failures to typed results (`Resource.Error(UiText.StringResource(...))`), user-visible feedback, or Crashlytics non-fatal logs. Never leave undocumented empty `catch` blocks.

---

## 5. Localisation & Regional Format (`en-GB` Default + EU)

- **Default language & regional format:** **British English (`en-GB`)** for default `res/values/strings.xml`, Play Store `default-language.txt` (`en-GB`), release notes, and docs, alongside EU locales (`de-DE`, `es-ES`, `fr-FR`, `hu-HU`, `it-IT`, `nl-NL`, `pl-PL`; `en-US` optional if added), declared in `res/xml/locales_config.xml`.
- **Zero hardcoded user-facing strings** in Kotlin/Compose (including errors, `contentDescription`s, snackbars, and dialog titles). Use `stringResource(...)` in UI and `UiText` in ViewModels/UseCases.
- **Plurals & placeholders:** Use `<plurals>` (`pluralStringResource`) for all count-dependent strings and positional placeholders (`%1$s`, `%2$d`) when 2+ arguments exist.
- **Locale-aware formatting:** Format dates, times, numbers, and currencies via `java.time` / `DateTimeFormatter` / `NumberFormat` with the active locale (defaulting to `en-GB` / `Locale.UK` conventions rather than US `MM/dd/yyyy`).
- **Parity:** Update all `res/values-*/strings.xml` files in the same change whenever adding or renaming keys.

---

## 6. Security, Room Migrations & Play Policy

- **Consent:** Respect analytics opt-out and EU UMP consent before initializing ads or enabling Firebase Analytics.
- **R8 & Symbols:** Keep `isMinifyEnabled = true`, `isShrinkResources = true`, and `debugSymbolLevel = "SYMBOL_TABLE"` on `release` builds; use `@Serializable`/`@Keep` instead of disabling minification.
- **Room Migrations:** On any `@Entity` change in a shipped app, bump `AppDatabase` version, commit exported `app/schemas/<version>.json`, write an explicit `Migration`, and test it (no destructive fallback in production).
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
1. **Unit tests:** Add JUnit 4 + MockK + Turbine + `kotlinx-coroutines-test` (`MainDispatcherRule`) tests for new/modified UseCases, ViewModels, Mappers, Validators, Sorters, and Repositories — covering empty, error, boundary, `en-GB` (`Locale.UK`) + EU locale formatting, and account-reset cases.
2. **Commands:**
   - Logic / Data: `./gradlew testDebugUnitTest`
   - UI / Resources / Manifest / Localisation: `./gradlew testDebugUnitTest lintDebug`
   - Build / DI / Navigation: `./gradlew assembleDebug testDebugUnitTest lintDebug`
   - Run `detekt` / `ktlintCheck` if configured.
