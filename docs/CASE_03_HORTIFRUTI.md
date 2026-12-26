# Case 03 — Hortifruti Mobile

A market-stall cash register (Capacitor shell + React + Vite) that a produce
vendor runs on a cheap Android phone. Weighed items, a direct-value keypad,
off-catalog items, cash/Pix checkout, a receipt PDF and a device-bound trial
license. The source is private; this repository ships the test system, the
fictional seeded fixtures and the device evidence.

Case 03 answers a different question than Case 01: **how do you test the same
money path three ways** — in a browser you control, on the real Android shell,
and with a native driver — without letting any layer lie to you.

## What is automated

| Layer | Technology | Where it runs | What it is for |
| --- | --- | --- | --- |
| Web E2E | Playwright 1.66, Chromium, 360×800, `pt-BR`, seeded localStorage | CI, no device | Money math, catalog, checkout, guardrails, axe gate |
| Device journeys | Maestro 2.14, YAML | Local emulator (needs the debug APK) | Readable user journeys on the real Capacitor shell |
| Native proofs | Appium 2.19 + UiAutomator2 3.10 + WebdriverIO 9 | Local emulator | Contexts, native bounds, insets, scroll lock, PDF artifact |

The web layer runs against a production build of the same code that is packaged
into the APK, pinned to the phone viewport. The device layers run the debug APK
and each flow starts from `clearState: true`; journeys that need catalog data
create one fictional product through the real form. No flow depends on
another and no real catalog data is touched.

## The journeys (Maestro)

1. **Smoke** — four tabs render on a cold start; empty-register hint.
2. **Catalog** — create a weighed product, read its margin, hide it, prove the
   register refuses to offer it, publish it again.
3. **Weight** — 0,500 kg at R$ 10,00/kg → R$ 5,00 live total, checkout sheet.
4. **Direct value and off-catalog** — R$ 10,00 direct value on the same product
   plus a R$ 5,00 avulso item → R$ 15,00.
5. **Checkout** — Pix guardrail with no key, cash via a R$ 20 bill shortcut,
   change R$ 15,00, finalize, receipt button, new empty sale.
6. **Guardrails** — clearing a sale asks first; leaving dirty settings asks
   first; the cancellation path keeps both.
7. **License** — the 7-day trial banner; a well-formed key with a tampered
   signature is rejected by verification and the trial survives.

Every flow avoids fixed sleeps. Focused fields are reached by the TAB order or
by tapping the visible label, because the Capacitor WebView exposes text nodes
but not input metadata to UiAutomator; the two typing strategies are documented
in the flow files themselves.

## The native proofs (Appium)

Recorded on an Android emulator, API 37, 1080×2400 at 420 dpi:

- **Context switching** — the session moves between `NATIVE_APP` and the
  WebView context and asserts it can execute JS in the page.
- **Measured layout** — the native WebView rect is `x=0, y=63, w=1080,
  h=2274`, i.e. 63 px bands top and bottom for the system bars, while
  `env(safe-area-inset-top/bottom)` is `0px` inside the page. The proof asserts
  those invariants (width = display width ±2 px, non-negative inset, bounded
  bottom band) rather than a full-bleed claim; see HOR-006.
- **Scroll lock** — with the checkout sheet open, a programmatic `scrollBy`
  leaves `window.scrollY` at 0.
- **Receipt artifact** — after a real sale, the PDF is read from the app cache
  through `adb run-as`: `%PDF-` header, byte size and the `notinha-pedido-*.pdf`
  filename.
- **License bootstrap** — the first boot seeds a device-bound trial state in
  `localStorage`; the proof reads it back from the page, then continues to the
  sale.

## Defects this case found

All are written up with root cause and regression coverage in
[`BUG_HUNTING_LOG.md`](./BUG_HUNTING_LOG.md):

| ID | Defect | Guard |
| --- | --- | --- |
| HOR-001 | Primary cart CTA below AA contrast | axe gate + visual choice |
| HOR-002 | Disabled catalog row erased text contrast | axe gate |
| HOR-003 | Icon button label did not contain its accessible name | axe gate |
| HOR-004 | Day summary grey 2.52:1, WhatsApp button 1.98:1 | axe gate |
| HOR-005 | New-product form had no programmatic field names | form-scan a11y test + label-based locators |
| HOR-006 | Shell not edge-to-edge on API 37 while styling for insets | measured Appium invariants |

## Reproduce

```bash
npm run test:web:case03        # Playwright: 7 specs, 29 tests (needs CAIXA_APP_DIR)
npm run test:device:case03     # Maestro: 7 YAML flows (needs emulator + APK)
npm run test:appium:case03     # Appium: 2 proofs (needs emulator + installed APK)
```

`test:device:case03` and `test:appium:case03` fail with exit code 2 (not a
false green) when the emulator, the APK or Appium is missing. In CI, the web
layer runs and its report is published under `/reports/case-03/` when the
`CAIXA_REPO` repository variable is configured.

## Honest limits

- The APK is loaded from the emulator, not built in CI; the device suites are
  local-only and their evidence is recorded here rather than asserted on every
  push.
- The Appium proofs assert layout invariants for this device profile, not a
  cross-device matrix.
- Maestro cannot type into the WebView by field name on this shell; the flows
  document the TAB order they rely on, and the app carries the labels that make
  keyboard and screen-reader use correct.
