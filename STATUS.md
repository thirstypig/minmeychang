# STATUS — minmeychang
Last updated: 2026-12-26
TL;DR: The family's bilingual site for Min Mey Chang is live with eleven pages, a one-row phone top bar, her socials in every footer, Google Analytics and Talks summaries. The new "Notes from friends" (親友的話) page is live (2026-12-25): friends and former students leave a line and an optional photo, nothing shows until James approves it, and the family can reply under a note. Nothing needs James right now.

## What it is
A static bilingual (English / Traditional Chinese) site honoring Min Mey Chang, an educator, community leader and cultural advocate in Arcadia, California, published by her family.
- Ten pages per locale: home, story, timeline, service, talks, numerology, school, Hsi Lai, calligraphy, archive, at full English/Chinese parity. Chinese held to Taiwan usage (正體字, formal written register).
- Every fact must come from a family-provided source, never from memory; unconfirmed facts stay in a gitignored pending file.
- Archive: 144 entries in `archive.ts`. The archive page shows 108 (95 photos, 13 documents) in three categories, by decade. The Arcadia Chinese School (23 items, plus the Lunar New Year 福 photo shown there too), Hsi Lai Temple & Buddha's Light (10 photos) and Calligraphy (3 photos) have their own pages.

## Stack & hosting
- Astro 7 + Tailwind v4, `@astrojs/sitemap` (en / zh-hant i18n), TypeScript, Vitest, Playwright (Chromium and WebKit).
- Postbuild guards: `verify-css.mjs`, `verify-no-notes.mjs`. Asset scripts for fonts, thumbnails, icons, scans. Local archive editor (`npm run admin`); dev port 3170.
- GitHub Pages via `deploy.yml` (typecheck, test, build, 183 Playwright end-to-end tests each run in Chromium and WebKit, then deploy, on push to `main`); `ci.yml` runs the same checks on pull requests (`npm run test:e2e` for the browser tests).
- DNS at Squarespace, apex A records. Search indexing ON (`ALLOW_INDEXING: 'true'`).

## URLs
- Live: https://minmeychang.com
- Repo: https://github.com/thirstypig/minmeychang

## Shipped recently
- 2026-12-26: Notes from friends has its own button in the top menu, labeled "Notes" / 留言 (ten buttons, still two rows on a 375px phone, balanced, within the height limits at large text).
- 2026-12-25: Notes from friends (親友的話) at /notes (#108), with its comment server deployed at notes-api.alephco.io (a Cloudflare Worker with its own database and photo storage). Visitors give a name only (no login, no email) and an optional photo, which is shrunk and stripped of location data; a spam check runs on every post. James gets an email for each note and approves, rejects, replies ("Reply from the family" / 家人的回覆) or removes it; each change rebuilds the site. Launch test on the live site passed: email arrives, an iPhone photo posts with no location data, and approving rebuilds the page. The test turned up two small fixes, both shipped in #109: the removal box now sits under "Need a note you wrote taken down?" so nobody ticks it by mistake, and a double-tapped Approve or Remove says "Already approved" instead of an error.
- 2026-12-24: Talk summaries on the Talks page (#106, approved in #107). Each of her seven talks has a gist and 3–5 points in both languages, each linking to the second she says it, under a "Key points / 重點" toggle. Drafted from local transcripts; James approved all seven.
- 2026-12-24: All eight 2026-12-07 design-review picks: "At a glance" tags a 7, 8 or 9 read as another digit ("7 (as 1)" / 7（同 1）); "first digit" everywhere (no more "first place"); Chinese pairing note 7 視同 1 … 所以每一組共用一張卡片, plate summary 也; footer heading "Her pages" / 她的社群網站 with more room above, and each account label kept on one line; the reader's plate has the example's inner frame; unlocking focuses the first heading instead of leaving "Read your own number" looking pressed; bigger (7) (8) (9) on the hand. Pinned by `tests/e2e/review-picks-1207.spec.ts` and `numerology.test.ts`.
- 2026-12-23: Google Analytics 4 on every page (#103), with a footer notice in both languages; it loads only on minmeychang.com, so CI and previews never report. The other family sites got the same on 2026-12-23/24 (shengchangmd, the life site, jameschang.co and the three grandsons' sites).
- 2026-12-07: Numerology reader, James's three picks from the 2026-11-30 review: a line above the digit cards explains why 7, 8 and 9 share cards with 1, 2 and 3 (linking to "As the first digit"); a reading opens with the typed number as a plate and ends with "Read another number", which clears it and puts the cursor back; each worked example ends with a "Read your own number" link (the reader is below them, so not "Back to the reader").
- 2026-12-07: Her social accounts in the footer of every page, both languages: Facebook (new), Instagram, YouTube (health talks) and YouTube (family videos), the last linked with James's consent. They used to sit only at the bottom of the Archive. Search-engine data (`sameAs`) names the same four. The family's answers closed every open pending-facts question, and the Numerology combining rules are confirmed as built.
- 2026-12-07: Design review fixes: 44px phone menu buttons; dark mode button outlines and a paper tile behind her seal; "Switch to dark mode" wording; 字小 / 字大 text-size labels on Chinese pages; desktop top bar lines up with the text; full-width Chinese colons in the footer; 家人製作 instead of 建置.
- 2026-12-07: Phone menu buttons stretch so each row runs edge to edge (rows still balanced).
- 2026-12-07: Phone menu rows are balanced, so no page button sits alone on a row (5/4 or 3/3/3 at every phone width and text size), and the buttons' inner padding is tighter.
- 2026-12-07: Her seal is now the only link home; the Home button left the page grid so the English menu fits two rows on phones 375px and wider (159px in both languages, down from 205px). Phone button padding and bar margins were tightened slightly; text size is unchanged. Phones narrower than 375px keep three rows.
- 2026-12-07: Browser-test headroom: the contrast tests (every link hovered) get 90s and the large-text tests 60s, after the Chinese archive contrast test timed out at the 30s default under load. Every deploy runs these, so a random timeout could have blocked one. Nothing they check changed. Both traps from this session are in `docs/solutions/test-failures/playwright-e2e-traps.md`.
- 2026-12-07: Her seal moved into the top row beside Share, text size and language, as a shortcut home; her written name came off that line, and the Home button is back in the page grid. 205px on a typical phone (Chinese 159px). On a 320px phone at the largest text the row wraps (306px).
- 2026-12-07: Her seal and name now head the top bar as the link home, in both scripts (her name in the page's language first). The Home button left the page grid, and a button alone on the last row (Archive) keeps its own size instead of stretching across the screen. A flaky navigation test (it didn't wait for each page to load) was fixed.
- 2026-12-07: Phone top bar tightened for her and her friends (James's pick of three layouts). Every page stays a visible button; nothing hides behind a menu. One row now holds Share (shortened from "Share this page"), A−, A+ and the language button; page buttons are sized to their words; dark mode moved to the footer with a visible label (Dark mode / 深色模式). The bar went from 295px to 205px on a 375px phone, and from 378px to 256px on a 320px phone at the largest text (Chinese: 247px to 159px). Browser tests pin the height, the one-row controls, all ten pages visible, and the footer switch.
- 2026-12-06: Two picks from the 2026-11-23 design review: the photo viewer's close button now says Close / 關閉 instead of a bare ✕, and "Share this page" is capped at 16px text like the other header controls. Both have browser tests (320px phone at 1.6× text, both languages).
- 2026-12-01: `main` is protected by a GitHub ruleset: a pull request with a green `check` is required, force-pushes and deletion are blocked, and no one can bypass it, admins included.
- 2026-12-01: The browser tests now gate every deploy, not only pull requests: `deploy.yml` runs them after the build and before the site is uploaded, as the practice site's has since its PR #104.
- 2026-11-30: Rendered-contrast browser tests: every page, both languages, both themes, at rest and on hover, plus the unlocked Numerology page with a reading open (44 tests, each in Chromium and WebKit; 120 Playwright tests in all). All pass on the current site. They were proven to fail by dimming a dark-mode token, by a hover-only rule, by putting the wrong token on the theme toggle's fill, and by fading only the Numerology result cards. Ported from the shengchangmd testing pilot (PR #104), whose version of this check found a real dark-mode contrast bug.
- 2026-11-30: Numerology design pass 2 (this PR): a full review of both numerology pages, with every item written down this time. Fixed: digits inside sentences now use lining figures, so a 0 no longer looks like the letter o; the "Every digit in full" fold has an arrow; "Side by side" sits with the summary; on the public page the source links are easier to tap and both lower sections have dividers; the private page's passphrase box gets the cursor and its error clears on retyping; the hand's markers are 44px. Rule change: a leading 0 is skipped (see Recent decisions). Left as is: a label marking the private page (item 8), and the phone menu's lone last row and the wrapping next-page button, which affect every page (item 10).
- 2026-11-30: Her Story now links Dr. Sheng Chang to his own family-published site, life.shengchangmd.com (`/zh-hant/` from the Chinese page), as his Story links hers. Story links are now styled. The `sheng-chang-mayor` citation no longer points at the practice site's About page, which is being slimmed; it names the two Arcadia Weekly permalinks directly.
- 2026-11-30: Numerology split (PR #80); James approved the wording of her view the same day. The public Numerology page now explains what her number reading is, her view that it has to be talked through in person (drafted from James's description, marked as the family's account), its background in Chinese culture and further reading, and shows none of the method. The full method, examples and reader moved to a private page: unlinked, noindex, out of the sitemap, behind a soft passphrase (the repo is public, so it is not secret). Three design fixes there: a jump to the reader, a summary at the top of each reading with the full cards folded away, and lining figures. A three-track research pass (English and Chinese) found no published source for her method and supplied the reading list.
- 2026-11-30: STATUS handoff (PR #77): this file's layout, a CLAUDE.md rule to update it every session through a PR, and a `/status` command. Playwright traps written up in `docs/solutions/test-failures/playwright-e2e-traps.md`.
- 2026-11-30: Browser tests in Safari's engine too (PR #78): the 50 browser tests also run in WebKit, the engine behind Safari on iPhones and iPads, on every PR. All pass.
- 2026-11-30: Numerology as the first feature folder (PR #76): its rules, page component, unit tests and browser tests now live together in `src/features/numerology`, used only through its `index.ts`, with a test enforcing that boundary. The Chinese font's scan list is now one shared file that covers feature folders. Nothing visible changed.
- 2026-11-30: Browser tests in CI (PR #75): 50 Playwright tests on every PR covering no sideways scroll at large text on phones, the menu, previous/next and language switch, sharing and photo preview links, the photo viewer and old archive links, and the Numerology reader. They replace three hand-run scripts; each was proven to fail by breaking the site on purpose.
- 2026-11-30: Project playbook (PR #74): CLAUDE.md gained communication, testing, architecture and workflow rules; `docs/decisions.md`, `docs/specs/_template.md` and `docs/setup-plan.md` added.
- 2026-11-30: Numerology worked examples (PR #73): a license plate (33700) and a house number (1405), each read digit by digit by the reader's own rules, plus Chinese wording fixes. A second search again found no published source or video matching her method, so none is cited.
- 2026-11-30: Numerology page (PR #72): tenth page, /numerology, 號碼學, from the slides of her talk (English and Chinese versions supplied by James). Digits on a drawn hand, each digit's meaning, first-digit meanings, doubles, and a reader that applies her rules on the page and sends nothing. A separately labeled background section covers common Chinese number customs, with sources, and notes where her reading differs.
- 2026-11-23: James's rulings on search findings: Council of Chinese Schools VP/treasurer 1984–85 and president 1985–86; Arcadia Chinese School founded 1981 (was 1982); Arcadia Chinese Association co-founding (1982) confirmed by its yearbook; new timeline entry for her April 1995 Arcadia school board run.
- 2026-11-23: Six more coverage pages that name her, linked under Talks; Merit Times date corrected to 2023-04-02.
- 2026-11-23: Photo share links get their own preview page (`/photo/<id>/`, noindex, out of the sitemap), since messaging apps drop the `#` part. WeChat largely ignores preview tags.
- 2026-11-23: Design-review fixes: smaller phone menu, bigger bordered header buttons, previous/next page buttons, decade jumps, lightbox fixes.
- 2026-11-23: Arcadia Chinese School and Hsi Lai Temple & Buddha's Light pages split out of the archive; four more photos moved to the School page; one photo shown on two pages (`alsoShownOn`). Old links redirect.

## In progress
- `docs/setup-plan.md`: testing plan and module-isolation pilot done; the rest of the feature-folder migration waits until a page is reworked.

## Open issues / blockers
- The Chinese copy has never been read end to end by a native speaker. It is the locale most of her community will read.
- She is hard to find in web search. The Arcadia Public Library's newspaper index is the richest remaining source, and only a real browser can read it.

## Next up
1. Check how the Notes page reads once real notes arrive.
2. Google Search Console (which searches find her) and a printable one-page version of her story for gatherings.
3. Check how shared links look in LINE and WeChat (title, photo), since most real visitors so far arrive from messaging apps.
4. A native speaker's read of the Chinese copy (declined for now by James, 2026-11-23).

## Recent decisions
- 2026-12-25: Notes emails need no separate Email Sending setup: alephco.io already uses Cloudflare Email Routing, and James's address is a verified destination. Why: fewer moving parts, no DNS changes.
- 2026-12-07: Her socials go in the footer of every page, and the family YouTube channel (@minmeychang9273) is linked. Why: James's call; he consented to the family channel knowing the link makes it far more discoverable.
- 2026-12-07: Numerology combining rules confirmed by the family as built. The 1995 school board line stays as is (the run, not the result). Missing years, the school's transfer and closing, and her arrival details stay as published; those questions are closed. Why: James's answers.
- 2026-12-07: Archive photos re-checked for privacy (142 added since August, one at a time; no location data in any image). James keeps every flagged item, including recent family photos with grandchildren. Why: the family's decision to make.
- 2026-12-07: Phone menu buttons stretch to fill each row, rows balanced so no button sits alone. Why: James's call over left-aligned; a small TopBar script does the stretching, since CSS cannot both balance and stretch.
- 2026-12-01: Branch protection on `main` has no bypass, not even for admins. Why: agents act through the owner's GitHub account, so an admin bypass would let them push to `main` too. Emergency path: switch the ruleset off in Settings → Rules.
- 2026-11-30: A 0 at the start of a number is skipped in the reader, and first place still means the number's own first digit, so the 9 in a 09… mobile reads as 3. Why: a leading 0 has nothing before it to multiply (James's call).
- 2026-11-30: Numerology's public page shows no method; the method lives on a private page behind a soft passphrase. Why: she believed it has to be talked through in person. The gate keeps casual visitors out but is not secrecy, since the repo is public.
- 2026-11-30: Numerology page shows her method only, with general number customs in a separate background section. Why: no published source matches her method. The combining rules were set by James because her slides don't give them.
- 2026-11-30: Migrate only Numerology to a feature folder, as a pilot. Why: a full migration costs more than it returns on a 10-page, one-maintainer site.
- 2026-11-23: Arcadia Chinese School founded 1981, not 1982. Why: a language-center directory gave 1981 and James ruled on it.
- 2026-11-23: Phone menu and header controls capped at 16px text (page content still grows). Why: at large text the menu filled the first screen.
- 2026-11-23: Story pages say supervisor for the Los Angeles association (洛杉磯協會督導). Why: matches the sourced fact.
- 2026-11-23: Archive's School and Buddha's Light sections became their own pages. Why: James's call; "Temple Supporters" confirmed to mean BLIA's Arcadia chapter.
- 2026-11-22: The two calligraphy exhibition photos stay in the archive. Why: James says they are not from her calligraphy sessions.
- 2026-11-08: CI gates every pull request, not just the deploy. Why: so a regression shows on the PR that caused it instead of breaking the deploy after merge (`ci.yml`, #46).
- 2026-09-12: `PORTS.md` retired; `MASTER-PORTS.md` no longer published. Why: the port registry names private projects, and this repo is public (`.gitignore`).

## Needs Jimmy
- Nothing right now.
