# Notes from friends (親友的話): design

Date: 2026-12-24 · Approved by James the same day · Size: small project

## Intent
A page where her friends, former Chinese-school students and parents leave a note (and optionally a photo) for Min Mey, and where everyone can read what others wrote. She is living: this is notes *to* her, not a memorial.

## Goals / non-goals / anti-goals
- Goal: anyone can send a note easily from a phone, and approved notes appear on one public page in both locales.
- Non-goal: a form, accounts, comments, or translation of what people wrote.
- Anti-goal: anything shown without the family reading it first, or without the sender agreeing to be posted.

## Approaches considered
1. **Notes sent by email, family approves, Claude adds them (chosen).** No form service, nothing collected by the site, so the 2026-08-05 "no user data" decision holds.
2. Form service (Tally, Formspree, Web3Forms) feeding an inbox. Easier for senders, but sends names, emails and photos to a third party, adds tracking risk and a script.
3. Self-hosted Worker + KV form. The most control, but a server to run for a few notes a month.

## Decided by James
- Her address is listed on the page: `minmeychang [at] gmail.com`. James is notified of every note.
- Its own page, readable by everyone.

## Builder's calls (Claude)
- Route `notes`: `/notes`, `/zh-hant/notes`. Linked from the home page and every footer; the top menu stays at nine buttons (its layout is pinned by tests).
- "Write to her" button: the `mailto:` (to her, CC James, a prefilled subject) is assembled by a few lines of script on tap, so neither address appears whole in the HTML. With JS off, the shown text address still works.
- Data: `src/features/notes/notes.ts`. Each note: id, name as the sender wants it shown, relationship line (en + zhHant), text in the sender's own language (`lang` set), optional photo, `added` date, `consent` (how and when the sender agreed), `approvedBy`. Shown only with `approvedBy` and `consent` set.
- Photos go in `public/notes/`, with metadata stripped (no GPS).
- Empty state: the invitation only, no placeholder notes.
