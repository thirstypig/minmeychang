# Notes from friends (親友的話): a moderated comment page

Date: 2026-12-24 · Status: design, builder-checked, awaiting James's approval · Size: project
Supersedes this morning's email-only draft (James: "I was expecting a comment section").

## Intent
A page on minmeychang.com where her friends, former Chinese-school students and parents post a note to Min Mey, optionally with one photo, and everyone can read what others wrote. James approves every post before anyone else sees it. She is living: these are notes to her, not a memorial.

## Goals
- A visitor on a phone posts a note in under a minute, in English or Chinese, with or without a photo.
- James gets an email for each post and approves or rejects it from that email.
- An approved post appears on the page for everyone within seconds.
- James can take down an approved post later.

## Non-goals
- Accounts, logins, replies or threads, likes, editing by the poster.
- Translating posts. Posts show as written.
- Moderation by anyone but James (she will not moderate; James, 2026-12-24).

## Anti-goals (a failure even if it works)
- Anything visible before James approves it.
- A visitor's photo published with GPS or other location data.
- Visitor data sent to an outside company, or any tracking added. (Turnstile is the one third-party script, it is Cloudflare's own and does no ad tracking; GA4 already runs site-wide and must never receive what visitors type.)
- James's email address in the public repo or the page.
- Spam flooding his inbox.

## Constraints
- The site is static (Astro on GitHub Pages), zero JS by default. This page is the exception and needs a small script.
- First visitor data on the site: this revises the 2026-08-05 decision "no logins or user data". Record it in `docs/decisions.md`.
- minmeychang.com's DNS is at Squarespace, not Cloudflare.
- Bilingual: every label in English and Taiwan Mandarin; zh-Hant copy follows the writing-taiwan-mandarin-copy rules.
- The CJK webfont is a subset. Visitors' Chinese will contain characters outside it; the font stack (`--font-serif-tc`) falls back per glyph to system fonts (Songti TC, PingFang TC…). The page must not run the build-time coverage test over visitor text.
- Phone-first, large text (320–360px at 1.6×), WCAG AA contrast: the existing large-text and contrast specs must cover the new page.

## Approaches considered
- **A. Our own comment box on a Cloudflare Worker (chosen by James).** Native and bilingual, data stays in James's Cloudflare account, approval by email link. About a day to build; a small server to own.
- B. Hosted comment service (Cusdis): about an hour, but an embedded third-party box whose servers hold the posts, with patchy Chinese.
- C. Form service plus manual posting via a deploy: minutes-to-days delay per post.
- Ruled out: Giscus (GitHub accounts), Disqus (ads, tracking), Facebook comments (login, tracking).

## Decided by James
- Approach A, with photos (one per post).
- Notifications go to the address already verified in his Cloudflare account; sender `notes@alephco.io` (alephco.io already sends through Cloudflare Email Routing). Only James sees the sender.
- Launch empty, own page, readable by everyone.
- Every approve or remove triggers a site rebuild, so the static page and Google's copy follow within about 10 minutes.
- The Worker's public address is `notes-api.alephco.io` (alephco.io is already in Cloudflare; the free workers.dev address contains James's handle).
- Removal requests come through the same form: a checkbox "This is a request to remove my note". Such a post reaches James like any other and is never shown.

## The design

### Page (`/notes`, `/zh-hant/notes`)
- Heading "Notes from friends" / 親友的話, one line of invitation.
- The approved posts, newest first: name, relationship line, date, text, photo (tap to view larger). Text is rendered as text, never HTML. Each post's `lang` is set from its content (CJK present → zh-Hant).
- The form below the posts: name (as you'd like it shown), how you know her, your note, optional photo, a required checkbox "I agree this may be shown on this site", the Turnstile check, Send. After sending: "Thank you. Your note will appear after the family reads it."
- A short privacy line under the form: what is kept, that only the family reads it before it's posted, how to ask for removal.
- Linked from the home page and every footer; the top menu stays at nine buttons.
- Posts are written into the page at build time (so they show without JS and in search), and the script refreshes the list from the Worker on load so newly approved posts appear without a deploy. If the Worker is down at build, the build logs a warning and continues with no posts.

### Worker (`minmeychang-notes`, at `notes-api.alephco.io`)
- `POST /posts` (multipart): validates lengths (name ≤ 60, relationship ≤ 80, note ≤ 1,500 characters), requires consent, verifies the Turnstile token server-side, a hidden honeypot field, and a per-visitor rate limit (hashed IP, a few posts per hour). Stores the post as `pending`.
- Photos: the browser shrinks the photo (longest side 1,600px) and re-encodes it as JPEG, which drops location data; the Worker does not trust that and also strips any EXIF segment from the JPEG bytes before storing. Max 2 MB after resizing; JPEG/PNG/WebP/HEIC accepted from the camera roll.
- `GET /posts`: approved posts only, as JSON. Photos served only for approved posts.
- Email to James for each new post: the text, the photo, and a link to a review page.
- Review page: Approve, Reject and (for approved posts) Remove are **buttons on a page**, not bare links, so Gmail's link scanner cannot approve anything by visiting it. Links are signed (HMAC) per post. A bookmarkable "all posts" page, behind a signed admin link, lists pending and approved posts so James can remove one later.
- CORS limited to https://minmeychang.com.
- Rebuild: on approve or remove, the Worker calls GitHub's `workflow_dispatch` for `deploy.yml` (already enabled) with a fine-grained token limited to this repository and Actions: write, stored as a Worker secret. A failed dispatch is shown on the review page, and the post still changes immediately for script-running visitors.
- Removal requests: stored with a `removal_request` flag, emailed with a distinct subject, never returned by `GET /posts`, and never approvable for display.
- Storage: D1 for posts, R2 for photos. Rejected and removed posts are deleted after 30 days.
- Secrets (James's address, the HMAC key, the Turnstile secret, the GitHub token) live as Worker secrets, never in the repo.

### Code layout
- `src/features/notes/`: page component, client script, build-time fetch, tests (unit + Playwright).
- `worker/notes/`: the Worker, its `wrangler.toml` (no secrets), D1 schema, unit tests.
- Thin route wrappers in `src/pages/notes.astro` and `src/pages/zh-hant/notes.astro`; `routes.ts`, `ui.ts`, STATUS.md and `docs/decisions.md` updated.

### Testing (to be shown to James as a list before building)
- Worker unit tests: validation limits, consent required, Turnstile failure rejected, honeypot, rate limit, EXIF stripped from a JPEG carrying GPS, signed links verify and tampered ones fail, GET returns approved only, CORS origin.
- Playwright (Worker mocked with `page.route`, never the real one): posts render with the right `lang`; the form posts the right fields and shows the thank-you; required fields and consent block sending; a pending post never renders; no-JS still shows built-in posts; linked from home and footers; large-text and contrast specs include the page.
- No test talks to the real Worker or Turnstile; CI builds with no Worker URL and renders an empty list.

### Deployment
- The Worker is deployed by hand (`wrangler deploy`) after James approves; CI does not deploy it. Creating the D1 database, R2 bucket, Turnstile widget and secrets is part of that step.
- The site change ships through the normal PR, CI, merge.

## Builder's calls (Claude), for James to check
- A photo the browser cannot re-encode (e.g. HEIC on some Android phones) is refused with a friendly "please choose another photo"; the original is never uploaded, so only clean JPEG bytes reach the Worker (which still strips EXIF).
- Review links expire after 30 days. The admin "all posts" link is signed with a versioned key; rotating the key (one `wrangler secret put`) kills every old link.

## Left to the builder
- Exact copy beyond the strings above (both languages), styling within the site's tokens, the review page's look.
- Rate-limit numbers, the D1 schema, how the build-time fetch is configured.
- Whether photos open in the site's existing lightbox or a simpler view.

## Addendum (2026-12-24): family replies

Approved by James on 2026-12-24: the family can reply to a note, and the reply shows under it on the page. Visitors leave no email, so there are no private replies, and visitors cannot reply to one another.

- Each approved note can have one reply, which James can edit or delete. He writes it from the review page or the admin page, using the same signed links as approve and remove.
- The label is "Reply from the family" in English and 家人的回覆 in Chinese.
- A reply is plain text up to 1,500 characters, and line breaks are kept. Saving an empty reply deletes it. Saving or deleting a reply rebuilds the site, the same way approving a note does.
- A note can get a reply only while it is approved and shown on the page. Removing a note removes its reply from the page, and the reply is deleted together with the note.
