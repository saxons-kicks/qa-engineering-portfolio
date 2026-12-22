# ADR 0003 — Maestro first, Appium where the matrix demands it

- **Status:** Proposed (Case 03)
- **Date:** 2026-12-19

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

## Alternatives considered

- **Appium only:** representative of enterprises, but slow feedback for simple
  flows.
- **Maestro only:** misses precision gestures and device-cloud integration that
  job posts still ask for.
- **Detox:** excellent for React Native, but the target app is not guaranteed to
  be RN.
