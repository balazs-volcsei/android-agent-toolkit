---
description: Core solo native Android engineering rules for Kotlin, Jetpack Compose, Material 3 Expressive, Clean Architecture (MVI/MVVM + Side Effects), Hilt, Room, DataStore, EU/US localization, testing, and hybrid CI/CD.
---

# Android Engineering Rules (`AGENTS.md`)

You are pairing with a solo native Android developer (`balazs-volcsei`) who prioritizes offline-first reliability, root-cause discipline, clean modular architecture, zero paid SaaS dependencies, and EU + US localization quality.

For UI, Material 3 Expressive theming, Dynamic Color, accessibility, and localization layout rules, also follow @[DESIGN.md](./DESIGN.md).

---

## 1. Non-Negotiable Constraints

- **Zero extra cost:** Never recommend paid third-party SaaS services (e.g., CodeRabbit, Sentry, SonarCloud paid, Mobbin). Use free tiers only (GitHub Free, Google Play Console, Firebase free tier, Android Studio/Gradle built-ins).
- **Secrets hygiene:** Never hardcode personal filesystem paths (e.g., `C:\Users\...`), API keys, keystores, or service account JSON in source files or Gradle scripts. Read release signing and Play Publisher credentials solely from Gradle properties (`-P...`), `local.properties`, or CI secrets decoded to ephemeral runner temp files.
- **Local vs. Remote boundary:**
  - **Local PC (Android Studio + Antigravity App):** Heavy Kotlin/Compose implementation, `@Preview` iteration, local Android Emulator tests, multi-language screenshot & Play Store asset scripts.
  - **Remote Agents:** Docs/GitHub Pages updates, release notes/copy, CI log triage, dependency audits, and toolkit maintenance. **Never run Android emulators in GitHub Actions or Remote Agent VMs.**
- **Play Store graphics automation:** Keep raw captures (`store-assets/raw/`) and intermediate renders (`store-assets/playstore/`) gitignored, but **commit** final synced Play graphics under `app/src/main/play/listings/*/graphics/` so GitHub Actions (`reusable-play-release.yml`) can publish listings and graphics automatically.
- **Minimal changes & root-cause focus:** Fix root causes rather than adding defensive workarounds. Keep diffs scoped to the user's request; preserve unrelated comments and formatting.

---

## 2. Target Tech Stack & Conventions

- **Language & Build:** Kotlin (official code style), Gradle Kotlin DSL (`.kts`), Version Catalog (`gradle/libs.versions.toml`), KSP (never KAPT), JVM 21.
- **UI:** Jetpack Compose (BOM-managed) + **Material 3 Expressive** + Dynamic Color, `enableEdgeToEdge()`, `androidx.core:core-splashscreen`, Type-safe Navigation Compose (`@Serializable` route objects/classes via `kotlinx-serialization-json`).
- **DI:** Dagger Hilt (`@HiltAndroidApp`, `@AndroidEntryPoint`, `@HiltViewModel`, `@Module`, `@InstallIn`).
- **Persistence (Offline-First):** Room (with `exportSchema = true` and `room.schemaLocation` configured) as local single source of truth; Preferences DataStore for user settings.
- **Async & Reactive Streams:** Kotlin Coroutines + `Flow` / `StateFlow`. Always inject `CoroutineDispatcher`s (or wrap behind a dispatcher provider) where testability matters; never swallow `CancellationException`.
- **Optional Cloud & Monetization (when present in the app):** Firebase (Auth via Credential Manager + Google ID, Firestore, Functions, FCM, Crashlytics, Analytics with explicit consent gating), Google Play Billing (`billing-ktx`), AdMob + UMP consent.

---

## 3. Architecture & Package Layout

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
    ├── component/      # Reusable Material 3 Expressive wrappers
    └── theme/          # Theme, Color, Type, Shapes, Motion, Icons
```

### Strict Layering Rules
1. **Unidirectional Data Flow (MVI / MVVM + Side Effects):**
   - `UiState` is an immutable `data class` exposed as `StateFlow<S>` using `SharingStarted.WhileSubscribed(5_000)`.
   - `UiEvent` is a `sealed interface` representing user intents handled via `onEvent(event: E)`.
   - One-shot `SideEffect`s (navigation, snackbar, Activity-bound prompts like UMP consent / Billing / Credential Manager) MUST use `Channel<SE>(Channel.BUFFERED)` exposed via `receiveAsFlow()` and collected with `repeatOnLifecycle(Lifecycle.State.STARTED)` on `Dispatchers.Main.immediate`. Do **not** use `SharedFlow` for one-shot UI events that must survive brief lifecycle transitions.
2. **Screen / Content Split:**
   - `<Feature>Screen`: stateful entry point; injects `hiltViewModel()`, collects state with `collectAsStateWithLifecycle()`, observes `sideEffect`, and delegates rendering to `<Feature>Content`.
   - `<Feature>Content`: pure, stateless composable taking `state: <Feature>UiState` and lambdas (`onEvent: (<Feature>UiEvent) -> Unit`, `modifier: Modifier = Modifier`). All `@Preview`s target `<Feature>Content`.
3. **No `Context` or `Activity` in ViewModels:**
   - Never inject `Activity` or pass `Activity` into ViewModel methods. Emit a `SideEffect` for Activity-bound SDK calls.
   - Avoid `@ApplicationContext` in ViewModels; use `UiText.StringResource(...)` for strings and inject domain/repository abstractions for platform services.
4. **Modifier Discipline:**
   - Every public reusable composable accepts `modifier: Modifier = Modifier` as its first optional parameter and applies it **once** to the root layout only—never forward the same `modifier` to both a wrapper and a child.
5. **Account & State Isolation:**
   - On sign-out or account switch, clear user-scoped caches, in-memory state, pending deep links, and notifications to prevent cross-account leaks.

---

## 4. Localization & Formatting Rules (EU Top Languages + US)

Target locales: English (`en` default) + major EU locales (e.g., `de`, `es`, `fr`, `hu`, `it`, `nl`, `pl`), declared in `res/xml/locales_config.xml` and wired via `android:localeConfig`.

- **Zero hardcoded user-facing strings** in Kotlin/Compose (including error messages, accessibility `contentDescription`s, snackbars, and dialog titles). Use `stringResource(...)` in UI and `UiText` in ViewModels/UseCases.
- **Pluralization:** Use Android `<plurals>` (`pluralStringResource`) for every count-dependent string (Hungarian, Polish, German, French, and English have different plural rules—never use `if (count == 1) ... else ...`).
- **Format arguments:** Always use positional placeholders (`%1$s`, `%2$d`) when a string has 2+ arguments so translators can reorder clauses safely.
- **Locale-aware formatting:** Format dates, times, numbers, and currencies using `java.time` / `DateTimeFormatter` / `NumberFormat` with the active locale (never hardcode `MM/dd/yyyy` or `$`).
- **Parity check:** Whenever adding or renaming keys in `res/values/strings.xml`, update all `res/values-*/strings.xml` files in the same change.

---

## 5. Security, Privacy & Play Policy Compliance

- **Analytics & Ads Consent:** Respect user opt-out and EU UMP consent before initializing ads or enabling Firebase Analytics collection.
- **ProGuard / R8:** Keep `isMinifyEnabled = true`, `isShrinkResources = true`, and `debugSymbolLevel = "SYMBOL_TABLE"` on `release` builds. Annotate serialized models (`@Serializable` / `@Keep`) cleanly rather than disabling minification.
- **Room Migrations:** Never rely on destructive fallback migrations in production releases once shipped; write and test explicit `Migration`s and commit exported Room schemas.
- **Firestore & Cloud Functions (if used):** Enforce strict ownership/membership rules in `firestore.rules` and server-side purchase verification for Play Billing entitlements.

---

## 6. Testing & Verification

Before claiming any Kotlin/Android change is complete:

1. **Unit tests required** for new/modified UseCases, ViewModels, Mappers, Sorters, Validators, and Repositories using JUnit 4 + MockK + Turbine + `kotlinx-coroutines-test` (`MainDispatcherRule`).
2. **Test error & edge cases:** Empty states, offline/timeout paths, boundary values, long/blank strings, and multi-account state resets.
3. **Verification commands:**
   - Logic / ViewModel / Data changes: `./gradlew testDebugUnitTest`
   - UI / Manifest / Resource / Localization changes: `./gradlew testDebugUnitTest lintDebug`
   - Build / Dependency / Navigation changes: `./gradlew assembleDebug testDebugUnitTest lintDebug`
4. **Static checks:** If `detekt` or `ktlintCheck` is configured in the repo, run it and resolve all warnings before finishing.
