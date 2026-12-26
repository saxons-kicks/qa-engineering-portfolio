# ADR 0003 — Maestro first, Appium where the matrix demands it

- **Status:** Accepted — implemented in Case 03
- **Date:** 2026-12-19 (decided), 2026-12-25 (implemented), 2026-12-26 (device-verified)

## Context

Case 03 needs mobile automation. The 2026 market still defaults to Appium in
enterprise teams, while Maestro is gaining ground for fast, declarative flow
testing. The portfolio should demonstrate judgment, not pick a side by fashion.

## Decision

Start Case 03 with **Maestro** for user-journey flows (onboarding, login,
navigation, offline states), because:

- YAML flows are readable and reviewable by non-programmers;
- setup is light on a local machine and in CI;
- flakiness is reduced by built-in tolerance for animations and async UI.

Add **Appium** (WebdriverIO) for the scenarios Maestro handles poorly:

- deep gesture/precision interaction and hardware-backed features;
- cross-platform matrices that require a single driver API;
- integration with existing enterprise device clouds.

Both suites will share the same test data and reporting tags so results are
comparable.

## Consequences

**Positive**

- Shows both the modern flow-testing tool and the enterprise standard.
- Keeps the fast suite fast and reserves the heavier tool for real gaps.

**Negative**

- Two toolchains to maintain.
- Maestro's ecosystem is smaller; some edge cases lack documentation.

## Implementation evidence (2026-12-25)

The split described above is now the structure of `cases/03-hortifruti-mobile`:

- **Maestro** owns the readable journeys: navigation, catalog/price editing,
  fractional weight and direct-price keypad, checkout with change, Pix-without-key
  warning, destructive confirmations, and trial/tampered-license states. Flows run
  with `launchApp: { clearState: true }` and create their own fictional product, so
  they never depend on customer data. A Vitest linter (`lintMaestroDirectory`)
  rejects unknown commands, fixed `tapOn.point`, over-long waits and missing
  assertions before any device is involved.
- **Appium (WebdriverIO 9 + UiAutomator2)** owns the proofs Maestro cannot express:
  `NATIVE_APP`/`WEBVIEW_*` context switching, WebView bounds measured on the native
  side and compared with `wm size`, the body scroll lock behind a modal (proved by
  a programmatic `scrollBy` that must leave `scrollY` at 0), and the receipt PDF
  artifact read from the app cache via `adb run-as` (`%PDF-` header, byte size and
  filename). The bounds check is deliberately an invariant on *measured* values,
  not a full-bleed claim: on this target (1080×2400 at 420 dpi, CSS 411×866) the
  WebView starts at y=63 and stops 63 px above the display bottom, i.e. it is
  laid out *between* the 24 dp status and navigation bars, while
  `env(safe-area-inset-*)` is 0 — the app is **not** drawing edge-to-edge on
  API 37.
- **Typing in the Capacitor WebView** is the known weak spot of UiAutomator: the
  WebView exposes text nodes but renders `<input>` as a text-less
  `android.widget.EditText`. Flows therefore type through the TAB focus order
  (documented stop by stop in `maestro/subflows/prepare-demo-product.yaml`) or by
  tapping the field's visible `<label>`. The app gained real `htmlFor`/`id`
  associations and an `aria-label` on the register search so this path is
  supported behaviour, not a hack. Regex assertions match the whole accessibility
  node, so flows assert the node's actual string or an anchored `.*…*` pattern.
- **Playwright** covers the same web bundle at 360×800 for fast feedback: 7 specs,
  29 tests, axe WCAG 2.1 A/AA serious/critical, deterministic seeded state and a
  PDF download inspection that parses bytes. Opening the new-product form is part
  of the a11y scan and the page object locates its fields by label, so the
  programmatic names added for the device flows cannot regress silently.

The two device layers run locally against a debug APK referenced by environment
variables; neither the APK nor the app source is versioned in this repository.
As a consequence, device jobs are **not** part of the public CI default path — the
web job is gated on the `CAIXA_REPO` repository variable.

## Alternatives considered

- **Appium only:** representative of enterprises, but slow feedback for simple
  flows.
- **Maestro only:** misses precision gestures and device-cloud integration that
  job posts still ask for.
- **Detox:** excellent for React Native, but the target app is not guaranteed to
  be RN.
