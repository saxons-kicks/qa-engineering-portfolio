# Case 01 — Kerygma offline-first PWA

## System under test

[Kerygma](https://github.com/saxons-kicks/kerygma) is a React + TypeScript +
Vite + IndexedDB PWA for sermon preparation. It is used in churches and
low-connectivity settings, which makes offline behavior and data durability
first-class requirements rather than nice-to-haves.

Key flows:

- sermon library, search, series and churches;
- block-based editor with offline Bible lookup (BLIVRE, CC BY 3.0);
- slide studio with automatic and freeform layouts;
- exports: locked PPTX, editable PPTX, PDF, standalone offline HTML;
- portable bundle and full backup/restore ZIPs;
- import of `.pptx` decks, including large embedded images.

## Approach

The suite runs against the **production build with the service worker
enabled** (see [ADR 0002](adr/0002-playwright-production-build.md)). A custom
fixture seeds IndexedDB deterministically before the app boots, so no test
depends on another test's leftovers or on a prior import.

```bash
npm run test:e2e
# 3 projects: desktop-chromium, mobile-pixel-7, mobile-iphone-14
```

### Spec map

| Spec                           | Risk covered                                                                                    | Desktop | Mobile |
| ------------------------------ | ----------------------------------------------------------------------------------------------- | ------- | ------ |
| `01-accessibility.spec.ts`     | WCAG 2.1 A/AA regressions on core surfaces                                                      | 3       | —      |
| `02-offline.spec.ts`           | Service worker reload + Bible search with zero network; IndexedDB durability                    | 2       | —      |
| `03-artifacts.spec.ts`         | PPTX/PDF/offline HTML/bundle/backup integrity; 8–10 MB image import                             | 5       | —      |
| `04-canvas.spec.ts`            | 16:9 canvas paint, freeform add/drag/persist                                                    | 2       | 2      |
| `05-business-rules.spec.ts`    | Repetition alerts, inéditos filter, version grouping on import                                  | 2       | 2      |
| `06-editor-and-pulpit.spec.ts` | Verse lookup, resource insertion, slide sync, versions, pulpit timer/theme, presenter shortcuts | 4       | 4      |

Totals: **18 desktop + 8 per mobile profile = 34 test executions**.

### Design decisions worth reading

- **Page objects with intent-level methods** (`lookupVerse`, `assertPptx`,
  `dragElement`) instead of raw selectors in specs. Selectors use roles, labels
  and visible text; structural CSS is a last resort.
- **Server-side binary inspection.** Exports are parsed as ZIP/PDF in Node, not
  just asserted by file size. A zero-byte PNG inside a valid PPTX is caught.
- **Seeded IndexedDB via `page.addInitScript`.** The seed is versioned and
  idempotent; `wipeIndexedDb()` exists for backup round-trip tests.
- **No sleeps.** `expect.poll` is used only for non-event values: canvas
  `toDataURL` payload length and IndexedDB reads after a write.
- **Mobile reality check.** WebKit runs the same core specs, which caught
  assumptions that only held in Chromium.

## Results

Final local run (2026-12-19, Windows 11, Node 22, Playwright 1.66):

```
34 passed (desktop-chromium 18, mobile-pixel-7 8, mobile-iphone-14 8)
```

The HTML report is published on every `main` build:
<https://saxons-kicks.github.io/qa-engineering-portfolio/reports/case-01/>

## What the suite found

Detailed evidence in [BUG_HUNTING_LOG.md](BUG_HUNTING_LOG.md). Highlights:

1. **Import freeze with large images** — synchronous base64 string building
   blocked the main thread; an 8–10 MB slide image never completed within the
   test budget. Replaced with asynchronous `Blob`/`FileReader` conversion. The
   same import now finishes in ~2.4 s.
2. **Seven accessibility defects** — unlabeled `<select>` elements, low-contrast
   sidebar text, and icon-only delete buttons without accessible names. Fixed in
   the app; axe is now a CI gate.
3. **Verse lookup during dataset warm-up** — clicking "Buscar Bíblia" before the
   4 MB BLIVRE file finishes loading silently does nothing. The suite retries
   deterministically; a product-side "disabled until ready" state is proposed.
4. **Test-intent corrections** — single-sermon import opens the editor, and
   cover slides store imported pictures in `backgroundImage`. Both were
   mistaken expectations in the first version of the tests, corrected after
   inspecting the real DOM and persisted data.

## Limitations

- Mobile profiles are emulation, not physical devices. Touch, CPU throttling and
  real network transitions are covered in Case 03.
- Firefox is not in the matrix yet.
- Bible text is validated against a known verse, not against a full dataset
  checksum.
- Visual appearance is asserted through canvas pixel payloads and DOM structure,
  not image diffing.

## Reproduce a finding

```bash
# large-image import (now green; revert importer to synchronous base64 to see the failure)
npx playwright test tests/03-artifacts.spec.ts:97 --project=desktop-chromium

# offline reload and search
npx playwright test tests/02-offline.spec.ts --project=desktop-chromium

# accessibility gate
npx playwright test tests/01-accessibility.spec.ts --project=desktop-chromium
```
