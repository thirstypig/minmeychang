# Notes from friends (moderated comments) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A `/notes` page where visitors post a note (optionally with one photo) that appears only after James approves it from an email.

**Architecture:** A Cloudflare Worker at `notes-api.alephco.io` (D1 for posts, R2 for photos, Email Routing to notify James, Turnstile against bots) holds posts and serves approved ones. The Astro page writes approved posts into the HTML at build time and refreshes them with a small script; the same script runs the form. Approve/remove dispatches `deploy.yml` so the static page follows.

**Tech Stack:** Astro 7, TypeScript, Vitest, Playwright; Cloudflare Workers, D1, R2, `send_email` binding, Turnstile. No new npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-24-notes-comments-design.md`

## Global Constraints

- Nothing visible before James approves it; removal requests are never displayable.
- Limits: name ≤ 60, relationship ≤ 80, note ≤ 1,500 characters; photo ≤ 2 MB after resize, longest side 1,600 px, JPEG only on the wire.
- CORS: only `https://minmeychang.com`.
- James's address, the HMAC keys, the Turnstile secret and the GitHub token are Worker secrets: never in the repo, the page, STATUS.md or a test.
- Sender `notes@alephco.io`; recipient is the secret `NOTIFY_TO`.
- Review links expire after 30 days; keys are versioned so rotating `HMAC_KEYS` kills old links.
- Rejected and removed posts are deleted after 30 days.
- No test talks to the real Worker, Turnstile or GitHub. Playwright mocks `https://notes-api.alephco.io/**` and `https://challenges.cloudflare.com/**` with `page.route`.
- Turnstile's script loads only when the visitor first focuses the form, so page-only tests (contrast, large-text) make no third-party request.
- Visitor text is rendered as text (Astro's default escaping; `textContent` in the script), never as HTML.
- Copy: every label in English and Taiwan Mandarin (writing-taiwan-mandarin-copy + writing-american-english-copy). Run `npm run fonts` after adding Chinese UI strings.
- The top menu stays at nine buttons.
- `npx vitest run` from the repo root; check both `Test Files` and `Tests`.

## Review Focus

1. A note that is one long unbroken string (a pasted URL, 300 characters, no spaces) must wrap at 320 px without sideways scroll. → Task 5 test `long unbroken note wraps`.
2. Note text containing `<script>` or `<img onerror>` shows literally, both built-in and script-rendered. → Task 5 test `refreshed posts render markup as text` (built-in posts rely on Astro's default escaping).
3. A double tap on Send posts once. → Task 5 test `double tap sends one post`.
4. The server failing (5xx or offline) on Send keeps the visitor's text in the form and shows an error. → Task 5 test `server error keeps the note`.
5. An old approve link replayed after a post was rejected or removed changes nothing. → Task 3 test `actions follow allowed transitions only`.

---

### Task 1: Worker pure modules (validation, signed links, photo metadata)

**Files:**
- Create: `worker/notes/src/types.ts`, `worker/notes/src/validate.ts`, `worker/notes/src/sign.ts`, `worker/notes/src/jpeg.ts`
- Create: `worker/notes/test/validate.test.ts`, `worker/notes/test/sign.test.ts`, `worker/notes/test/jpeg.test.ts`, `worker/notes/test/fixtures/gps.jpg` (a small JPEG carrying an EXIF GPS block)
- Modify: `vitest.config.*` include, add `'worker/**/*.test.ts'`

**Interfaces:**
- Produces:
  - `types.ts`: `type PostStatus = 'pending' | 'approved' | 'rejected' | 'removed'`; `type Post = { id: string; created: string; name: string; relation: string; message: string; lang: 'en' | 'zh-Hant'; photoKey: string | null; status: PostStatus; removalRequest: boolean; ipHash: string; decidedAt: string | null }`; `type PublicPost = { id; created; name; relation; message; lang; photoUrl: string | null }`; minimal hand-written `D1Like`, `R2Like`, `EmailLike` interfaces (the tsconfig typechecks `**/*`, so no `@cloudflare/workers-types` dependency).
  - `validate.ts`: `LIMITS = { name: 60, relation: 80, message: 1500, photoBytes: 2_000_000 }`; `validatePost(fields: Record<string, string>, photo: { type: string; size: number } | null): { ok: true; value: { name; relation; message; removalRequest: boolean } } | { ok: false; errors: ('name' | 'relation' | 'message' | 'consent' | 'photo' | 'honeypot')[] }`; `detectLang(text: string): 'en' | 'zh-Hant'` (any CJK Unified Ideograph → zh-Hant). Trims; empty name/message invalid; consent field must equal `'yes'`; honeypot field `website` must be empty; photo must be `image/jpeg`.
  - `sign.ts`: `signLink(action: 'review' | 'admin', id: string, keys: Record<string, string>, now: Date, ttlDays = 30): Promise<string>`; `verifyLink(token: string, action, id, keys, now): Promise<boolean>`. HMAC-SHA256 via WebCrypto; token carries key version and expiry; the newest version in `keys` signs, any listed version verifies.
  - `jpeg.ts`: `stripJpegMetadata(bytes: Uint8Array): Uint8Array` (throws on non-JPEG). Walk segments from SOI; drop APP1–APP15 and COM; keep APP0 and everything from SOS on.

- [ ] **Step 1: Write the failing tests**
  - `validate.test.ts` (test 1, 2-honeypot): `rejects a 61-character name`, `rejects an 81-character relationship`, `rejects a 1,501-character note`, `accepts exactly the limits`, `requires consent=yes`, `rejects a filled honeypot`, `rejects a non-JPEG photo and one over 2,000,000 bytes`, `removal=yes sets removalRequest`, `detectLang: '謝謝校長' → zh-Hant, 'Thank you' → en`.
  - `sign.test.ts` (test 5): `a fresh link verifies`, `a tampered id fails`, `a link for another action fails`, `a link 31 days old fails`, `a link signed with a key no longer listed fails`, `an older listed key still verifies`.
  - `jpeg.test.ts` (test 4): `the fixture contains 'GPS' bytes before and none after`, `the output still starts with FFD8 and ends with FFD9`, `throws on a PNG`.
- [ ] **Step 2: Run** `npx vitest run worker/notes` → FAIL (modules missing).
- [ ] **Step 3: Implement the three modules and `types.ts` as specified.**
- [ ] **Step 4: Run** `npx vitest run worker/notes` → all pass; `npm run typecheck` → 0 errors.
- [ ] **Step 5: Commit** `Notes worker: validation, signed links, JPEG metadata stripping`

### Task 2: Worker public API (submit, list, photos, CORS, spam, rate limit)

**Files:**
- Create: `worker/notes/src/store.ts`, `worker/notes/src/api.ts`, `worker/notes/src/cors.ts`, `worker/notes/schema.sql`
- Create: `worker/notes/test/api.test.ts`, `worker/notes/test/memory-store.ts`

**Interfaces:**
- Consumes: Task 1 (`validatePost`, `detectLang`, `stripJpegMetadata`, types).
- Produces:
  - `store.ts`: `interface PostStore { insert(p: Post): Promise<void>; get(id): Promise<Post | null>; listApproved(): Promise<Post[]> /* newest first */; setStatus(id, s: PostStatus, at: string): Promise<void>; countSince(ipHash: string, sinceIso: string): Promise<number>; purgeDecidedBefore(iso: string): Promise<string[] /* photo keys */> }`; `d1Store(db: D1Like): PostStore`. `memory-store.ts` implements the same for tests.
  - `cors.ts`: `ALLOWED_ORIGIN = 'https://minmeychang.com'`; `corsHeaders(origin: string | null): Headers | null` (null for any other origin).
  - `api.ts`: `type Deps = { store: PostStore; photos: R2Like; verifyTurnstile(token: string, ip: string): Promise<boolean>; notify(post: Post): Promise<void>; now(): Date; hashIp(ip: string): Promise<string> }`; `handlePost(req: Request, deps): Promise<Response>`; `handleList(req, deps): Promise<Response>` → `PublicPost[]` JSON; `handlePhoto(id: string, deps): Promise<Response>` (404 unless the post is approved). `RATE_LIMIT = { posts: 5, windowMinutes: 60 }`.
  - `schema.sql`: table `posts` with the `Post` fields; index on `(status, created)` and `(ip_hash, created)`.

- [ ] **Step 1: Write the failing tests** in `api.test.ts` (tests 2, 3, 6, 7, 9-storage):
  - `valid post is stored pending and notify is called once`
  - `failed Turnstile → 400, nothing stored`
  - `sixth post from one ipHash within 60 minutes → 429`
  - `a photo is stored with metadata stripped` (use the Task 1 fixture)
  - `GET /posts returns approved only, newest first` (seed pending, rejected, removed, removal-request and two approved)
  - `photo of a pending or removed post → 404`
  - `a request from https://evil.example gets no CORS headers and POST is refused (403)`
  - `OPTIONS from minmeychang.com returns the CORS headers`
  - `a removal request is stored with removalRequest=true and never listed`
- [ ] **Step 2: Run** `npx vitest run worker/notes/test/api.test.ts` → FAIL.
- [ ] **Step 3: Implement** `store.ts` (D1 SQL against `schema.sql`), `cors.ts`, `api.ts`. Posts get `id = crypto.randomUUID()`.
- [ ] **Step 4: Run** the worker tests → pass; typecheck → 0 errors.
- [ ] **Step 5: Commit** `Notes worker: submit, list and photo endpoints`

### Task 3: Worker review flow, email, rebuild, entry point

**Files:**
- Create: `worker/notes/src/review.ts`, `worker/notes/src/email.ts`, `worker/notes/src/rebuild.ts`, `worker/notes/src/index.ts`, `worker/notes/wrangler.toml`, `worker/notes/README.md`
- Create: `worker/notes/test/review.test.ts`, `worker/notes/test/email.test.ts`

**Interfaces:**
- Consumes: Tasks 1–2.
- Produces:
  - `email.ts`: `buildNotification(post: Post, reviewUrl: string, photoUrl: string | null): { subject: string; text: string }`. Subject `New note for Min Mey from <name>`, or `Removal request from <name>` when `removalRequest`.
  - `rebuild.ts`: `dispatchDeploy(fetchFn: typeof fetch, token: string, repo = 'thirstypig/minmeychang'): Promise<{ ok: boolean; status: number }>` (POST `/repos/{repo}/actions/workflows/deploy.yml/dispatches`, body `{ ref: 'main' }`).
  - `review.ts`: `handleReviewPage(id, token, deps)` → HTML page with the post and buttons; `handleAction(id, action: 'approve' | 'reject' | 'remove', token, deps & { dispatch(): Promise<{ ok: boolean }> })` (POST only); `handleAdminPage(token, deps)` → pending and approved lists with buttons. Allowed transitions: pending→approved, pending→rejected, approved→removed; removal requests may only go pending→rejected (marks it handled). Approve and remove call `dispatch`; the result page says "The page will update in a few minutes" or "The site did not start rebuilding; it will catch up at the next update".
  - `index.ts`: router (`POST /posts`, `GET /posts`, `GET /photo/:id`, `GET /review/:id?t=`, `POST /review/:id/:action?t=`, `GET /admin?t=`) plus a daily `scheduled` handler that runs `purgeDecidedBefore(now − 30 days)` and deletes those R2 photos. Email goes through the `send_email` binding `EMAIL` (no destination in `wrangler.toml`; `to` = secret `NOTIFY_TO`, `from` = var `NOTIFY_FROM`). Check the binding's current API (`cloudflare:email` `EmailMessage` vs the object `send()` form) in the cloudflare-email-service skill before writing it.
  - `wrangler.toml`: name `minmeychang-notes`, custom domain route `notes-api.alephco.io`, bindings `DB` (D1 `minmeychang-notes`), `PHOTOS` (R2 `minmeychang-notes`), `EMAIL`, vars `NOTIFY_FROM = "notes@alephco.io"`, `PUBLIC_BASE = "https://notes-api.alephco.io"`, cron `0 9 * * *`. Secrets listed in README only by name: `NOTIFY_TO`, `HMAC_KEYS`, `TURNSTILE_SECRET`, `GITHUB_TOKEN`.

- [ ] **Step 1: Write the failing tests**
  - `review.test.ts` (tests 5-in-use, 8, 9; Review Focus 5): `GET review with a valid token shows the post and three forms posting to /review/:id/*`, `GET review never changes status`, `POST approve with a bad token → 403`, `approve sets approved and calls dispatch once`, `remove on an approved post sets removed and calls dispatch`, `a failed dispatch still approves and the page says it did not start rebuilding`, `actions follow allowed transitions only` (approve after reject → 409, approve after remove → 409, approve a removal request → 409), `admin page with a valid admin token lists pending and approved`, `admin page with a review token → 403`.
  - `email.test.ts` (test 9): `subject names the sender`, `removal request has its own subject`, `body contains the note, the relationship and the review URL`, `the body never contains NOTIFY_TO`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `email.ts`, `rebuild.ts`, `review.ts` (inline-styled HTML, both languages not needed: James reads it), `index.ts`, `wrangler.toml`, `README.md` (deploy and key-rotation steps).
- [ ] **Step 4: Run** `npx vitest run worker/notes` → pass; typecheck → 0 errors.
- [ ] **Step 5: Commit** `Notes worker: review flow, notification email, rebuild dispatch`

### Task 4: The page (route, built-in posts, empty state, links)

**Files:**
- Create: `src/features/notes/notes-data.ts`, `src/features/notes/NotesPage.astro`, `src/features/notes/index.ts`, `src/features/notes/notes.test.ts`, `src/features/notes/notes.spec.ts`
- Create: `src/pages/notes.astro`, `src/pages/zh-hant/notes.astro` (thin wrappers)
- Modify: `src/i18n/routes.ts` (add `'notes'`, `segment: '/notes'`, `inReadingOrder: false`, new field `inMenu: boolean`, false only for notes), `src/components/TopBar.astro` (filter `inMenu`), `src/i18n/ui.ts` (`navNotes`, `notesTitle` 'Notes from friends' / '親友的話', `notesDesc`, `notesInvite`, `notesEmpty`, form labels, thank-you, error, privacy line, removal checkbox label), `src/layouts/Base.astro` footer link, `src/pages/index.astro` and `src/pages/zh-hant/index.astro` home link, `src/styles/global.css`, `.github/workflows/deploy.yml` (build step env `NOTES_BUILD_FETCH: '1'`)

**Interfaces:**
- Consumes: `PublicPost` shape (re-declared in `notes-data.ts`; the site never imports worker code).
- Produces: `NOTES_API = 'https://notes-api.alephco.io'`, `TURNSTILE_SITE_KEY` (public; placeholder until Task 7), `loadBuiltInPosts(fetchFn = fetch, env = process.env): Promise<PublicPost[]>` (returns `[]` unless `env.NOTES_BUILD_FETCH === '1'`; 5 s timeout; on failure logs `notes: could not load posts at build (…); building with none` and returns `[]`); `formatNoteDate(iso: string, locale: Locale): string`. Each rendered post is `<article data-note={id} lang={lang}>`; the list is `[data-notes-list]`; the form is `[data-notes-form]`.

- [ ] **Step 1: Write the failing tests**
  - `notes.test.ts`: `loadBuiltInPosts returns [] without NOTES_BUILD_FETCH`, `returns the posts when the fetch succeeds`, `returns [] and logs on a 500 or a timeout`, `formatNoteDate gives '2026-12-24' style dates per locale`.
  - `notes.spec.ts` (tests 15, 16, 17): `en and zh-hant: heading, invitation, form labels and privacy line`, `empty list shows the empty line and no article`, `home page links to /notes`, `every page's footer links to the notes page` (loop `routes`), `the top menu still has nine page buttons`, `with JavaScript disabled the page renders and no request goes to notes-api` (built-in posts render; the CI build has none, so assert the empty state).
  - `tests/i18n/route-coverage.test.ts` and the large-text/contrast/socials/analytics specs pick up `notes` from `routes` with no edits (test 17).
- [ ] **Step 2: Run** `npx vitest run src/features/notes` and `npm run build && npx playwright test src/features/notes` → FAIL.
- [ ] **Step 3: Implement** route, labels, page, links, CSS, deploy.yml env. Run `npm run fonts`.
- [ ] **Step 4: Run** the full unit suite and `npm run build && npm run test:e2e` → pass (top-nav spec unchanged and green).
- [ ] **Step 5: Commit** `Notes page: route, built-in posts, empty state, home and footer links`

### Task 5: The page script (refresh, form, photo, Turnstile)

**Files:**
- Create: `src/features/notes/notes-client.ts`, `src/features/notes/photo.ts`
- Modify: `src/features/notes/NotesPage.astro` (script tag, hidden honeypot field `website`, consent and removal checkboxes, photo input `accept="image/*"`), `src/features/notes/notes.spec.ts`, `src/features/notes/notes.test.ts`

**Interfaces:**
- Consumes: Task 4 constants and data attributes.
- Produces: `resizeToJpeg(file: Blob, maxSide = 1600, maxBytes = 2_000_000): Promise<Blob | null>` (null when the browser cannot decode the image or it stays over 2 MB at quality 0.7); `renderPost(p: PublicPost, locale): HTMLElement` (all text via `textContent`); `initNotes(root: HTMLElement, locale)`.

- [ ] **Step 1: Write the failing tests** in `notes.spec.ts`, all with `page.route` mocks for `notes-api.alephco.io` and a stub Turnstile script that calls its callback with `'test-token'`:
  - `refresh shows approved posts newest first with name, relationship, date, text, lang and photo` (test 10)
  - `refreshed posts render markup as text` (Review Focus 2)
  - `long unbroken note wraps`: a 300-character unbroken note at 320 px and 1.6× text causes no sideways scroll (Review Focus 1)
  - `a post absent from GET /posts never shows` (test 14)
  - `filling the form posts name, relation, message, consent=yes, website='', cf-turnstile-response and the photo as image/jpeg, then shows the thank-you` (test 11)
  - `missing name, missing note or unticked consent sends nothing and marks the field` (test 12)
  - `an undecodable photo is refused with the choose-another-photo message and nothing is sent` (test 13; feed a file with `image/heic` type and junk bytes)
  - `double tap sends one post` (Review Focus 3)
  - `server error keeps the note` (Review Focus 4: mock 500, text still in the textarea, error shown)
  - `Turnstile loads only after the form is focused` (no request to challenges.cloudflare.com before focus)
  - `nothing typed reaches Google` (test 18: type a unique string, submit, assert no request to google-analytics/googletagmanager hosts contains it, following `tests/e2e/analytics.spec.ts`)
  - `notes.test.ts`: none for `resizeToJpeg` (needs a browser canvas); covered by the spec above plus `a large PNG becomes a JPEG under 2 MB with longest side 1600` in the spec via `page.evaluate`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `photo.ts` (createImageBitmap → canvas → `toBlob('image/jpeg')`), `notes-client.ts` (refresh on load, replace list only on a 200; lazy-load Turnstile on first `focusin`; disable Send while posting; keep fields on failure).
- [ ] **Step 4: Run** full unit suite and `npm run build && npm run test:e2e` → pass.
- [ ] **Step 5: Commit** `Notes page: refresh, form, photo resizing, lazy Turnstile`

### Task 6: Docs, status, PR (do not merge)

**Files:** Modify `STATUS.md` (Shipped/In progress, TL;DR, Needs Jimmy: OK the deploy, create the GitHub token), `docs/decisions.md` (first visitor data, revising 2026-08-05; server on alephco.io; rebuild on approve), `README.md` if it lists pages.

- [ ] **Step 1:** Update the three files.
- [ ] **Step 2:** `npm run typecheck`, `npx vitest run` (grep `Test Files` and `Tests`), `npm run build && npm run test:e2e` → all pass.
- [ ] **Step 3:** Commit, push `notes-page`, open the PR. Wait for CI green on the head SHA. **Do not merge**: a live page with no server behind it would show a form that fails.

### Task 7: Deploy the server, then merge (needs James's OK first)

- [ ] **Step 1:** Ask James to OK the deploy and to create a fine-grained GitHub token (repository `thirstypig/minmeychang` only, permission Actions: read and write, 1-year expiry). Give the exact clicks.
- [ ] **Step 2:** Create D1 `minmeychang-notes` and apply `schema.sql`; R2 bucket `minmeychang-notes`; Turnstile widget for hostname `minmeychang.com` (put its site key in `notes-data.ts`); custom domain `notes-api.alephco.io` on the Worker.
- [ ] **Step 3:** Set secrets with `wrangler secret put` (`NOTIFY_TO`, `HMAC_KEYS` as `{"1":"<random 32 bytes>"}`, `TURNSTILE_SECRET`, `GITHUB_TOKEN`), never echoing values. `wrangler deploy`.
- [ ] **Step 4:** Smoke test against the live Worker: `OPTIONS` and `GET /posts` from origin minmeychang.com return 200 and `[]`; a request from another origin gets no CORS headers. Then James posts one test note from his phone, gets the email, approves it, sees it, removes it.
- [ ] **Step 5:** Commit the site key, wait for CI, merge with `gh pr merge N --squash --delete-branch`, confirm the deploy and the live page, update STATUS.md and memory.

### Task 8: Family replies (added 2026-12-24, runs before Task 7)

**Files:**
- Worker: `schema.sql`, `types.ts`, `store.ts`, `test/memory-store.ts`, `review.ts`, `index.ts`, `api.ts`, plus tests.
- Site: `notes-data.ts`, `NotesPage.astro`, `notes-client.ts`, `ui.ts`, `global.css`, `notes.test.ts`, `notes.spec.ts`.

**Interfaces:**
- Posts get two nullable columns, `reply TEXT` and `reply_at TEXT` (ISO). The `Post` type gets `reply: string | null` and `replyAt: string | null`.
- `PostStore.setReply(id, text | null, iso | null)` stores or clears the reply.
- New route: `POST /review/:id/reply` with a form field `reply`. It needs a review token for that id (`?t`) or an admin token (`?a`). It returns 409 unless the post is approved and is not a removal request. After trimming and normalizing CRLF, empty text deletes the reply. More than 1,500 characters returns 400. A successful save or delete triggers `dispatch`, using the same "did not start rebuilding" handling as approve.
- On the review and admin pages, each approved post gets a form with a textarea (prefilled with the current reply, escaped) and a "Save reply" button.
- The public post gets `reply: { message: string, at: string } | null`. `isPost` and `parsePosts` accept null or that shape. Any other shape drops the post.
- On the page, a reply sits inside the note's `<article>`: `<div class="note-reply" data-note-reply>` with a label (`notesReplyLabel`: 'Reply from the family' / '家人的回覆'), the date and the message. It uses `white-space: pre-line` and `overflow-wrap: anywhere`. `renderPost` builds the same markup using `textContent` only.

**Tests (approved list):**
1. Saving a reply on an approved note stores it and triggers dispatch.
2. Saving without a valid token, or with a token for another id, returns 403 and changes nothing.
3. Pending, rejected and removed notes and removal requests return 409.
4. Saving an empty reply deletes it.
5. A reply of 1,501 characters returns 400. Exactly 1,500 characters with CRLF line breaks is accepted.
6. GET /posts includes the reply. A note without one has `reply: null`.
7. The page shows the reply under its note with the label, in en and zh. A `<script>` in a reply renders as text.
8. The browser refresh shows a reply added after the build, and drops one that was deleted.
9. A removed note's reply is gone from GET /posts and from the page.
10. Large text at 320px and contrast hold with a reply rendered (add a reply fixture to the specs that render notes).

Also: in `worker/notes/scripts/admin-link.mjs`, detect the entry point with `pathToFileURL(process.argv[1]).href`. Add a line to the README noting that the per-IP rate limit counts only pending posts, because the hash is cleared on decision.
