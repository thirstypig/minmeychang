# Architecture decisions

One line per decision: date, the decision, and why. Read this before changing the architecture, and add a line for each new decision (see CLAUDE.md, "Workflow rules"). Dates before 2026-11-30 come from the git history and STATUS.md.

- **2026-08-05 — Static Astro site on GitHub Pages, no server.** A family memorial site has no logins or user data. Static pages are cheap, fast and have almost nothing to attack.
- **2026-08-05 — Two full locales, English and Traditional Chinese (Taiwan usage), at parity.** Most of her community reads Chinese. Tests fail a missing or untranslated string.
- **2026-08-05 — Several short, flat pages instead of one long scroll (#5).** Her readers are mostly in their seventies and eighties. `src/i18n/routes.ts` is the single page list and drives the menu, previous/next links and the route test.
- **2026-08-05 — Content lives in typed data modules (`src/data/*.ts`), not in page markup.** Facts carry a source and a tier (`confirmed` must lead with a document; `family` for her own account). Notes never reach the page (`verify-no-notes.mjs`).
- **2026-08-05 — The repo is public, so originals and unreviewed claims stay out of git.** `src-photos/`, `src-documents/`, `facts.pending.ts` and `docs/interview/` are gitignored. Only reviewed, web-sized assets are committed.
- **2026-08 — A subset of Noto Serif TC is generated and committed (`npm run fonts`).** The site gets a real Chinese webfont (~390 KB instead of 7.9 MB). The coverage test fails if a new character is missing.
- **2026-09 — The archive editor is local only (`npm run admin`, #32).** Hosting it would need a GitHub token on a server. It writes `src/data/archive.ts` and keeps only `EDITABLE_KEYS`.
- **2026-11-08 — CI runs typecheck, tests and build on every PR (#46).** It is not a required check; merges use `--admin`.
- **2026-11-22/23 — An archive category becomes its own page through one line in `categoryPages` (#57–#61).** Old `/archive#…` links redirect. `alsoShownOn` shows one photo on two pages without duplicating the entry.
- **2026-11-23 — `src/styles/global.css` stays unlayered.** It overrides Tailwind v4 utilities whatever their specificity, so styling that conflicts goes in `global.css`.
- **2026-11-23 — Photo share links go to `/photo/<id>/` pages (#68).** Messaging apps drop `#…`, so each photo gets its own preview page that forwards to it.
- **2026-11-30 — The Numerology reader runs entirely in the browser (#72).** The number a visitor types is never sent or stored. Her rules live in one pure function (`readNumber` in `src/features/numerology/numerology.ts`), shared by the reader, the worked examples and the tests.
- **2026-11-30 — The Vibe Coding Playbook rules were added to CLAUDE.md, adapted to this repo.** Moving to feature folders is planned, not done (`docs/setup-plan.md`).
- **2026-11-30 — Browser behavior is tested with Playwright in CI, in Chromium and WebKit (WebKit added the same day for her iPhone and iPad readers).** It replaced three hand-run scripts that CI never saw. Specs run against the built site (`astro preview`), the same files GitHub Pages serves.
- **2026-11-30 — Feature folders, piloted on Numerology (`src/features/numerology`).** A feature keeps its logic, component and tests together, and others import it only through `index.ts` (enforced by `tests/architecture/feature-boundaries.test.ts`). UI strings stay in the shared `src/i18n/ui.ts`, because its coverage and copy tests read one file. Other pages move only when they're reworked anyway. Font scanning comes from one shared list (`scripts/font-scan.mjs`) that includes `src/features`.
