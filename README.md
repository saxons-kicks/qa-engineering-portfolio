# QA Engineering Portfolio

[Portuguese version](README.pt-BR.md)

[![CI](https://github.com/saxons-kicks/qa-engineering-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/saxons-kicks/qa-engineering-portfolio/actions/workflows/ci.yml)
[![Playwright](https://img.shields.io/badge/Playwright-1.66-2EAD33)](https://playwright.dev)
[![Node](https://img.shields.io/badge/Node-22-339933)](https://nodejs.org)
[![License](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

Evidence-driven QA portfolio. Each case targets a real product, automates the
risky paths end to end, and documents what the automation actually found — not
just the happy path.

**[Latest Playwright report](https://saxons-kicks.github.io/qa-engineering-portfolio/reports/case-01/)**

## Cases

| #   | Case                                                   | What it proves                                                                                                                                                                                         | Status  |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| 01  | [Kerygma — offline-first PWA](docs/CASE_01_KERYGMA.md) | Playwright + TypeScript, POM, deterministic IndexedDB seeding, service-worker offline mode, axe accessibility gate, binary artifact validation (PPTX/PDF/ZIP), mobile emulation on Chromium and WebKit | Shipped |
| 02  | REST API + contract testing                            | Schema contracts, negative paths, auth boundaries, provider/consumer checks                                                                                                                            | Planned |
| 03  | Mobile app automation                                  | Device matrix, gestures, network conditions — Maestro vs Appium decision recorded in an ADR                                                                                                            | Planned |
| 04  | Performance and reliability                            | k6 load profile, SLO thresholds, CI trend reporting                                                                                                                                                    | Planned |
| 05  | AI/LLM feature evaluation                              | Deterministic eval harness, rubric scoring, regression budgets                                                                                                                                         | Planned |

## Case 01 at a glance

- 6 spec files, **34 passing tests** across desktop Chromium, Pixel 7 and
  iPhone 14 profiles (18 desktop + 8 mobile per device).
- Covers the full import → edit → export → backup → restore loop, including
  an 8–10 MB image inside a PPTX and a full IndexedDB wipe/recovery.
- Runs against the **production build with the service worker enabled**, so
  offline behavior is exercised for real instead of being mocked.
- Accessibility is a gate, not an afterthought: `@axe-core/playwright` blocks
  the suite on serious/critical WCAG 2.1 A/AA violations.
- No `waitForTimeout` anywhere — a repository check enforces web-first
  assertions (`npm run verify:no-waitfor`).

### What the automation found

The full write-up is in [docs/BUG_HUNTING_LOG.md](docs/BUG_HUNTING_LOG.md).

| Finding                                                                                                                      | Impact                                           | Resolution                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Synchronous base64 conversion froze the UI when importing an 8–10 MB PPTX image                                              | Import timed out (>30 s); app appeared hung      | Replaced with async `Blob` + `FileReader` conversion — same import completes in ~2.4 s   |
| 7 serious accessibility violations (unlabeled selects, low-contrast text, icon-only delete buttons without accessible names) | Screen-reader and keyboard users blocked         | Fixed in the app; axe suite now runs on every build                                      |
| Verse lookup silently no-ops while the 4 MB BLIVRE dataset is still loading                                                  | User clicks "Buscar Bíblia" and gets no feedback | Reproduced deterministically in the suite; retry policy documented, product fix proposed |
| Import of a single sermon opens the editor instead of returning to the library                                               | Our first assertions were wrong, not the app     | Test intent corrected to assert editor state, then library persistence                   |

## Skill matrix

Mapped from the requirements seen in 2026 QA/SDET job posts
(details and caveats in [docs/TEST_STRATEGY.md](docs/TEST_STRATEGY.md)).

| Skill                           | Portfolio evidence                                                                            |
| ------------------------------- | --------------------------------------------------------------------------------------------- |
| Playwright + TypeScript         | Case 01: page objects, custom fixtures, parallel matrix, traces/screenshots/videos on failure |
| Accessibility testing           | Case 01: axe gate + fixes shipped to the product                                              |
| Offline/PWA testing             | Case 01: real service worker, zero-network reload and search                                  |
| API/contract testing            | Case 02 (planned)                                                                             |
| CI/CD quality gates             | GitHub Actions: lint, typecheck, unit, E2E, Pages publication of the HTML report              |
| Binary/document validation      | Case 01: ZIP parsing of PPTX, PDF signature checks, speaker notes and embedded PNG inspection |
| Performance testing             | Case 04 (planned, k6)                                                                         |
| Mobile automation               | Case 03 (planned, Maestro/Appium ADR)                                                         |
| AI-assisted testing / LLM evals | Case 05 (planned)                                                                             |
| Bug reporting and triage        | `docs/BUG_HUNTING_LOG.md`, reproducible scenarios and before/after evidence                   |

## Repository layout

```
cases/01-kerygma-pwa-e2e/   Playwright suite for the Kerygma PWA
  src/pages/                Page objects
  src/fixtures/             Deterministic fixtures (IndexedDB seeding)
  src/support/              Binary inspectors and PPTX builders
  tests/                    Six spec files, tagged @core/@offline/@a11y/@artifacts
packages/test-kit/          Shared, unit-tested helpers (PNG generator, etc.)
docs/                       Strategy, case report, bug log, ADRs
site/                       Landing page published to GitHub Pages
```

## Running locally

Requirements: Node 22+, npm 10+.

```bash
git clone https://github.com/saxons-kicks/qa-engineering-portfolio.git
cd qa-engineering-portfolio

# The app under test lives in its own repository.
git clone https://github.com/saxons-kicks/kerygma.git ../kerygma

npm install
npm run verify        # lint + typecheck + unit tests + anti-flake guard
npm run test:e2e      # builds the app, then runs the full 3-project matrix
```

If the app is checked out somewhere else, point the suite at it:

```bash
KERYGMA_APP_DIR=/absolute/path/to/kerygma npm run test:e2e
```

Reports land in `cases/01-kerygma-pwa-e2e/playwright-report/`.
Set `KERYGMA_PORT` when the default port is busy.

## CI

`.github/workflows/ci.yml` runs on every push and pull request:

1. static analysis and unit tests (`npm run verify`);
2. the full Playwright matrix against the app's production build;
3. upload of the HTML report, JSON summary, JUnit XML, traces and videos;
4. on `main`, publication of the report to GitHub Pages.

## Documentation

- [Test strategy](docs/TEST_STRATEGY.md)
- [Case 01 report](docs/CASE_01_KERYGMA.md)
- [Bug hunting log](docs/BUG_HUNTING_LOG.md)
- Architecture decisions: [workspaces/test-kit](docs/adr/0001-npm-workspaces-and-test-kit.md),
  [production-build testing](docs/adr/0002-playwright-production-build.md),
  [Maestro vs Appium](docs/adr/0003-mobile-automation-maestro-vs-appium.md),
  [k6 vs JMeter](docs/adr/0004-performance-k6-vs-jmeter.md)

## About

Mateus Meneses — QA Engineer.
[GitHub](https://github.com/saxons-kicks) ·
[LinkedIn](https://www.linkedin.com/in/mateus-meneses-236355231/)

Licensed under the [MIT License](LICENSE). Kerygma and its Bible dataset have
their own notices — see [NOTICE](NOTICE).
