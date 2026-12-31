---
description: Pure Material 3 Expressive + Dynamic Color design system and EU/US localization UI rules for native Android Jetpack Compose apps.
---

# Design System & UI Guidelines (`DESIGN.md`)

This design system enforces **Pure Material 3 Expressive + Dynamic Color** with modular theming so alternative brand themes can be plugged in cleanly later without rewriting feature screens.

---

## 1. Theme Architecture (Pure M3 Expressive + Dynamic Color)

- **Root Theme:** Wrap the app in `MaterialExpressiveTheme` (Material 3 `1.5+` Expressive) using `MotionScheme.expressive()`.
- **Dynamic Color First:**
  - On Android 12+ (API 31+), default to `dynamicDarkColorScheme(context)` / `dynamicLightColorScheme(context)`.
  - Provide an intentional, cohesive static `LightColorScheme` and `DarkColorScheme` fallback for API 24–30 and when the user disables Dynamic Color (never leave Android Studio template `Purple80`/`Purple40` placeholders).
  - Support `AppTheme.SYSTEM`, `AppTheme.LIGHT`, and `AppTheme.DARK`.
- **Edge-to-Edge System Bars:**
  - Call `enableEdgeToEdge(statusBarStyle = ..., navigationBarStyle = ...)` in `Activity` and react to theme changes via `DisposableEffect`—do not mutate `WindowCompat.getInsetsController` manually inside a bare `SideEffect` without handling pre-API 29 scrims.
- **Modular Theme Isolation:**
  - Feature screens must reference **only** `MaterialTheme.colorScheme`, `MaterialTheme.typography`, `MaterialTheme.shapes`, and `MaterialTheme.motionScheme` (never raw `Color(0xFF...)` hex literals or hardcoded `FontFamily` overrides inside feature code).
  - Semantic custom colors (if ever needed, e.g., success/warning) must be provided via a dedicated `CompositionLocal` extended color scheme with light and dark variants.

---

## 2. Material 3 Expressive Components, Shapes & Motion

- **Surface Hierarchy:** Express visual elevation through tonal surface containers (`surfaceContainerLowest` → `surfaceContainerLow` → `surfaceContainer` → `surfaceContainerHigh` → `surfaceContainerHighest`) rather than heavy drop shadows.
- **Expressive Controls:** Prefer Material 3 Expressive primitives where they fit the interaction—`FilledTonalToggleButton` + `ButtonGroupDefaults` connected groups, `SplitButton`, `FloatingToolbar`, `LoadingIndicator`, expressive `Button` shape morphing on press, and `ModalBottomSheet`.
- **Grouped List Geometry:** Use rounded outer corners (`large` = `16.dp`) and tight inner corners (`extraSmall` = `4.dp` or `2.dp` gap) for grouped cards/settings items, animating corner transitions with expressive spring specs rather than flat linear `tween`s.
- **Spring Physics Motion:**
  - Use `MaterialTheme.motionScheme.fastSpatialSpec()` / `defaultSpatialSpec()` for layout, shape, and position changes (may gently overshoot).
  - Use `MaterialTheme.motionScheme.fastEffectsSpec()` / `defaultEffectsSpec()` for color, alpha, and opacity transitions (critically damped, never overshoots).
  - Respect system reduced-motion preferences (`ANIMATOR_DURATION_SCALE == 0`).

---

## 3. Typography & Spacing Scale

- **Typography:** Rely on Material 3 Expressive type scale (`display*`, `headline*`, `title*`, `body*`, `label*`) with emphasized weights for hierarchy and clear scannability.
- **Spacing Grid:** Use an `8.dp` base grid (`4.dp`, `8.dp`, `12.dp`, `16.dp`, `24.dp`, `32.dp`). Standard horizontal screen padding: `16.dp` on compact screens, `24.dp` on medium/expanded screens.
- **Adaptive Layouts:** Drive breakpoints from window size classes (`COMPACT < 600.dp`, `MEDIUM 600–839.dp`, `EXPANDED >= 840.dp`). Constrain readable content width on tablets/foldables (`widthIn(max = 600.dp)` for forms/lists or two-pane list-detail).

---

## 4. Localization-Resilient UI (EU Top Languages + US)

German, Hungarian, Polish, Dutch, French, Spanish, and Italian strings routinely expand **30–50% longer** than English. Every composable must pass these checks:

1. **No Fixed Widths on Text Containers:** Never use hardcoded `Modifier.width(...)` on buttons, chips, tabs, or badges containing localized labels. Use `widthIn(min = ...)` or `weight(1f)`.
2. **Graceful Wrapping & Overflow:**
   - Primary titles, list items, and button labels: explicitly configure `maxLines` and `overflow = TextOverflow.Ellipsis` (or allow 2 lines where truncation harms meaning, e.g., dialog actions and settings titles).
   - Dialog/sheet action rows: use `FlowRow` or vertical stacking when localized confirm/cancel labels overflow on narrow screens or large font scales.
   - Tabs and segmented button groups: keep labels concise or use `PrimaryScrollableTabRow` / icon+label fallback so German/Hungarian labels never clip.
3. **Never Concatenate Translated Fragments:** Build full sentences in XML with positional placeholders (`%1$s`).
4. **RTL & Mirroring Ready:** Use `padding(start = ..., end = ...)` (never `left`/`right`), `Alignment.CenterStart`/`CenterEnd`, and `Icons.AutoMirrored.*` for directional icons.
5. **Font Scaling Resilience:** Never lock text sizes in `dp`; always use `sp` and ensure every screen scrolls vertically (`LazyColumn` or `verticalScroll`) when `fontScale >= 1.5f`.

---

## 5. Accessibility & Insets Checklist

- **Minimum Touch Targets:** Every interactive element must be at least **`48.dp × 48.dp`** (rely on Material 3 `minimumInteractiveComponentSize()` or explicit `sizeIn(minWidth = 48.dp, minHeight = 48.dp)`).
- **Content Descriptions & Semantics:**
  - Every meaningful `Icon` / `IconButton` has a localized `contentDescription`; purely decorative icons pass `contentDescription = null`.
  - Group compound list rows with `Modifier.semantics(mergeDescendants = true)` so TalkBack reads them as a single cohesive unit.
  - Set explicit `Role.RadioButton`, `Role.Checkbox`, `Role.Switch`, or `Role.Tab` on custom toggle/selector controls.
- **Color Contrast:** Rely on paired Material 3 tokens (`primary`/`onPrimary`, `surfaceContainer`/`onSurface`, `errorContainer`/`onErrorContainer`) to guarantee ≥ 4.5:1 text contrast (≥ 3:1 for large text/icons). Never communicate state by color alone—pair with icon or text.
- **Edge-to-Edge `WindowInsets`:**
  - Use `Scaffold` `contentWindowInsets` and apply `Modifier.padding(innerPadding)` cleanly.
  - Handle keyboard overlap with `imePadding()` / `navigationBarsPadding()` on forms, bottom sheets, and bottom action bars.
  - Never clip FABs, snackbars, or bottom banners behind system gesture bars.

---

## 6. Required `@Preview` Matrix

Every new or significantly modified `<Feature>Content` composable must include previews covering:

1. **Light + Dark** (`uiMode = Configuration.UI_MODE_NIGHT_NO` and `UI_MODE_NIGHT_YES`).
2. **Large Font / Accessibility** (`fontScale = 1.5f` on a narrow phone width `360dp`).
3. **Long EU String Stress Test** (sample state with realistic German/Hungarian-length labels).
4. **Adaptive Width** (tablet/foldable `widthDp = 840` when layout adapts across width classes).

Define a reusable multi-preview annotation (e.g., `@ThemeAndFontPreviews`) in `ui/theme/` so screens stay concise.
