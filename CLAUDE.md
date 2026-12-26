# CLAUDE.md

## Status file

STATUS.md is read by Jimmy's claude.ai assistant as the source of truth. Whenever a change affects scope, stack, hosting, URLs, shipped features, open bugs, or next phases, update STATUS.md and its Last updated date in the SAME commit.

## Status handoff

At the end of every session where anything changed (code, decisions, or plans), update STATUS.md: bump Last updated, rewrite the TL;DR, move finished items to Shipped recently, and refresh In progress / Next up / Needs Jimmy. Commit it with the session's other changes, on the session's branch, and ship it through the normal pull request (see "Merging" below). Never push to `main` directly: a push to `main` deploys. Never put secrets, API keys, env values, passwords, or client/patient personal details in STATUS.md. Assume this file is public.

## Conventions and traps

- **Archive categories with their own page:** add one line to `categoryPages` in `src/data/archive.ts`. That removes the section from the archive, filters it out of "Recently added", and redirects old `/archive#…` links (items, the category id and `<category>-<decade>s` anchors). Pages render with `src/components/ArchivePage.astro` and `itemsForPage()`. Keep the category in `archiveCategoryOrder`, or the admin editor stops listing it.
- **One photo on two pages:** list the id in `alsoShownOn`. Never add a per-entry field for this, because the admin editor writes back only `EDITABLE_KEYS` (`scripts/admin/archive-io.mjs`), so the field would vanish on the next save.
- **Large text:** readers use enlarged text on 320–360px phones. After any layout change, run `npm run build && npm run test:e2e`: `tests/e2e/large-text.spec.ts` covers every page × 4 widths × 3 text sizes, and the navigation, share and top-nav specs cover the top row and sharing (these replaced the gitignored `.playwright-mcp/*-check.js` scripts on 2026-11-30). The phone menu (`.nav-grid`) and header controls (`.control-button`) are capped at 16px text on purpose, and so are the top bar's padding, gaps and the menu buttons' side padding (`.top-bar`, `.top-bar-row`, in px), so the controls stay one row and the menu stays short at 1.6× (`tests/e2e/top-nav.spec.ts` pins both). Anything in rem there grows with `--type-scale`: the bar's rem padding alone once wrapped the controls at 320px. The phone menu's rows are balanced by `text-wrap: balance` (needs inline-block `li`s in a block `ul`; flex cannot balance), then stretched edge to edge by `stretchMenu()` in `TopBar.astro`, which re-runs on resize, text-size change and font load. Changing the menu's gaps or display means checking both.
- **Contrast:** `tests/e2e/contrast.spec.ts` measures the rendered WCAG contrast of every visible piece of text against what is actually painted behind it, on every page in both languages and the unlocked Numerology page with a reading open, in both themes, at rest and with each link and button hovered (AA: 4.5:1, or 3:1 for large text). The shared helper is `lowContrast()` in `tests/e2e/helpers.ts`. A token-level contrast test (this repo has none; the life site and shengchangmd do) checks token pairs and cannot see which token a component paints on which surface: that is how shengchangmd's sticky call bar shipped `--brand` text on a `--brand-fill` bar at 3.06:1 in dark mode with every token test green (shengchangmd PR #104). Text over a photograph is skipped, since its background is not a CSS color. `aria-hidden` text is measured: it is hidden from screen readers, not from eyes. Button outlines use `--control-rule`, not the hairline `--rule`: in dark mode `--rule` is about 1.3:1 against the page, and `top-nav.spec.ts` requires 3:1 for every top-bar button border (WCAG's minimum for a control's boundary).
- **CSS cascade:** `src/styles/global.css` is unlayered, so it beats Tailwind v4's utilities (which live in a layer) whatever the specificity. A Tailwind class on an element `global.css` also styles, such as `justify-end` on a `.page-nav-button`, silently loses; put that rule in `global.css`. A modifier class such as `.share-button--quiet` has the same specificity as its base rule, so it must come after the base rule and after the base rule's `:hover`.
- **Her social accounts:** one list, `mediaAccounts` in `src/data/media.ts`; only `confirmed: true` entries render (footer on every page, and the Person's `sameAs`). `tests/e2e/socials.spec.ts` spells the URLs out on purpose, so a new account means editing both. The family channel was linked by James's consent on 2026-12-07, and `tests/data/media.test.ts` requires its note to keep saying so.
- **Sharing a photo:** share buttons send `/photo/<id>/`, built by `photoSharePath()` in `src/data/photo-links.ts`, never `/<page>#<id>`. Messaging apps drop the `#…` part, so every preview would fall back to the generic site card. Those pages forward to the photo and stay noindex and out of the sitemap.
- **Facts and sources:** a `confirmed` fact's `source` must lead with a document. The press test fails any confirmed source that attributes the claim to a family member ("confirmed by … (son)"); that is the `family` tier. Facts may differ from the family's first account when the family adopts a document instead (as in #70): record the old wording and why in `note`.
- **Numerology (`src/features/numerology`):** her method has no published source anywhere (searched twice, 2026-11-30), so never fill gaps from other numerology systems. The four rules for combining digits were set by James, not by her slides, plus his 2026-11-30 amendment: a leading 0 is dropped, and first place still means the number's own first digit. Changing a rule means changing its test case and the two worked-example summaries in `numerology.ts`, which tests pin to the reading.
- **Lining digits:** Georgia's figures are old-style (its 0 looks like the letter o). Big digits on the numerology pages switch to Times; digits in running text come from a `unicode-range` "Numerology Digits" face in `global.css`, English pages only. A test measures the rendered 0 against the 8.
- **New Chinese characters** need `npm run fonts`, or they render as empty boxes. The font coverage test catches this.
- **Notes page (`src/features/notes`) and its comment server (`worker/notes`):** the Worker at notes-api.alephco.io is deployed on its own with `npx wrangler deploy` from `worker/notes` (merging a PR does not deploy it; ask James first). Deploy the Worker before any site change that depends on a new field in `GET /posts`. Set secrets by piping the value in (`... | npx wrangler secret put NAME`): the interactive prompt silently stores an empty string from a non-interactive shell. The spam check (Turnstile) only works on minmeychang.com, so a real post can only be tested on the live site; check the result in D1 (`wrangler d1 execute minmeychang-notes --remote`), not just by asking. Browser tests block every outside host (dead proxy in `playwright.config.ts`); mock the API with `page.route()`. Setup details: `worker/notes/README.md`.
- Run `npx vitest run` from the repo root, never with `--root /`. When reading results, grep `Test Files` as well as `Tests`, because an import-time failure only shows up in the first line.
- **Merging:** a bare `gh pr merge N --squash --delete-branch`. Wait for CI on the PR's head SHA before you merge. `--admin` no longer skips anything: the `main` ruleset has no bypass (see Branch protection), so a red `check` blocks the merge either way.

## Project

- **Stack:** Astro 7 static site, Tailwind v4, TypeScript, Vitest. Bilingual (English and Traditional Chinese, `/zh-hant/…`). Hosted on GitHub Pages at https://minmeychang.com; `deploy.yml` deploys on push to `main` after typecheck, tests, build and the Playwright browser tests pass, and `ci.yml` runs the same checks on every PR.
- **Branch protection:** `main` is protected (2026-12-01). A GitHub ruleset ("Protect main", repo Settings → Rules) requires a pull request and a green `check` job from `ci.yml` before anything lands on `main`, and blocks force-pushes and deleting the branch. No one can bypass it, admins included: agents act through the owner's own GitHub account, so an admin bypass would be theirs too. In a real emergency, switch the ruleset off in Settings → Rules and back on afterward.
- **Run the app:** `npm run dev` (port 3170). Built preview: `npm run build && npm run preview`.
- **Run the tests:** `npx vitest run` (see the trap above about `--root`). Typecheck: `npm run typecheck`. The build runs the postbuild guards (`verify-css`, `verify-no-notes`).
- **Browser tests:** `npm run build && npm run test:e2e` (Playwright, Chromium and WebKit, `tests/e2e/*.spec.ts` plus `src/features/**/*.spec.ts`, config in `playwright.config.ts`). It starts the preview server itself. CI runs it on every PR, and `deploy.yml` runs it before every deploy, so a red browser test stops the site from shipping. Vitest picks up only `*.test.ts`, so the two runners stay separate. Known traps (preview port, hash-only navigation, scroll-landing checks, WebKit clipboard): `docs/solutions/test-failures/playwright-e2e-traps.md`.
- **Where things live:** pages in `src/pages` (and `src/pages/zh-hant`), the page list in `src/i18n/routes.ts`, UI strings in `src/i18n/ui.ts`, content data in `src/data/*.ts`, components in `src/components`, tests in `tests/`. Feature folders (`src/features/<name>/`: `numerology`, `talk-summaries`, `notes`) hold their own logic, component, `*.test.ts` and `*.spec.ts`; import them only through their `index.ts`.

## Communication rules

- End every task with a summary of 5 lines or fewer: what changed, what was tested and how, what is NOT tested, risks, and decisions needed from me.
- Don't dump long logs or full files unless I ask.
- When you need my input, ALWAYS use the AskUserQuestion tool. Never ask open-ended questions in chat.
- Before any non-trivial change, state your assumptions in one line. Ask first if a wrong guess would waste real time.
- Start bigger tasks in plan mode.

## Testing rules

- Before building a feature, turn each acceptance criterion in the spec into a test, and show me the test list first.
- Tests must fail before the feature exists and pass after it's built.
- Never edit a test just to make it pass without telling me why.
- Every feature needs a Playwright end-to-end test for its main user flow. *Specs go in `tests/e2e/`. For anything that waits on scrolling, poll the condition (`expect.poll`); fixed waits and `toBeInViewport` were both flaky here.*
- Run the full test suite and show me the results before saying a task is done.

## Architecture rules

- Each feature lives in its own folder (e.g. /features/<name>) with its own UI, logic, data access, and tests.
- Never import from another feature's internals, only from its public index file.
- Shared code goes in /shared.
- Ask me before changing anything outside the current feature.
- New features get a new module, not more code added to an existing one.

*How these apply here (2026-11-30). The existing code is NOT organized this way yet, and the migration is only a plan (`docs/setup-plan.md`). Three things in this repo constrain it:*
- *Astro routes must stay in `src/pages/`. A feature's page files stay there as thin wrappers that import from the feature folder.*
- *The font build and its coverage test share one list of folders to scan for Chinese characters (`scripts/font-scan.mjs`, which already includes `src/features` and `src/shared`). Any other new source folder must be added there, or its Chinese text renders as empty boxes while every test still passes.*
- *Updating `STATUS.md`, `routes.ts` and `ui.ts` for a new page is expected, not "outside the feature". Say so in the summary rather than asking each time.*

## Workflow rules

- Commit after every working step with a clear message.
- Before finishing, list the files you touched and what else could be affected.
- Never put secrets in code. Use .env, and make sure it's in .gitignore.
- Add logging to new features. *This is a static site with no server: logging means clear messages from build scripts, plus the CI logs. No third-party tracking on the page without asking me (see `docs/setup-plan.md`).*
- Read /docs/decisions.md before changing architecture, and add a line for each new decision.

## Second-opinion review

- When I ask for a review, review as if you didn't write the code. Report only bugs, security holes, or data-loss risks, each tied to a spec requirement or a failing test. No style nitpicks.
- External reviewers (like Codex) are read-only. Only Claude Code edits code.

## Lessons learned

- (add one line each time you make a mistake I have to correct)
