# Setup plan (2026-11-30)

These are plans only; none of this has been carried out yet. Each plan says what it costs, what it buys, and what could break. Pick one to start with.

## 1. Testing plan

**Done 2026-11-30:** `@playwright/test` with 50 specs in `tests/e2e/` (all five flows below), run in CI on every PR. Each was shown to fail by deliberately breaking the layout fix, the 7→1 rule and the photo share path. WebKit (Safari's engine) added the same day; all 50 pass in both.

**Today:**
- 27 Vitest files (about 195 tests) cover data, copy (spelling, simplified characters, punctuation), routes, font coverage, doc links and the admin editor's file I/O.
- CI runs them on every PR.
- Browser behavior is checked only by three gitignored scripts in `.playwright-mcp/`, run by hand through the Playwright MCP. That means CI never sees a browser regression.

**Tools to install:**
- `@playwright/test` as a dev dependency, with Chromium only to keep CI fast. Add WebKit later if iPhone-specific bugs appear, since many of her readers use iPhones.
- A `playwright.config.ts` that runs against `npm run build && npm run preview` on port 3170.
- A `test:e2e` script, plus a step in `ci.yml` after the build.

**The first five flows, in order:**
1. **Reading at large text on a small phone.** Every page × widths 320/360/390/430 × text sizes 1, 1.3 and 1.6, with no sideways scroll. This promotes `page-overflow-check.js`, the check that has caught the most real bugs (#59, #72).
2. **Moving around in both languages.** Open any page, use the menu, the previous/next buttons and the language switch, and land on the same page in the other language. Covers `routes.ts` and the top bar (`toprow-check.js`).
3. **Sharing.** The top share button sends the page URL. A photo's share button sends `/photo/<id>/`, and that page forwards to the photo. The clipboard fallback works. Promotes `share-check.js`.
4. **Archive photos and old links.** Open a photo in the viewer, go to next/previous, close. An old `/archive#<id>` link for a moved photo lands on its new page with the photo in view.
5. **Numerology reader.** Type `33700` and `1405` and check that the result matches the worked examples. Type text with no digits and see the empty message. In both languages.

**What could break:** CI gets slower, by roughly 1–2 minutes for Chromium. Flaky tests may appear if they wait for fixed times. The existing scripts already wait for scrolling to settle; keep that pattern.

## 2. Module isolation plan

**Pilot done 2026-11-30:** Numerology now lives in `src/features/numerology` (index-only imports, enforced by a test; the font scan list is shared and includes `src/features`). The rest of the table below stays as it is until a page is reworked.

**Recommendation first [Likely]:** this is a 10-page static site with one maintainer. A full move to `src/features/<name>` costs more than it returns. Migrate **Numerology only**, as a pilot. Use the feature-folder layout for new features from now on, and leave the rest unless a page is being reworked anyway.

**How the current code maps to features:**

| Feature | Current files | Notes |
|---|---|---|
| numerology | `src/data/numerology.ts`, `src/components/Numerology.astro`, `tests/data/numerology.test.ts`, its strings in `ui.ts` | Already self-contained; the lowest risk |
| talks | `Videos.astro`, `Press.astro`, `data/videos.ts`, `data/press.ts`, `data/media.ts` | Press data is also used as sources for facts |
| timeline | `Timeline.astro`, `data/timeline.ts` | Linked to facts |
| service | `FactList.astro`, `Affiliations.astro`, `data/affiliations.ts` | Reads `facts.ts` |
| archive (+ school, hsi-lai, calligraphy) | `Archive.astro`, `ArchivePage.astro`, `data/archive.ts`, `data/photo-links.ts`, `PhotoForward.astro` | The admin editor hard-codes `src/data/archive.ts` |
| home / story | `Home.astro`, `Story.astro`, `Figures.astro`, `content/story/*.md` | Content collection |
| **shared** | `layouts/`, `TopBar.astro`, `PageNav.astro`, `StructuredData.astro`, `NameSeal.astro`, `i18n/`, `styles/global.css`, `data/facts.ts`, `data/family.ts` | Facts are used by nearly every page, so they are shared, not a feature |

**Order, lowest risk first:** numerology → talks → timeline → service → home/story → archive (last, because of the admin editor and the redirects).

**What could break, and the guard for each:**
- **Chinese characters render as empty boxes while every test passes.** `scripts/build-font.mjs` and `tests/fonts/coverage.test.ts` scan a fixed folder list (`src/content`, `src/i18n`, `src/data`, `src/pages`, `src/components`). Add `src/features` (and `src/shared`) to BOTH lists in the same commit as the first move.
- **The admin editor stops working.** `scripts/admin/archive-io.mjs` has `ARCHIVE_PATH = 'src/data/archive.ts'`. Move archive last and update that constant and its test.
- **Notes leak onto the page.** `scripts/verify-no-notes.mjs` lists `src/data/facts.ts`, `media.ts` and `videos.ts` by path. Update the list when moving them. The guard has a positive control, so a wrong path fails loudly. Confirm that it does.
- **Copy tests read stale paths.** `tests/data/*-copy.test.ts` import every data module. Imports from moved files fail at import time, which shows only in the `Test Files` line (see CLAUDE.md).
- **Routes.** Astro pages must stay in `src/pages/`. Only their imports change.

## 3. Logging plan

**Constraint:** there is no server, and GitHub Pages gives no access logs. The page's audience is elderly family and community members. The site had no tracking until 2026-12-23, when James chose Google Analytics 4 (see `docs/decisions.md`).

**What to log, and where:**
- **Build time (already partly done):** every script in `scripts/` prints one clear line of what it did, with counts. `build-font` already prints `1226 glyphs → 388 KB`, and the guards print `OK — …`. Standard: each line names the script and a count, and fails with a non-zero exit code on any problem. The CI log on GitHub Actions is the record.
- **CI:** keep the run summaries. Optionally add a step summary (`$GITHUB_STEP_SUMMARY`) listing test counts and the font glyph count, so a drop is visible without reading logs.
- **In the browser:** nothing is sent anywhere. New interactive features (like the Numerology reader) may use `console.warn` for unexpected states only, never for what a visitor typed.
- **Page views (2026-12-23):** Google Analytics 4, switched on by the Measurement ID in `src/data/analytics.ts`, with a footer notice while it is on. Nothing a visitor types is sent (`tests/e2e/analytics.spec.ts`).
