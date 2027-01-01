---
name: android-new-feature
description: >-
  Scaffolds and implements a new native Android feature following v2 best
  practices: App Profile Overrides, coarse Gradle modularisation (or single
  module when overridden), state-driven UDF, Navigation 3 (or Nav2 override),
  app-prefixed reusable Material 3 Expressive components, KDoc, explicit error
  handling, 400-line file modularity, Detekt + Compose Rules, en-GB + EU
  localisation, multi-preview + JVM screenshot coverage, and Fake-first tests.
  Use when the user asks to add a new screen, flow, or feature module.
---

# Android New Feature Workflow (v2)

Follow this procedure when creating a new feature in an Android app repository.

## 1. Git Branch, App Profile Overrides & Conventions Check

1. Check `git status` and `git branch`. If currently on `main`/`master`, proactively create or recommend a descriptive feature branch (`feat/<feature-name>`).
2. Inspect the target repository before creating files:
   - Read the repo's root **`AGENTS.md`** first to check its **UI Component `<Prefix>`** and any **Architecture Profile Overrides** (e.g., single `:app` module, Navigation 2, existing `BaseViewModel`/MockK conventions).
   - Check `settings.gradle.kts`, `gradle/libs.versions.toml`, and `build-logic/` (if multi-module) or `app/build.gradle.kts` (`namespace`).
   - **Inspect `:core:designsystem` (or `ui/component/` and `ui/theme/`)** to inventory all existing `<Prefix>*` composables so you reuse them instead of raw Material 3 composables.
   - Check navigation setup (Navigation 3 keys/`NavDisplay` or Nav2 `Routes.kt`), `:core:testing` fakes, and `res/xml/locales_config.xml`.

## 2. Scaffold & Enforce the 400-Line File Limit

Create only the layers needed (skip empty boilerplate and skip 1-to-1 pass-through UseCases). Before editing any file, check whether it would exceed **400 lines** — if so, proactively split into cohesive files (`<Name>Content.kt`, `<Name>Sections.kt`, `<Name>Dialogs.kt`, `<Name>Sheets.kt`, `<Name>Handler.kt`).

### v2 Multi-Module Default (`:feature:<name>`)
Register `include(":feature:<name>")` in `settings.gradle.kts` with a lean convention-plugin `build.gradle.kts` depending only on `:core:*` (never on other `:feature:*` modules):

```text
feature/<name>/
├── build.gradle.kts               # Applies feature convention plugin + :core:{model,designsystem,data,testing}
└── src/
    ├── main/java/.../feature/<name>/
    │   ├── navigation/<Name>Navigation.kt   # Nav3 key & entryProvider (or Nav2 route if overridden)
    │   ├── domain/<Verb><Name>UseCase.kt    # Optional: only if reused or multi-repo orchestration
    │   ├── ui/
    │   │   ├── <Name>Screen.kt              # Stateful hiltViewModel() wrapper
    │   │   └── <Name>Content.kt             # Stateless UI + @Preview matrix
    │   └── viewmodel/
    │       ├── <Name>UiState.kt             # Immutable data class (includes durable UI feedback)
    │       ├── <Name>UiEvent.kt             # Sealed interface of user intents
    │       └── <Name>ViewModel.kt           # Plain @HiltViewModel (composition over BaseViewModel)
    ├── test/java/.../feature/<name>/        # Fake-first ViewModel / UseCase / Mapper unit tests
    └── screenshotTest/kotlin/.../           # Optional JVM Compose Preview screenshot tests
```

*(For single-module apps or v1 overrides, mirror the same packages under `app/src/main/java/.../feature/<name>/` and honour the repo's existing `BaseViewModel`/Nav2 conventions.)*

## 3. Implementation Checklist

- **State, Feedback & Error Handling:**
  - Use a plain `@HiltViewModel` (composition over `BaseViewModel` unless overridden by the app's `AGENTS.md`).
  - Expose `state: StateFlow<<Name>UiState>` with `SharingStarted.WhileSubscribed(5_000)`.
  - **Model durable UI feedback (snackbars, error banners, dialogs) in `UiState`** with an explicit `onMessageShown(id)` / dismiss event. Use `Channel<SE>(Channel.BUFFERED)` (`receiveAsFlow()` + `repeatOnLifecycle(STARTED)` on `Dispatchers.Main.immediate`) only for ephemeral Activity/system hooks (Play Billing, UMP, Credential Manager, share intents, haptics).
  - Keep `Context` and `Activity` out of `<Name>ViewModel`.
  - Handle errors explicitly (`try/catch` or `runCatching`); **always rethrow `CancellationException`** inside `suspend` functions/Flows and map failures to `Resource.Error(UiText.StringResource(...))` or state feedback.
- **KDoc & Documentation:**
  - Add concise KDoc (`/** ... */`) on every new/modified public and non-trivial `internal` class, interface, UseCase, Repository method, ViewModel, Mapper, `<Prefix>*` composable, and helper — explaining what it does, why non-obvious guards exist, key parameters (`[param]`), and return/error semantics.
- **UI & Material 3 Expressive (`DESIGN.md`):**
  - **Reuse existing `<Prefix>*` composables** from `:core:designsystem` / `ui/component/` over raw Material 3 components; extend or promote patterns repeated across 2+ screens.
  - Use `MaterialTheme.colorScheme`, `typography`, `shapes`, and `motionScheme` exclusively; apply caller `modifier` once on the root composable only; keep list params stable (`ImmutableList` or stability config).
  - Handle `WindowInsets` (`Scaffold` `innerPadding`, `imePadding()`, `navigationBarsPadding()`), 48dp touch targets, semantic roles, Predictive Back, and localised `contentDescription`s.
  - Design for 30–50% EU text expansion (no fixed text widths, explicit `maxLines`/`TextOverflow.Ellipsis`, scrollable layouts at `fontScale = 1.5f`).
- **Localisation (`en-GB` Default + EU):**
  - Write default strings in **British English (`en-GB`)** in `res/values/strings.xml` and update every `res/values-*/strings.xml` locale in `locales_config.xml`.
  - Use `<plurals>` for count-dependent text and positional placeholders (`%1$s`, `%2$d`).
- **Navigation & DI:**
  - Pass primitive IDs only in navigation keys/routes. Wire Nav3 entry providers in `:app` (or Nav2 routes if overridden).
  - Bind repositories in a Hilt `@Module` (`@Binds` preferred over `@Provides`).
- **Previews & Screenshot Guard:**
  - Add `@Preview`s for `<Name>Content` (and any new `<Prefix>*` component) covering Light, Dark, `fontScale = 1.5f`, empty/loading/error states, adaptive width (`widthDp = 840`) where applicable, and long EU-length sample text.
  - Add/update JVM screenshot tests (Compose Preview Screenshot Testing or Roborazzi) when configured in the repo.

## 4. Write Tests (Fakes over Mocks)

Add unit tests mirroring the feature package:
- `<Name>ViewModelTest.kt`: prefer reusable in-memory **Fakes** from `:core:testing` + `MainDispatcherRule` + `Turbine` (avoid brittle `coVerify` MockK chains) to verify initial state, events, durable feedback consumption, error/cancellation handling, and ephemeral side effects.
- UseCase & Mapper tests covering normal, empty, boundary, and `en-GB` (`Locale.UK`) + EU locale formatting cases.
- Optional Robolectric + `createComposeRule()` JVM UI tests for critical user interactions.

## 5. Verify

Run and report the exact results across all modules (omit `:app:` lock):

```bash
./gradlew testDebugUnitTest lintDebug
```

Also run any configured static/screenshot checks (`detekt`, `spotlessCheck` / `ktlintCheck`, `validateDebugScreenshotTest` / `verifyRoborazziDebug`). Confirm no touched file exceeded 400 lines without justification and leave git status/branch clean with Conventional Commits.
