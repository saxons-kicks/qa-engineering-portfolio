# Bug Hunting Log

Running record of defects and false assumptions found while automating the
portfolio cases. Each entry states symptom, evidence, root cause, fix and how
the fix is now guarded.

- Case 01 (Kerygma) — 2026-12-19
- Case 03 (Hortifruti Mobile) — 2026-12-25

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

## Reproduction commands — Case 01

```bash
# full matrix (34 tests)
npm run test:e2e

# single findings
npx playwright test tests/03-artifacts.spec.ts --project=desktop-chromium
npx playwright test tests/01-accessibility.spec.ts --project=desktop-chromium
npx playwright test tests/06-editor-and-pulpit.spec.ts --project=desktop-chromium
```

---

# Bug Hunting Log — Case 03 (Hortifruti Mobile)

Session on 2026-12-25 against the Capacitor build at 360×800. Findings were
reproduced with axe-core (WCAG 2.1 A/AA, serious/critical) and with the
Playwright suite in `cases/03-hortifruti-mobile`.

## HOR-001 — Primary cart CTA failed AA contrast

**Severity:** High (the main "Cobrar" action is hard to read outdoors, the
primary usage context)
**Status:** Fixed in the app; guarded by the a11y gate

**Symptom**
On the Caixa tab with items in the cart, axe reported `color-contrast` on the
orange charge bar: white 14 px text on `#D95D24` measured **3.79:1**, the
`text-orange-100` "Total até agora" label **4.14:1**, and the `bg-white/15`
"Cobrar" chip roughly **4.0:1**. All are below the 4.5:1 AA threshold for
small text.

**Root cause**
The action color and its foreground variants were chosen by eye. A translucent
white chip lightened the background instead of darkening it, which made the
overlay worse than the plain bar.

**Fix**
- Action background `#D95D24` → `#C24F17` (white = **4.75:1**).
- Secondary label `text-orange-100` → `text-amber-50` (**4.58:1**).
- Chip `bg-white/15` → `bg-black/20` (**6.74:1**).

**Verification**
`tests/05-accessibility.spec.ts` now scans the cart **with two items**, so the
count badge and the charge bar are rendered during the scan. Any regression
fails the suite.

## HOR-002 — `opacity-75` on a disabled catalog row erased text contrast

**Severity:** Medium (the hidden product and its controls become unreadable)
**Status:** Fixed in the app

**Symptom**
The Preços tab flagged five nodes inside the inactive "Cebola" row: the
"Oculto da tela de vendas" subtitle, the "No caixa/Oculto" toggle, the unit
`select`, the "Compra:" cost label and the dashed cost hint.

**Root cause**
The inactive row used `opacity-75` on the whole container. Opacity blends both
the text **and** the background toward the page, so every child loses contrast
at once — including controls that were already at the AA limit. The text
tokens alone (`text-stone-500` on white = 4.80:1) were fine; the compositing
was not.

**Fix**
Removed the container opacity and kept a solid `bg-stone-50` for the inactive
state. The disabled affordance still reads through background and border.

**Verification**
The Preços scan in `tests/05-accessibility.spec.ts` renders the seeded hidden
product, so the row is always part of the axe run.

## HOR-003 — Icon button label did not contain its accessible name

**Severity:** Medium (voice-control users cannot target the calculator)
**Status:** Fixed in the app

**Symptom**
axe `label-content-name-mismatch` on the header calculator button: the visible
text was "Calc" but the accessible name was "Abrir calculadora".

**Root cause**
The `aria-label` described the action but dropped the visible string, which
breaks WCAG 2.5.3 (Label in Name).

**Fix**
`aria-label="Calc, abrir calculadora"` — the visible label is a prefix of the
accessible name.

**Verification**
The Caixa tab scan fails on `label-content-name-mismatch`.

## HOR-004 — Day summary used 2.52:1 grey and 1.98:1 WhatsApp button

**Severity:** Medium (the daily close is read in daylight; the share action is
the last step of the day)
**Status:** Fixed in the app

**Symptom**
The Dia tab flagged the "0 venda(s)" counters (`text-stone-400`, **2.52:1**)
and the WhatsApp share anchor (white on `#25D366`, **1.98:1**).

**Root cause**
`stone-400` is a decorative token, not a text token, and WhatsApp's brand green
assumes dark text that the component did not use.

**Fix**
- Counters and ranking suffixes → `text-stone-600` (**7.63:1** on white).
- WhatsApp label/icon → `text-[#0B3D2E]` on the unchanged brand green
  (**6.15:1**).

**Verification**
The Dia tab scan plus the daily-summary interactions in the suite.

## HOR-005 — New-product form had no programmatic field names

**Severity:** Medium (a screen-reader user hears "edit box" five times and
cannot tell name from cost from price)
**Status:** Fixed in the app; guarded by the a11y gate and the page object

**Symptom**
Opening Preços → Novo gives five form controls whose only visible hint is a
placeholder ("Ex.: 6,50"). A placeholder is not a label: axe's `label` rule
flags the inputs and `select-name` flags the category/unit selects, and the
device flows could not address the fields by name at all — UiAutomator reports
the WebView inputs as text-less `android.widget.EditText` nodes.

**Root cause**
The form was built as a quick keypad-first surface: fields carried
`placeholder` text and the category/unit selects had no label element. No
`id`/`htmlFor` pairing existed anywhere in the form, so neither assistive tech
nor external automation had a stable name to target. (The register search had
the same shape: a placeholder with no `aria-label`.)

**Fix**
- Visible `<label htmlFor>` added for name, category, unit, cost and price;
  each control received the matching `id`.
- Register search got `aria-label="Buscar produto"` alongside its placeholder.

**Verification**
- `tests/05-accessibility.spec.ts` opens the form and scans it with the same
  serious/critical gate.
- The page object now locates the fields with `getByLabel(...)`, so every test
  that creates a product fails if a label association disappears.
- The Maestro flows type into the same real controls (TAB order or label tap);
  the documented focus order is the contract in
  `maestro/subflows/prepare-demo-product.yaml`.

## HOR-006 — Shell is not edge-to-edge on API 37 while the app assumes insets

**Severity:** Low on this target, latent on others (safe-area padding silently
collapses to 0; on a true edge-to-edge target the header would sit under the
status bar)
**Status:** Documented with measured evidence; app behaviour left as designed

**Symptom**
The app styles its shell with `env(safe-area-inset-*)` and an
`edge-to-edge`-style status bar configuration, which suggests a full-bleed
WebView. On the test device (emulator, Android API 37, 1080×2400, 420 dpi) the
measured native layout disagrees: the WebView rect is `x=0, y=63, w=1080,
h=2274`, leaving a 63 px band at the top and 63 px at the bottom (the 24 dp
status and navigation bars), and `env(safe-area-inset-top/bottom)` evaluates
to `0px` inside the page.

**Root cause**
The Activity does **not** opt into edge-to-edge drawing (no inset-consuming
layout, and the WebView is laid out between the system bars). Because the
viewport never overlaps a system bar, the inset environment variables are 0 —
correct CSS behaviour, misleading naming. The page therefore relies on
`padding-top` (12 px) and its own nav spacing for optical alignment, not on
`env()`.

**Handling**
No app rewrite: current layouts are correct on this target. The Appium proof
now asserts the *measured* invariants instead of a full-bleed claim — WebView
width equals the display width (±2 px), `0 ≤ y`, bottom band within 0–160 px,
`env()` insets reported as evidence — so a real edge-to-edge switch or a
regression in the Activity layout fails the run and reopens the question.
Written up in `docs/adr/0003-*`.

## False assumption — a malformed license key is not a tampered key

**Status:** Test intent corrected

The first version of the tampered-license test filled
`WO1.this-is-not-a-real-key`. That token has two segments, so the parser
rejected it with "Código inválido" before signature verification ran; the test
would have passed without exercising the "chave alterada" branch.

**Correction:** the test now uses a well-formed three-part token with a valid
payload and a corrupted signature, and asserts the signature-rejection
message. The same distinction is documented in `docs/adr/0003-*` so the
device flows do not regress to the shallow case.

## Reproduction commands — Case 03

```bash
# from the repository root (web layer; builds the app first)
npm run test:web:case03

# only the accessibility gate
cd cases/03-hortifruti-mobile
npx playwright test tests/05-accessibility.spec.ts --project=mobile-web-360

# device layer (emulator + debug APK)
cd cases/03-hortifruti-mobile
CAIXA_APK=<path>/app-debug.apk npm run test:appium
npm run test:device
```
