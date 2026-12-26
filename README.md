<div align="center">

<img src="docs/assets/banner.svg" alt="QA Engineering Portfolio — evidence over claims. Playwright, Maestro and Appium across two real products." width="100%">

**Independent QA cases against real software. Every claim traces back to a runnable test.**

[![CI](https://github.com/saxons-kicks/qa-engineering-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/saxons-kicks/qa-engineering-portfolio/actions/workflows/ci.yml)
[![Playwright report](https://img.shields.io/badge/latest%20report-Case%2001-2EAD33)](https://saxons-kicks.github.io/qa-engineering-portfolio/reports/case-01/)
[![Tests](https://img.shields.io/badge/web%20tests-63%20passing-2EAD33)](#at-a-glance)
[![Maestro](https://img.shields.io/badge/Maestro-7%20journeys-6C4CF1)](https://maestro.dev)
[![Appium](https://img.shields.io/badge/Appium-2%20native%20proofs-EE376D)](https://appium.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Landing page](https://saxons-kicks.github.io/qa-engineering-portfolio/) ·
[Case 01 report](docs/CASE_01_KERYGMA.md) ·
[Case 03 report](docs/CASE_03_HORTIFRUTI.md) ·
[Test strategy](docs/TEST_STRATEGY.md) ·
[Bug log](docs/BUG_HUNTING_LOG.md) ·
[Português](README.pt-BR.md)

</div>

---

## Why this repository exists

Most test repositories show that tests exist. This one shows **what the tests
caught**.

Each case takes a real product, models the risks that would actually hurt its
users, automates them at the cheapest layer that can see the failure, and
records the defects with root cause and regression coverage. No mocked
screenshots, no invented device runs, no "100% coverage" theatre — just
evidence you can reproduce with two commands.

Two cases are shipped:

| Case | Product | The risk question it answers |
| --- | --- | --- |
| **01 — Kerygma** | A public, offline-first sermon PWA | *Does the app survive no network, real files, and keyboard-only users?* |
| **03 — Hortifruti** | A private Capacitor cash register for a market stall | *Can a wrong price, a hidden product or a lost sale reach a customer?* |

## At a glance

| Metric | Value |
| --- | --- |
| Web test executions | **63** — Case 01: 34 (18 desktop + 8 per mobile profile) · Case 03: 29 |
| Device journeys | **7** Maestro flows on a real Android shell (API 37) |
| Native proofs | **2** Appium specs: contexts, measured layout, scroll lock, PDF artifact |
| Unit tests | **8** on the shared `test-kit` helpers |
| Defects logged | **9** (3 KER + 6 HOR) with root cause, fix and regression test, plus 2 test-design lessons |
| Fixed sleeps | **0** — enforced by a scan that fails the build |
| Assertions of layout | Measured, not assumed: `y=63`, 411×866 CSS px, insets `0px` |

## Read this in 5 minutes

1. **See a failure caught.** [`docs/BUG_HUNTING_LOG.md`](docs/BUG_HUNTING_LOG.md)
   — ten findings, each with the failing scenario and the test that now guards it.
2. **See the method.** [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md) — risk
   model, layer selection, determinism rules and the gates CI enforces.
3. **See the code.** Case 01 lives in
   [`cases/01-kerygma-pwa-e2e/`](cases/01-kerygma-pwa-e2e/), Case 03 in
   [`cases/03-hortifruti-mobile/`](cases/03-hortifruti-mobile/). Both are small,
   typed and readable without a guide.

## Quickstart

```bash
git clone https://github.com/saxons-kicks/qa-engineering-portfolio.git
cd qa-engineering-portfolio
npm ci
npm run verify        # lint + types + unit tests + no-sleep scan + flow syntax
```

`verify` needs nothing but Node 22. The browser suites need the product under
test (Case 01 is public; Case 03 is private):

```bash
git clone https://github.com/saxons-kicks/kerygma ../kerygma
KERYGMA_APP_DIR=../kerygma npm run test:e2e        # 34 tests, 3 browser profiles
```

The **device layers** need an emulator with the debug APK installed; they are
deliberately local-only:

```bash
npm run test:device:case03    # 7 Maestro journeys
npm run test:appium:case03    # 2 Appium proofs
```

Both exit with code `2` — never a false green — when the emulator, APK or
Appium is missing.

## Cases

### Case 01 — Kerygma: offline-first PWA

A sermon editor and presentation app that must work in a church basement with
no signal. The suite drives the **production build** and a real service worker,
not a dev server with offline faked in a test double.

| Layer | What it proves |
| --- | --- |
| IndexedDB seeding | Deterministic fixtures; a real reload survives with data intact |
| Service worker | Offline route replay; assets cached before the network disappears |
| Canvas / PPTX / PDF | Exports are parsed in Node — ZIP structure, PDF header, 1080p PNGs, speaker notes, backup round-trip — not just "a file downloaded" |
| Accessibility | axe WCAG 2.1 A/AA gate; keyboard-only editing path |
| Mobile | Pixel 7 and iPhone 14 emulation with touch and phone viewport |

**Found:** a UI-blocking PPTX import, seven serious a11y violations, and a
silently ignored verse lookup — plus two false positives caught before they
became bad tests. Full report:
[`docs/CASE_01_KERYGMA.md`](docs/CASE_01_KERYGMA.md).

### Case 03 — Hortifruti: mobile cash register

A market-stall register running in a Capacitor shell on a cheap Android phone:
weighed produce, direct-value keypad, off-catalog items, cash/Pix checkout, a
receipt PDF and a device-bound trial license. The private app is tested
three ways:

```mermaid
flowchart LR
    app["Hortifruti APK<br/>Capacitor + React"]
    web["Playwright<br/>360×800 · seeded store"]
    mae["Maestro<br/>7 user journeys"]
    apm["Appium<br/>native proofs"]

    web -->|"production bundle"| app
    mae -->|"real shell, clearState"| app
    apm -->|"NATIVE_APP ↔ WEBVIEW"| app
```

The device layer produced measurements, not opinions: the WebView starts at
`y=63` and ends 63 px above the bottom (24 dp system bars), while
`env(safe-area-inset-*)` evaluates to `0px` — so the proof asserts those
invariants instead of claiming edge-to-edge. The receipt PDF is pulled from the
app cache via `adb run-as` and validated as a real `%PDF-` file (5552 bytes).
The checkout sheet's scroll lock is proved by a programmatic `scrollBy` that
leaves `scrollY` at `0`.

**Found:** four contrast/label defects in the register, a new-product form with
no programmatic field names, and a shell that styles insets it never receives.
Details: [`docs/CASE_03_HORTIFRUTI.md`](docs/CASE_03_HORTIFRUTI.md).

## How the repository is organized

```text
qa-engineering-portfolio/
├── cases/
│   ├── 01-kerygma-pwa-e2e/     Playwright + TypeScript, 6 specs, 3 projects
│   │   ├── src/pages/          Page objects
│   │   ├── src/fixtures/       IndexedDB seeding, deterministic data
│   │   └── src/support/        Binary inspectors (PPTX/PDF/ZIP)
│   └── 03-hortifruti-mobile/   One product, three layers
│       ├── tests/              Playwright web layer (360×800)
│       ├── maestro/            7 YAML journeys + shared subflows
│       └── appium/             Native proofs and the runner
├── packages/test-kit/          Shared, unit-tested helpers
├── scripts/                    Build, serve, device-runner and guardrail scripts
├── docs/                       Strategy, case reports, bug log, ADRs
├── site/                       Static landing page (GitHub Pages)
└── .github/workflows/ci.yml    The pipeline described below
```

## Quality gates

Everything below runs locally with one command and again in CI.

| Command | Guarantees |
| --- | --- |
| `npm run lint` | ESLint on every source, script and test file |
| `npm run typecheck` | Project references, `strict` TypeScript |
| `npm run test:unit` | 8 tests on the shared helpers (PNG/PPTX/PDF parsing) |
| `npm run verify:no-waitfor` | Fails the build on `waitForTimeout`/sleep-based waits |
| `npm run verify:case03` | Parses all 7 Maestro flows; rejects coordinates and unknown commands |
| `npm run verify` | All of the above — the gate you run before a PR |
| `npm run test:e2e` | Case 01: 34 executions across desktop and two mobile profiles |
| `npm run test:web:case03` | Case 03: 29 tests at 360×800 |
| `npm run test:device:case03` | Case 03: 7 Maestro journeys (emulator + APK) |
| `npm run test:appium:case03` | Case 03: 2 native proofs (emulator + installed APK) |

## CI

```mermaid
flowchart LR
    push["push / PR"] --> static["static<br/>lint · types · 8 unit tests<br/>no-sleep scan · flow syntax"]
    static --> e2e["e2e<br/>checks out Kerygma,<br/>runs 34 tests"]
    static --> c3{"CAIXA_REPO<br/>configured?"}
    c3 -->|yes| c3w["case03-web<br/>checks out the app,<br/>runs 29 tests"]
    c3 -->|no| skip["skipped<br/>forks stay green"]
    e2e --> pages["pages (main only)<br/>report + landing page"]
    c3w --> pages
```

CI runs the fast gates and the browser suites on every push. It does **not**
pretend to run the device layers: Maestro and Appium need a booted emulator and
a signed-in APK, so their evidence is recorded in this repository and
reproducible with the commands above. From `main`, CI publishes the landing
page and the Case 01 report, plus the Case 03 report whenever `CAIXA_REPO` is
configured.

## Engineering rules this repo enforces

| Rule | Enforced by |
| --- | --- |
| Test the production build, never the dev server | Case configs; ADR 0002 |
| Seed state deterministically; no shared fixtures | Fixture modules, `clearState` per flow |
| No fixed sleeps — wait on the condition | `verify:no-waitfor` |
| Accessibility is a gate, not a checklist | axe scan in both cases; fails on serious/critical |
| Every logged defect gets a regression test | Bug log entries link the guarding spec |
| Device claims are measured | Appium asserts bounds/insets/bytes |
| Honest labels over impressive ones | README, reports and ADRs state what does not run |

## Documentation map

| Document | What is in it |
| --- | --- |
| [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md) | Risk model, pyramid, determinism rules, CI gates, case roadmap |
| [`docs/CASE_01_KERYGMA.md`](docs/CASE_01_KERYGMA.md) | Case 01 report: scope, layers, evidence, limits |
| [`docs/CASE_03_HORTIFRUTI.md`](docs/CASE_03_HORTIFRUTI.md) | Case 03 report: three layers, measured device evidence |
| [`docs/BUG_HUNTING_LOG.md`](docs/BUG_HUNTING_LOG.md) | Every defect: symptom, root cause, fix, guard |
| [`docs/adr/`](docs/adr/) | Four decisions, with the alternatives that lost |

## Decisions (ADRs)

| ADR | Decision |
| --- | --- |
| [0001](docs/adr/0001-npm-workspaces-and-test-kit.md) | npm workspaces with a unit-tested `test-kit` instead of duplicated helpers |
| [0002](docs/adr/0002-playwright-production-build.md) | Test the production build and real service worker, not a dev server |
| [0003](docs/adr/0003-mobile-automation-maestro-vs-appium.md) | Maestro for journeys, Appium for native invariants |
| [0004](docs/adr/0004-performance-k6-vs-jmeter.md) | k6 over JMeter for the planned performance case |

## Tech stack

| Tool | Role |
| --- | --- |
| [Playwright](https://playwright.dev) 1.66 | Browser E2E, API-level checks, axe integration |
| [TypeScript](https://www.typescriptlang.org) | Strict types across page objects, fixtures and helpers |
| [Vitest](https://vitest.dev) | Unit tests for the shared test kit |
| [Maestro](https://maestro.dev) | Readable YAML mobile journeys |
| [Appium](https://appium.io) + WebdriverIO 9 | Native contexts, layout measurements, file artifacts |
| [axe-core](https://github.com/dequelabs/axe-core) | WCAG 2.1 A/AA gate |
| GitHub Actions + Pages | Fast gates, published reports, landing page |

## Privacy and data

- The Hortifruti app is private. This repository contains **only tests,
  fixtures and tooling** — no app source, APK, keystore or license keys.
- Every user, product and license in the suites is fictional and generated by
  the fixtures.
- Device artifacts (`appium/artifacts/`, reports, traces, videos) are
  gitignored; the emulator path, APK and Appium install come from environment
  variables.

## Roadmap

| Case | Focus | Why it is next |
| --- | --- | --- |
| 02 | REST API + contract testing | Schema drift and auth boundaries are common production failures |
| 04 | Performance (k6) | Same risk-first approach applied to load and latency budgets |
| — | Cross-device mobile matrix | Extend the single-device proofs to a device profile table |

Ideas and corrections are welcome — open an issue with a reproducible scenario.

## License

[MIT](LICENSE). The products under test keep their own licenses; see
[NOTICE](NOTICE).

<div align="center"><sub>Built by <a href="https://github.com/saxons-kicks">@saxons-kicks</a> — tests are the documentation.</sub></div>
