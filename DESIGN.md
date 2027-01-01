---
description: Pure Material 3 Expressive + Dynamic Color design system, app-prefixed reusable component rules (<Prefix>*), 400-line UI modularity, and en-GB + EU localisation UI rules for Jetpack Compose apps.
---

# Design System & UI Guidelines (`DESIGN.md`)

This design system enforces **Pure Material 3 Expressive + Dynamic Color**, reusable app-prefixed UI components, and modular theming so alternative brand themes can be plugged in cleanly later without rewriting feature screens.

---

## 1. Reusable Component Library & App-Prefix Naming (`:core:designsystem` / `ui/component/`)

Every app maintains its own design-system primitives under `:core:designsystem` (or `ui/component/` in single-module apps) and theme tokens under `ui/theme/`.

- **Reuse Existing Composables First:** Always inspect `:core:designsystem` / `ui/component/` before writing any screen, sheet, or dialog. **Prefer existing app-prefixed composables** (e.g., `SLPrimaryButton`, `SLTextButton`, `SLTextField`, `SLDialog`, `SLIconButton`, `SLFloatingButton`) over raw Material 3 composables (`Button`, `OutlinedTextField`, `AlertDialog`, etc.).
- **Extend or Promote — Never Duplicate:** If an existing `<Prefix>*` component lacks a variant or slot, extend it cleanly with backwards-compatible defaults. Once a custom UI pattern repeats across 2+ screens, extract it into `:core:designsystem` / `ui/component/`.
- **App-Specific Prefix Policy (Prefer Over Generic `App*`):**
  - Declare the canonical prefix once in the app's root `AGENTS.md` (e.g., `UI Component Prefix: SL (Shared List)`).
  - Use **2–3 uppercase initials** from the app name (`SL` for *Shared List*, `FC` for *Flashcard*) **only when unambiguous**. Never pick initials that collide with common tech/Android acronyms (`AI`, `UI`, `DB`, `IO`, `ID`, `OS`, `VM`, `AD`, `PR`, `TV`, `PM`); when initials collide, use a short PascalCase word from the app name instead (e.g., `Deck*`, `Note*`).
  - Apply the prefix **only** to design-system primitives and theme tokens (`SLShapes`, `SLIcons`, `SLPrimaryButton`). Keep feature screens, ViewModels, repositories, and domain models unprefixed (`SettingsScreen`, `HomeContent`, `ChecklistRepository`).
- **Wrapper Hygiene, Compose Rules & File Size:**
  - Every public `<Prefix>*` composable accepts `modifier: Modifier = Modifier` as its first optional parameter, applies `modifier` **once** to its root layout only (never to both a wrapper and a child), stays stateless, avoids mutable collection parameters (prefer `ImmutableList` or stability config), includes KDoc, and ships with `@Preview`s. Enforce mechanically with **Detekt + Compose Rules (`io.nlopez.compose.rules:detekt`)**.
  - Keep UI files **under 400 lines** — split large screens into `<Feature>Screen.kt`, `<Feature>Content.kt`, `<Feature>Sections.kt`, `<Feature>Dialogs.kt`, or `<Feature>Sheets.kt`.

---

## 2. Theme Architecture (Pure M3 Expressive + Dynamic Color)

- **Root Theme:** Wrap the app in `MaterialExpressiveTheme` (Material 3 `1.5+` Expressive) using `MotionScheme.expressive()`.
- **Dynamic Color First:**
  - On Android 12+ (API 31+), default to `dynamicDarkColorScheme(context)` / `dynamicLightColorScheme(context)`.
  - Provide cohesive static `LightColorScheme` and `DarkColorScheme` fallbacks for API 24–30 and when Dynamic Color is disabled (never leave Android Studio template `Purple80`/`Purple40` placeholders).
  - Support `AppTheme.SYSTEM`, `AppTheme.LIGHT`, and `AppTheme.DARK`.
- **Edge-to-Edge System Bars:** Call `enableEdgeToEdge(statusBarStyle = ..., navigationBarStyle = ...)` in `Activity` and react to theme changes via `DisposableEffect` rather than mutating `WindowCompat.getInsetsController` inside a bare `SideEffect`.
- **Modular Theme Isolation:** Feature screens reference **only** `MaterialTheme.colorScheme`, `typography`, `shapes`, and `motionScheme` (never raw `Color(0xFF...)` hex literals or hardcoded `FontFamily` overrides). If semantic custom colours are needed (e.g., success/warning), expose them via a `CompositionLocal` extended colour scheme with light and dark variants.

---

## 3. Material 3 Expressive Components, Shapes & Motion

- **Surface Hierarchy:** Express visual elevation through tonal surface containers (`surfaceContainerLowest` → `surfaceContainerLow` → `surfaceContainer` → `surfaceContainerHigh` → `surfaceContainerHighest`) rather than heavy drop shadows.
- **Expressive Controls:** Prefer Material 3 Expressive primitives (`FilledTonalToggleButton` + `ButtonGroupDefaults` connected groups, `SplitButton`, `FloatingToolbar`, `LoadingIndicator`, expressive `Button` shape morphing, `ModalBottomSheet`) wrapped inside `ui/component/` where reused.
- **Grouped List Geometry:** Use rounded outer corners (`large` = `16.dp`) and tight inner corners (`extraSmall` = `4.dp` or `2.dp` gap) for grouped cards/settings items, animating corner transitions with expressive spring specs rather than linear `tween`s.
- **Spring Physics Motion:**
  - Use `MaterialTheme.motionScheme.fastSpatialSpec()` / `defaultSpatialSpec()` for layout, shape, and position changes.
  - Use `MaterialTheme.motionScheme.fastEffectsSpec()` / `defaultEffectsSpec()` for colour and alpha transitions (critically damped, no overshoot).
  - Respect system reduced-motion settings (`ANIMATOR_DURATION_SCALE == 0`).

---

## 4. Typography, Spacing & Adaptive Layouts

- **Typography:** Rely on Material 3 Expressive type scale (`display*`, `headline*`, `title*`, `body*`, `label*`) with emphasised weights for clear hierarchy.
- **Spacing Grid:** Use an `8.dp` base grid (`4.dp`, `8.dp`, `12.dp`, `16.dp`, `24.dp`, `32.dp`). Standard horizontal screen padding: `16.dp` on compact screens, `24.dp` on medium/expanded screens.
- **Adaptive Breakpoints:** Drive layouts from window size classes (`COMPACT < 600.dp`, `MEDIUM 600–839.dp`, `EXPANDED >= 840.dp`). Constrain readable content width on tablets/foldables (`widthIn(max = 600.dp)` or two-pane list-detail via Navigation 3 `SceneStrategy`).

---

## 5. Localisation-Resilient UI (`en-GB` Default + EU)

German, Hungarian, Polish, Dutch, French, Spanish, and Italian strings routinely expand **30–50% longer** than British English (`en-GB`). Every composable must pass these checks:

1. **No Fixed Widths on Text Containers:** Never set hardcoded `Modifier.width(...)` on buttons, chips, tabs, or badges holding localised labels. Use `widthIn(min = ...)` or `weight(1f)`.
2. **Graceful Wrapping & Overflow:**
   - Configure explicit `maxLines` and `overflow = TextOverflow.Ellipsis` (or allow 2 lines where truncation harms clarity, e.g., dialog actions and settings titles).
   - Dialog/sheet action rows: use `FlowRow` or vertical stacking when localised labels overflow on narrow screens or large fonts.
   - Tabs and segmented button groups: keep labels concise or use `PrimaryScrollableTabRow` / icon+label fallback.
3. **Never Concatenate Translated Fragments:** Build complete sentences in XML with positional placeholders (`%1$s`, `%2$d`).
4. **RTL & Mirroring Ready:** Use `padding(start = ..., end = ...)` (never `left`/`right`), `Alignment.CenterStart`/`CenterEnd`, and `Icons.AutoMirrored.*`.
5. **Font Scaling Resilience:** Always size text in `sp` (never `dp`) and ensure screens scroll vertically at `fontScale >= 1.5f`.

---

## 6. Accessibility, Insets & `@Preview` / Screenshot Matrix

- **Minimum Touch Targets:** Every interactive control must be at least **`48.dp × 48.dp`** (`minimumInteractiveComponentSize()` or `sizeIn(minWidth = 48.dp, minHeight = 48.dp)`).
- **Semantics & Contrast:** Localise all meaningful `contentDescription`s (`null` for decorative icons), merge compound list rows with `Modifier.semantics(mergeDescendants = true)`, declare `Role.*` on custom toggles, and rely on paired M3 colour tokens (≥ 4.5:1 text contrast; never colour alone).
- **Edge-to-Edge `WindowInsets`:** Honour `Scaffold` `innerPadding` and apply `imePadding()` / `navigationBarsPadding()` on forms, bottom sheets, and bottom bars so nothing clips behind system gesture bars.
- **Required `@Preview` Matrix** on every new or significantly modified `<Feature>Content` and `<Prefix>*` component (and guard with JVM **Compose Preview Screenshot Testing** or **Roborazzi** in CI where configured):
  1. Light + Dark (`UI_MODE_NIGHT_NO` / `UI_MODE_NIGHT_YES`)
  2. Large font (`fontScale = 1.5f`, `widthDp = 360`)
  3. Long EU string stress test (German/Hungarian-length sample text)
  4. Adaptive width (`widthDp = 840`) when layout adapts across width classes
