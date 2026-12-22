# ADR 0002 — Test the production build with service workers enabled

- **Status:** Accepted
- **Date:** 2026-12-19

## Context

Kerygma is an offline-first PWA. Its most important behavior — reloading and
searching with no network — depends on the generated service worker, which is
only emitted by `vite build`. Testing against `vite dev` would mock away the
exact mechanism under test.

## Decision

Playwright's `webServer` runs `npm run build && npm run preview` in the app
directory and points `baseURL` at the preview server. Service workers are
allowed in the browser context. Offline tests use Playwright's
`context.setOffline(true)` after the worker is confirmed ready.

## Consequences

**Positive**

- Offline tests exercise real caching and real precache manifests.
- The suite catches build-only regressions (base paths, asset names, SW
  registration).
- Closer to what users download.

**Negative**

- Every run pays for a production build; local feedback is slower than a dev
  server.
- Stale `dist/` output can mask a broken build if the app's build is skipped —
  CI always builds from a clean checkout.

## Alternatives considered

- **Dev server:** fast, but no service worker and different module loading.
- **Mocked service worker:** meaningless for this product's core risk.
- **Deployed URL:** introduces network and deployment coupling; preview keeps the
  suite hermetic.
