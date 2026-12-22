# Bug Hunting Log — Case 01 (Kerygma)

Running record of defects and false assumptions found while automating Kerygma.
Each entry states symptom, evidence, root cause, fix and how the fix is now
guarded. Dates refer to the working session on 2026-12-19.

---

## KER-001 — Large PPTX image import blocked the UI path

**Severity:** High (import appears frozen; user may give up)
**Status:** Fixed in the app

**Symptom**
Importing a `.pptx` whose slide contains an 8–10 MB PNG could remain at
"Lendo 1/1" past the assertion budget, with no progress and no error.

**Root cause**
The importer converted image bytes to base64 synchronously:

```ts
// before
let binary = '';
for (let i = 0; i < bytes.length; i += 0x8000) {
  binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
}
primaryImageDataUrl = `data:${mime};base64,${btoa(binary)}`;
```

This builds an intermediate string of roughly 11 MB on the main thread during
parsing. The format itself is fine; the conversion strategy is not.

**Fix**
`src/services/importers.ts` now uses an asynchronous, browser-native path:

```ts
const blob = new Blob([arrayBuffer], { type: mime });
const reader = new FileReader();
reader.readAsDataURL(blob);
```

The import stays responsive and the data URL is produced off the synchronous
parse loop.

**Verification**
`tests/03-artifacts.spec.ts:97` uploads a generated 1920×1080 PNG larger than
8 MB, imports it, waits for the editor, navigates back to the library, and
asserts the persisted data URL length is greater than 1 MB. The test completes
in ~2.4 s locally. A follow-up run asserts the picture is stored in the cover
slide's `backgroundImage`.

---

## KER-002 — Seven serious accessibility violations

**Severity:** High (screen-reader and keyboard users blocked from core tasks)
**Status:** Fixed in the app; axe is now a CI gate

Found by `@axe-core/playwright` (WCAG 2.1 A/AA, serious/critical):

| Rule             | Where                                                       | Fix                                              |
| ---------------- | ----------------------------------------------------------- | ------------------------------------------------ |
| `select-name`    | Settings and `LogPreachingModal`                            | Associated visible labels with each `<select>`   |
| `color-contrast` | Sidebar Bible version label, active theme label, intro text | Raised foreground/background contrast to AA      |
| `button-name`    | Icon-only delete actions in series/churches views           | Added `aria-label` with the affected entity name |

**Verification**
`tests/01-accessibility.spec.ts` scans library, Bible, settings and import
surfaces and fails the build on any new serious/critical violation. Hidden
modals are opened before scanning so the gate cannot pass vacuously.

---

## KER-003 — Verse lookup silently ignores clicks while the Bible loads

**Severity:** Medium (confusing dead click; no error feedback)
**Status:** Reproduced deterministically; product fix proposed

**Symptom**
On a fresh load, filling "Ml 3:10" and clicking **Buscar Bíblia** sometimes
leaves the block content empty. Retrying a moment later works.

**Evidence**
Failure trace showed the reference filled and the content textarea empty; the
only feedback was a transient toast. The app fetches the ~4 MB BLIVRE dataset
asynchronously on mount (`loadDefaultBible`), and `handleLookupVerse` returns
early while the engine is still `null`.

**Workaround in the suite**
`SermonEditorPage.lookupVerse` retries the click until the success or
not-found toast appears (20 s budget), instead of assuming readiness.

**Proposed product fix**
Disable the lookup button and show an inline "Bible loading…" state until the
engine is ready. That removes the race for real users rather than only in tests.

---

## KER-004 — Two false positives caught before they became bad tests

**Status:** Test intent corrected

### a) Single-sermon import opens the editor

The suite expected a library card immediately after import. The product
navigates to the imported sermon's editor. Nothing is broken; the assertion was
projecting the wrong user journey.

**Correction:** assert the editor title first, then navigate to **Sermões** and
assert the library card.

### b) Cover slides store imported pictures as `backgroundImage`

The large-image test only searched `imageDataUrl` and `elements[]`. Imported
slide 1 is a cover, so the parser correctly persists the picture as
`backgroundImage`. The data was there all along.

**Correction:** assert against `backgroundImage`, `imageDataUrl` and element
images in that order, and keep the size assertion on the resolved data URL.

Both cases are documented because a false positive handled badly is how trust
in a suite erodes.

---

## Observations not promoted to defects

- **PPTX import grouping copy** differs for one file ("1 sermão detectado") and
  multiple files ("N versões unificadas"). The page object now has separate
  assertions for each state.
- **Freeform drag** works in Chromium and WebKit; the first failure was caused
  by targeting the first overlay instead of the newly appended one. Tests now
  target the last overlay and assert movement via bounding-box polling.
- **WebKit on Windows** required `npx playwright install webkit`; CI installs
  Chromium and WebKit explicitly.

## Reproduction commands

```bash
# full matrix (34 tests)
npm run test:e2e

# single findings
npx playwright test tests/03-artifacts.spec.ts --project=desktop-chromium
npx playwright test tests/01-accessibility.spec.ts --project=desktop-chromium
npx playwright test tests/06-editor-and-pulpit.spec.ts --project=desktop-chromium
```
