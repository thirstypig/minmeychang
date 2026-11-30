# STATUS — minmeychang

**Last updated:** 2026-11-30

## One-line description
Static bilingual (English / Traditional Chinese) site honoring Min Mey Chang, an educator, community leader and cultural advocate in Arcadia, California, published by her family.

## Scope / positioning
- Ten pages per locale: home, story, timeline, service, talks, numerology, school, Hsi Lai, calligraphy, archive. English and Traditional Chinese at full parity.
- Chinese held to Taiwan usage (正體字, formal written register).
- Every fact must come from a family-provided source, never from memory; unconfirmed facts stay in a gitignored pending file.
- Archive: 144 entries in `archive.ts`. The archive page shows 108 (95 photos, 13 documents) in three categories, grouped by decade. The Arcadia Chinese School (23 items, plus the Lunar New Year 福 photo shown there too), Hsi Lai Temple & Buddha's Light (10 photos) and Calligraphy (3 photos) have their own pages instead.

## Stack & hosting
- Astro 7 + Tailwind v4, `@astrojs/sitemap` (en / zh-hant i18n); TypeScript; Vitest.
- Postbuild guards: `verify-css.mjs`, `verify-no-notes.mjs`. Asset scripts for fonts, thumbnails, icons, scans.
- Local archive editor (`npm run admin`); dev port 3170.
- GitHub Pages via `deploy.yml` (typecheck → test → build → deploy on push to `main`); `ci.yml` runs the same checks on pull requests.
- DNS at Squarespace, apex A records. Search indexing ON (`ALLOW_INDEXING: 'true'`).

## URLs
- https://minmeychang.com

## Shipped (last 60 days)
- **Numerology page (2026-11-30):** tenth page, /numerology, 號碼學, from the slides of her talk "Numerology 號碼學" (English and Chinese versions supplied by James). It shows the digits on a drawn hand (her slide used a stock photo), the meaning of each digit (1/7, 2/8, 3/9, 4, 5, 6, 0), the first-digit meanings (5, 7, 8, 9), the double 3 and double 6, and a reader: type a phone number, address or plate and it applies her rules on the page, sending nothing. The Chinese follows her slides line for line. The English follows her English slides and adds the lines only her Chinese has. James set the rules for combining digits (her slides don't give them): every digit counts, left to right; 7/8/9 have their own meaning only in first place, and elsewhere read as 1/2/3; doubles count only side by side; a 0 strengthens the digit before it and marks a pause between two digits. Below that, a separately labeled background section covers common Chinese number customs (8 = 發, 4 = 死, and so on), with news and government sources, and notes where her reading differs. A web search found no published source for her method. Menu: 3+3+3+1 on phones, 5+5 wider.
- **James's rulings on the search findings (2026-11-23):**
  - Council: per its own roster, vice president and treasurer 1984–85, president 1985–86 (was "1986, two years").
  - The Arcadia Chinese School was founded in **1981** (was 1982). The home figure now reads "1981 — Founded the Arcadia Chinese School".
  - Arcadia Chinese Association co-founding (1982) confirmed by its yearbook.
  - New fact and timeline entry: ran for the Arcadia school board in April 1995. Three Arcadia library index links added.
- **More coverage links (2026-11-23):** a web search of her English and Chinese names found 6 new pages that name her, now linked under Talks → "Coverage and records":
  - ANN NEWS and 華人今日網 on the 2026 Historymakers award;
  - Shih Chien University's alumni directory;
  - the Southern California Council of Chinese Schools' board roster;
  - the Arcadia Chinese Association's 2022 yearbook;
  - a Center for Applied Linguistics school directory.

  The Merit Times entry's date was corrected (2016 → 2023-04-02). No facts changed; see open issues.
- **Photo share previews (2026-11-23):** "Share this photo" now sends `/photo/<id>/` instead of `/<page>#<id>`. Messaging apps drop the `#` part, so every shared photo used to preview as the same site card. Each of the 144 items now has a page in each language carrying its own preview image and caption, which forwards the reader to the photo on its page. These pages are noindex and kept out of the sitemap. WeChat largely ignores preview tags.
- **Design-review fixes (2026-11-23):**
  - Smaller phone menu. At double text size on a 390px phone, the page now starts at y=324 instead of y=880, so it's no longer pushed off the first screen.
  - Bordered A− / A+ / theme / language buttons, 40×44.
  - "Share this page" (quiet), and previous/next page shown as two buttons.
  - Decade buttons and "Back to top" links on School and Hsi Lai.
  - The Hsi Lai intro links to Calligraphy instead of repeating it; Calligraphy's intro has the rule under its title.
  - In the lightbox: no title repeated by its caption, labeled previous/next on phones, and "Link copied" shown for 3s.
- **More school photos (2026-11-23):** James moved four archive photos to the School page (outdoor festival, signing papers, at her desk, Alaska museum) and added the Lunar New Year 福 photo there as a second appearance (it stays on Calligraphy). School page: 24 items; archive: 108. Old links to the four redirect.
- **Photo on two pages (2026-11-23):** the Chinese New Year 2025 photo (holding calligraphy with BLIA members) now also appears on the Calligraphy page; it stays filed under Hsi Lai. `alsoShownOn` in `archive.ts` lists such extras.
- **Hsi Lai Temple & Buddha's Light page (2026-11-23):** ninth page, /hsi-lai, 西來寺與國際佛光會. Intro: her Hsi Lai membership and volunteering (new, family tier), the BLIA Arcadia chapter she founded in 1994, and her Lunar New Year calligraphy. Then all 10 former archive Buddha's Light photos, grouped by decade. Old links redirect. Menu 3+3+3 on phones, 5+4 wider.
- **Arcadia Chinese School page (2026-11-23):** eighth page, "The Arcadia Chinese School" / 亞凱迪亞中文學校. Its intro is the school's eight existing facts as a list; below that are all 19 former archive items (12 photos, 7 clippings and letters), grouped by decade, each with its own share button. Old archive links (items, the section and its decades) redirect. Menu is 3+3+2 on phones, 4+4 wider.
- **No sideways scroll at large text (2026-11-22):** at the largest text size on 320–360px phones, the archive ("multigenerational") and service ("International") pages scrolled sideways. Long words now break or hyphenate, and the institution rows put the logo above the name when the column gets narrow. Checked on all 14 pages at 4 widths and 3 text sizes.
- **Calligraphy page and top share button (2026-11-22):** new seventh page, Calligraphy / 書法, with her yearly Lunar New Year volunteering at the Huntington Library, the LA County Arboretum and Hsi Lai Temple, and three photos moved from the archive (old archive links redirect). Share button moved from the footer to the top of every page; photo shares send her name and the caption ("Min Mey Chang: …" / 「張馬敏妹：…」).
- **Archive gallery (2026-09-29):** thumbnail gallery, `<dialog>` lightbox, per-photo links, "Recently added" row; more photos added.
- **Archive navigation (2026-11-08):** section bar now wrapping buttons instead of sideways scroll; floating "jump to section" and share button on phones.
- **Content:** her council and CAPTA presidencies and 1987–88 culture festivals (2026-09-12); 2026 Historymakers gala and joint lifetime achievement award (2026-09-28), plus two gala videos (2026-10-15); civic record corrected (2026-09-28); empty appointment-letter frame removed (2026-11-08).
- **Guards and CI (2026-11-08, todos 001–013):** tests run on every PR; build fails if a research note reaches the page; Chinese checked against all 3,805 simplified-only characters; doc links resolved the way GitHub does; spelling guard extended; an unverified board claim reworded as her own account; third-party names removed from a research doc.
- **Tooling:** archive editor keeps comments in `archive.ts` on save (2026-10-15).

## In progress
- None recorded. All 13 files in `todos/` are complete.

## Open bugs / known issues
- The Chinese copy has never been read end-to-end by a native speaker (README). It is the locale most of her community will read.
- Six questions still open in the gitignored pending-facts file: mostly years, plus one consent question.
- She is hard to find in web search. A full search of her English and Chinese names (2026-11-23) found 9 new pages, all now linked under Talks; the Arcadia Public Library's newspaper index is the richest remaining source, and only a real browser can read it.
- The 1995 school board line states the run, not the result (she was not elected). Saying so is the family's call.

## Next phases (in order)
- Numerology: have the family confirm the four combining rules (in `src/data/numerology.ts`) against how she actually reads numbers; each rule is one test case in `tests/data/numerology.test.ts`.
- The design-review suggestions in the 2026-11-23 handoff. James picks; the leading candidates are a labeled Close button in the photo viewer and capping "Share this page" at 16px like the other header buttons.
- A native speaker's read of the Chinese copy (declined for now by James, 2026-11-23).

## Decisions changed recently
- 2026-11-30: Numerology page added from her talk slides. Her method only; general number customs kept in a separately labeled background section. The reader's combining rules were set by James.
- 2026-11-23: the Arcadia Chinese School's founding year is 1981, not 1982 (James, after a language-center directory gave 1981). Council of Chinese Schools: VP/treasurer 1984–85, president 1985–86, from its own roster, replacing "1986, two years".
- 2026-11-23: the 16px cap on the phone menu and header buttons stays (James).
- 2026-11-23: on phones the menu and header controls no longer grow past 16px text (page content still does), so the menu can't fill the first screen. James asked for smaller phone menu buttons.
- 2026-11-23: Story pages (EN + zh) now say supervisor for the Los Angeles association (洛杉磯協會督導), matching the sourced blia fact, not "the Greater Los Angeles area".
- 2026-11-23: the archive's Buddha's Light section became the Hsi Lai Temple & Buddha's Light page (all 10 photos, James). "Temple Supporters" confirmed by James to mean BLIA's Arcadia chapter.
- 2026-11-23: the archive's Arcadia Chinese School section became its own page (all 19 items, James). Menu order: … talks, school, calligraphy, archive.
- 2026-11-22: share button moved from the footer to the top bar; a seventh page (Calligraphy) added; the menu is 3+3+1 on phones, 4+3 on wider screens.
- 2026-11-22: the two calligraphy *exhibition* photos stay in the archive — James: they are not from her calligraphy sessions.
- 2026-11-08: CI gates every pull request, not just the deploy.
- 2026-11-08: archive section bar changed from a hidden sideways scroll to wrapping buttons.
- 2026-11-08: the empty appointment-letter archive frame was dropped; the appointment is still stated, sourced to the board's roster.
- 2026-09-12: `PORTS.md` retired; `MASTER-PORTS.md` no longer published.
