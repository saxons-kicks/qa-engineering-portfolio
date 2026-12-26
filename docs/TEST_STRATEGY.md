# Test Strategy

## Goal

Demonstrate quality engineering judgment, not tool familiarity. Every case
answers three questions:

1. Which failures would hurt a real user the most?
2. What is the cheapest layer that can catch each of them?
3. What evidence proves the test is trustworthy (determinism, failure output,
   CI enforcement)?

## Risk-based selection

For Kerygma (Case 01), the product is an offline-first sermon editor used in
low-connectivity environments. The dominant risks are not cosmetic:

| Risk                                                   | User impact                            | Layer chosen                                              |
| ------------------------------------------------------ | -------------------------------------- | --------------------------------------------------------- |
| Data loss after IndexedDB wipe, backup restore failure | Irrecoverable sermon content           | E2E round-trip with real ZIP backup                       |
| Broken offline mode after SW update                    | App unusable where it is needed most   | E2E with network disabled and real service worker         |
| Corrupted exports (PPTX/PDF/offline HTML)              | Broken material on Sunday morning      | Binary validation (ZIP, PDF header, embedded PNGs, notes) |
| Large media import hanging the editor                  | Perceived data loss / abandoned import | E2E with an 8–10 MB image and explicit timeout budget     |
| Accessibility regressions                              | Entire user groups blocked             | axe gate on serious/critical WCAG 2.1 A/AA                |
| Version/autosave conflicts                             | Silent overwrite of edits              | E2E manual version save + restore                         |

Integration-heavy risks are tested through the UI because the failure modes are
cross-boundary: IndexedDB, service worker cache, File System APIs, canvas
rendering and third-party parsers. Pure logic that can be isolated is covered by
unit tests instead (see `packages/test-kit`).

## Test pyramid in this repository

```
          E2E (Playwright)            real product, production build, 3 profiles
      ────────────────────────
        Component/contract        planned for Cases 02+
    ──────────────────────────────
              Unit                packages/test-kit, pure helpers
```

The E2E layer is intentionally selective: 6 specs, 34 test executions, no
duplicated happy paths. Each spec maps to one risk cluster.

## Determinism rules

- **Seeded state, never shared state.** Every test receives a fresh browser
  context; the fixture writes a known set of sermons directly into IndexedDB
  before the app boots.
- **Pinned locale and timezone** (`pt-BR`, `America/Sao_Paulo`) to keep date and
  number formatting stable.
- **Production build, not dev server.** The service worker only exists in the
  build, so offline tests would be meaningless otherwise.
- **No `waitForTimeout`.** `npm run verify:no-waitfor` fails the build on any
  occurrence. Assertions are web-first; `expect.poll` is reserved for values
  that are not DOM events (canvas pixels, IndexedDB reads).
- **Retries only in CI** (one), with traces and video on first retry.

## Device matrix

| Project                       | Engine   | Why                                 |
| ----------------------------- | -------- | ----------------------------------- |
| `desktop-chromium` (1440×900) | Chromium | Primary authoring workflow          |
| `mobile-pixel-7`              | Chromium | Android/PWA install path            |
| `mobile-iphone-14`            | WebKit   | iOS rendering and touch constraints |

Desktop-only journeys (exports, backup) are tagged `@desktop`. The mobile
projects run `@core`/`@mobile` specs: library, offline, canvas, business rules,
editor and pulpit mode.

## Accessibility gate

`@axe-core/playwright` scans the library, Bible, settings and import surfaces.
The suite fails on `serious` and `critical` violations for WCAG 2.1 A/AA.
Scanning is scoped to rendered content: hidden modals are opened explicitly
before scanning so the gate does not silently pass on unrendered UI.

## Artifact validation

Exports are treated as data contracts:

- PPTX: unzip, assert slide XML, embedded PNG count/bytes, speaker notes.
- PDF: `%PDF-` signature and non-trivial size.
- Standalone HTML: counter, embedded `data:image/jpeg` payload, real offline
  re-open with keyboard navigation and blackout.
- Portable bundle / full backup: JSON schema tags and round-trip after wiping
  IndexedDB.

## CI quality gates

1. `npm run verify` — lint, typecheck, unit tests, anti-`waitForTimeout` guard.
2. Playwright matrix against the built app.
3. Artifacts uploaded even on failure (report, JSON, JUnit, traces, video).
4. HTML report published to GitHub Pages from `main`.

A red pipeline blocks the case. Flaky tests are fixed or quarantined with an
issue and an owner — never silently retried forever.

## Case 03 — Hortifruti Mobile (Capacitor Android cash register)

The private product is a market-stall register: weighed produce, direct-value
keypad, off-catalog items, change/checkout, a shareable receipt PDF and a
device-bound trial license. The automation proves the money path first.

| Risk (what actually hurts)                              | User impact                                  | Layer chosen                                                        |
| ------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------- |
| Wrong total on weighed or direct-value items            | Customer overcharged or shortchanged         | Web E2E with seeded local store at 360×800; Maestro weigh/add flow  |
| Hidden product still offered at the register            | Owner cannot retire an item from sale        | Web E2E (typed filter) + Maestro catalog flow (hide, re-publish)    |
| Change/checkout arithmetic mistake                      | Cash discrepancy at the counter              | Web E2E + Maestro cash flow using bill shortcuts, asserts R$ 15,00  |
| Accidental destructive action (clear cart, leave form)  | Lost day of sales                            | Maestro confirmation round trip: cancel stays, confirm clears      |
| Tampered license key accepted                           | Revenue loss / trial bypass                  | Web E2E + Maestro with a well-formed token and a bad signature      |
| Edge-to-edge / system-bar layout breakage               | Unreachable controls or hidden price row     | Appium: native WebView bounds measured against `wm size`            |
| Corrupt receipt PDF                                    | Customer cannot receive proof of purchase    | Appium: pull file from device cache, assert `%PDF-` and size        |
| Background scroll bleeding under a modal                | Mistap on the checkout sheet                 | Appium: programmatic `scrollBy` under the modal, assert `scrollY`   |
| Accessibility of the register (labels, focus, contrast) | Low-vision and keyboard users blocked        | axe gate (serious/critical, WCAG 2.1 A/AA) + visible labels added   |

**Three deliberate layers, each with a different failure visibility:**

1. **Playwright web layer** (7 specs / 29 tests, 360×800, seeded localStorage,
   `pt-BR`) is the fast feedback loop and the home of money assertions and the
   axe gate. It runs in CI without a device.
2. **Maestro flows** (7 YAML journeys on the debug APK, `clearState: true`) run
   the real Capacitor shell on an emulator. They are written for reviewability:
   every flow starts from `clearState`, the ones that need catalog data create
   their own fictional product, nothing depends on coordinates, and there are no
   fixed sleeps.
3. **Appium (WebdriverIO 9)** carries the proofs Maestro expresses poorly:
   context switching (`NATIVE_APP` ↔ `WEBVIEW_*`), native WebView bounds,
   `env(safe-area-inset-*)`, real scroll lock inside the WebView, and a PDF
   pulled from the app's private cache through `run-as`.

**Device-automation reality recorded while building this**, so the flows are
not accidental:

- The Capacitor WebView exposes text nodes to UiAutomator but **not** form-field
  metadata: `<input>` elements appear as text-less `android.widget.EditText`
  nodes. Maestro therefore types through the TAB focus order (7 stops before the
  product-name field on the prices screen) or by tapping the field's visible
  `<label>`; the app received programmatic `htmlFor`/`id` pairs and a dedicated
  `aria-label` on the register search to make that path legitimate rather than
  accidental.
- Regex assertions match the **whole** accessibility node text, so assertions
  use the node's real string or an anchored `.*…*` pattern — never a substring
  guess.
- Physical display is 1080×2400 at 420 dpi (411×866 CSS px, dpr 2.625); the
  WebView is inset 63 px top and bottom by the status/navigation bars on this
  target, which is why the Appium proof asserts measured bounds instead of a
  full-bleed claim.

## Market mapping (method note)

The skill matrix in the README is derived from a snapshot of 2026 QA/SDET job
postings and public surveys collected while planning this portfolio. Percentages
quoted in conversation are directional, not statistically rigorous. The mapping
is updated when a new case ships, because evidence beats keyword lists.

## Case roadmap

| Case                 | Why next                                                                                          | Planned stack                                             |
| -------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| 02 — API + contracts | API testing appears in roughly a third of postings; contract drift is a common production failure | Playwright API + JSON Schema, OpenAPI validation          |
| 03 — Mobile ✅       | Mobile automation is still mostly Appium in enterprises, with Maestro rising for flows            | Shipped: Maestro journeys + Appium native proofs (ADR 0003) |
| 04 — Performance     | Load behavior is rarely covered by QA portfolios; k6 is code-first and CI-friendly                | k6 with thresholds and trend artifact                     |
| 05 — AI/LLM evals    | Growing demand, few credible public examples                                                      | Deterministic harness, rubric scoring, regression budgets |

## Out of scope (deliberate)

- Visual regression snapshots: high maintenance, low signal while the UI is
  still changing.
- Cross-browser beyond Chromium/WebKit: Firefox is planned once Case 02 lands.
- Penetration testing: the portfolio documents defensive checks only.
