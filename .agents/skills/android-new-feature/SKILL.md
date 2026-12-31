---
name: android-new-feature
description: >-
  Scaffolds and implements a new native Android feature following Clean
  Architecture, MVI/MVVM with Channel-based Side Effects, Jetpack Compose,
  Pure Material 3 Expressive + Dynamic Color, EU/US localization resilience,
  multi-preview coverage, and unit tests. Use when the user asks to add a new
  screen, flow, or feature module to an Android app.
---

# Android New Feature Workflow

Follow this procedure when creating a new feature in an Android app repository.

## 1. Inspect Existing Conventions First

Before creating files, inspect the target repository to align naming and package prefixes:
- Check `app/build.gradle.kts` (`namespace`) and `gradle/libs.versions.toml`.
- Check `core/base/` (`BaseViewModel`, `UiState`, `UiEvent`, `Resource`), `core/navigation/Routes.kt`, and `ui/theme/`.
- Check `app/src/main/res/xml/locales_config.xml` and all `res/values-*/strings.xml` directories.

## 2. Scaffold the Feature Package

Create only the layers needed (avoid empty boilerplate files):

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
    │   └── <Name>Content.kt       # Stateless UI + @Preview matrix
    └── viewmodel/
        ├── <Name>UiState.kt       # Immutable data class
        ├── <Name>UiEvent.kt       # Sealed interface of user intents
        ├── <Name>SideEffect.kt    # Sealed interface of one-shot effects (navigation, snackbar, Activity SDK prompts)
        └── <Name>ViewModel.kt     # @HiltViewModel, StateFlow + Channel(BUFFERED) sideEffect
```

## 3. Implementation Checklist

- **State & Side Effects:**
  - Expose `state: StateFlow<<Name>UiState>` with `SharingStarted.WhileSubscribed(5_000)`.
  - Emit one-shot effects via `Channel<<Name>SideEffect>(Channel.BUFFERED)` (`receiveAsFlow()`), collected in `<Name>Screen` inside `LaunchedEffect` + `repeatOnLifecycle(Lifecycle.State.STARTED)` on `Dispatchers.Main.immediate`.
  - Keep `Context` and `Activity` out of `<Name>ViewModel`.
- **UI & Material 3 Expressive (`DESIGN.md`):**
  - Use `MaterialTheme.colorScheme`, `typography`, `shapes`, and `motionScheme` exclusively.
  - Apply caller `modifier` once on the root composable only.
  - Handle `WindowInsets` (`Scaffold` `innerPadding`, `imePadding()`, `navigationBarsPadding()`).
  - Ensure 48dp minimum touch targets, semantic roles, and localized `contentDescription`s.
  - Design for 30–50% EU text expansion (no fixed text widths, explicit `maxLines`/`TextOverflow.Ellipsis`, scrollable layouts at `fontScale = 1.5f`).
- **Localization:**
  - Add all new user-facing strings to `res/values/strings.xml` and every `res/values-*/strings.xml` locale in `locales_config.xml`.
  - Use `<plurals>` for count-dependent text and positional placeholders (`%1$s`, `%2$d`).
- **Navigation & DI:**
  - Add a `@Serializable` route in `core/navigation/Routes.kt` and wire it in `MainNavGraphs.kt` / `MainNavHost.kt`.
  - Bind repositories in a Hilt `@Module` (`@Binds` preferred over `@Provides` where applicable).
- **Previews:**
  - Add `@Preview`s for `<Name>Content` covering Light, Dark, `fontScale = 1.5f`, empty/loading/error states, and long EU-length sample text.

## 4. Write Unit Tests

Add unit tests mirroring the source package under `app/src/test/java/.../feature/<name>/`:
- `<Name>ViewModelTest.kt`: use `MainDispatcherRule`, `MockK`, and `Turbine` to verify initial state, event handling, error paths, and emitted side effects.
- UseCase & Mapper tests covering normal, empty, and boundary cases.

## 5. Verify

Run and report the exact results of:

```bash
./gradlew testDebugUnitTest lintDebug
```

Fix any test failures or new Lint warnings before finishing.
