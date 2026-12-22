# ADR 0001 — npm workspaces with a shared test kit

- **Status:** Accepted
- **Date:** 2026-12-19

## Context

The portfolio will host several cases (web E2E, API, mobile, performance, AI
evals). Reusable helpers — deterministic data builders, binary inspectors,
assertion utilities — should not be copy-pasted between cases. At the same time,
each case must remain runnable on its own in CI and easy to read.

## Decision

Use npm workspaces with:

- a root `package.json` that owns lint, typecheck, unit tests and orchestration;
- `packages/test-kit` for pure, unit-tested helpers;
- one workspace per case (`cases/01-...`), each with its own Playwright config,
  reporters and dependencies.

TypeScript project references keep the build graph explicit, and each workspace
declares `@qa-portfolio/test-kit` as a dependency so imports resolve the same
way locally and in CI.

## Consequences

**Positive**

- Shared helpers are tested once and versioned together with their consumers.
- A case can be run alone (`npm run test:e2e -w @qa-portfolio/case-01-kerygma`).
- CI installs once and runs the matrix from the root.

**Negative**

- More configuration than a single flat package.
- Workspace hoisting can hide a missing dependency until CI runs.

## Alternatives considered

- **Single package with folders:** simpler, but blurs case boundaries and makes
  it easy to couple unrelated suites.
- **Separate repositories per case:** maximum isolation, but zero reuse and more
  operational overhead for a portfolio.
