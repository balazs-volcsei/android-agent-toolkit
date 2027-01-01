---
name: android-new-feature
description: >-
  Scaffolds and implements a new native Android feature following Clean
  Architecture, MVI/MVVM with Channel-based Side Effects, app-prefixed reusable
  Material 3 Expressive components, KDoc, explicit error handling, 400-line
  file modularity, en-GB + EU localisation, multi-preview coverage, and unit
  tests. Use when the user asks to add a new screen, flow, or feature module.
---

# Android New Feature Workflow

Follow this procedure when creating a new feature in an Android app repository.

## 1. Git Branch & Existing Conventions Check

1. Check `git status` and `git branch`. If currently on `main`/`master`, proactively create or recommend a descriptive feature branch (`feat/<feature-name>`).
2. Inspect the target repository before creating files:
   - Check `app/build.gradle.kts` (`namespace`), `gradle/libs.versions.toml`, and root `AGENTS.md` (for the app's UI component `<Prefix>`).
   - **Inspect `ui/component/` and `ui/theme/`** to inventory all existing `<Prefix>*` composables (e.g., `SLPrimaryButton`, `SLTextField`, `SLDialog`, `SLIconButton`) so you reuse them instead of raw Material 3 composables.
   - Check `core/base/` (`BaseViewModel`, `UiState`, `UiEvent`, `Resource`), `core/navigation/Routes.kt`, and `app/src/main/res/xml/locales_config.xml`.

## 2. Scaffold & Enforce the 400-Line File Limit

Create only the layers needed (avoid empty boilerplate). Before editing any existing file or adding a new module, check whether it would exceed **400 lines** — if so, proactively split it into cohesive smaller files (`<Name>Content.kt`, `<Name>Sections.kt`, `<Name>Dialogs.kt`, `<Name>Sheets.kt`, `<Name>Handler.kt`):

```text
feature/<name>/
├── data/
│   ├── mapper/<Name>Mapper.kt
│   └── repository/<Name>RepositoryImpl.kt
├── domain/
│   ├── model/<Name>Model.kt
│   ├── repository/<Name>Repository.kt
│   └── usecase/<Verb><Name>UseCase.kt
└── presentation/
    ├── ui/
    │   ├── <Name>Screen.kt        # Stateful hiltViewModel() wrapper + SideEffect collection
    │   └── <Name>Content.kt       # Stateless UI + @Preview matrix (extract Sections/Dialogs if > 400 lines)
    └── viewmodel/
        ├── <Name>UiState.kt       # Immutable data class
        ├── <Name>UiEvent.kt       # Sealed interface of user intents
        ├── <Name>SideEffect.kt    # Sealed interface of one-shot effects
        └── <Name>ViewModel.kt     # @HiltViewModel, StateFlow + Channel(BUFFERED) sideEffect
```

## 3. Implementation Checklist

- **State, Side Effects & Error Handling:**
  - Expose `state: StateFlow<<Name>UiState>` with `SharingStarted.WhileSubscribed(5_000)`.
  - Emit one-shot effects via `Channel<<Name>SideEffect>(Channel.BUFFERED)` (`receiveAsFlow()`), collected in `<Name>Screen` with `repeatOnLifecycle(Lifecycle.State.STARTED)` on `Dispatchers.Main.immediate`.
  - Keep `Context` and `Activity` out of `<Name>ViewModel`.
  - Handle errors explicitly with `try/catch` (or `runCatching`); **always rethrow `CancellationException`** inside `suspend` functions/Flows and map failures to `Resource.Error(UiText.StringResource(...))` or user feedback.
- **KDoc & Documentation:**
  - Add concise KDoc (`/** ... */`) on every new/modified public and non-trivial `internal` class, interface, UseCase, Repository method, ViewModel, Mapper, `<Prefix>*` composable, and helper — explaining what it does, why non-obvious guards exist, key parameters (`[param]`), and error/return semantics.
- **UI & Material 3 Expressive (`DESIGN.md`):**
  - **Reuse existing `<Prefix>*` composables** from `ui/component/` over raw Material 3 components; extend or promote patterns repeated across 2+ screens.
  - Use `MaterialTheme.colorScheme`, `typography`, `shapes`, and `motionScheme` exclusively; apply caller `modifier` once on the root composable only.
  - Handle `WindowInsets` (`Scaffold` `innerPadding`, `imePadding()`, `navigationBarsPadding()`), 48dp touch targets, semantic roles, and localised `contentDescription`s.
  - Design for 30–50% EU text expansion (no fixed text widths, explicit `maxLines`/`TextOverflow.Ellipsis`, scrollable layouts at `fontScale = 1.5f`).
- **Localisation (`en-GB` Default + EU):**
  - Write default strings in **British English (`en-GB`)** in `res/values/strings.xml` and update every `res/values-*/strings.xml` locale in `locales_config.xml`.
  - Use `<plurals>` for count-dependent text and positional placeholders (`%1$s`, `%2$d`).
- **Navigation & DI:**
  - Add a `@Serializable` route (primitive IDs only) in `core/navigation/Routes.kt` and wire it in `MainNavGraphs.kt` / `MainNavHost.kt`.
  - Bind repositories in a Hilt `@Module` (`@Binds` preferred over `@Provides` where applicable).
- **Previews:**
  - Add `@Preview`s for `<Name>Content` (and any new `<Prefix>*` component) covering Light, Dark, `fontScale = 1.5f`, empty/loading/error states, and long EU-length sample text.

## 4. Write Unit Tests

Add unit tests mirroring the source package under `app/src/test/java/.../feature/<name>/`:
- `<Name>ViewModelTest.kt`: use `MainDispatcherRule`, `MockK`, and `Turbine` to verify initial state, events, error/exception handling, and emitted side effects.
- UseCase & Mapper tests covering normal, empty, boundary, and `en-GB` (`Locale.UK`) + EU locale formatting cases.

## 5. Verify

Run and report the exact results of:

```bash
./gradlew testDebugUnitTest lintDebug
```

Confirm no touched file exceeded 400 lines without justification, fix any test failures or new Lint warnings, and leave git status/branch clean with Conventional Commits.
