# minmeychang-notes Worker

Moderated comments for the family site. Visitors post to `POST /posts`; the owner gets an email with a signed link and approves, rejects or removes each note. Nothing is public until approved.

## Routes

`POST /posts`, `GET /posts`, `GET /photo/:id`, `GET /review/:id?t=`, `GET /review/:id/photo?t=`, `POST /review/:id/:action?t=` (or `?a=` with an admin token), `GET /admin?t=`.

## Secrets (names only; never commit values)

- `NOTIFY_TO`: the owner's address that receives approval emails.
- `HMAC_KEYS`: JSON object of key version to secret, for example `{"1":"<random>"}`. The highest version signs; every listed version verifies.
- `TURNSTILE_SECRET`: Cloudflare Turnstile secret key.
- `GITHUB_TOKEN`: fine-grained token with Actions read and write on the repo, used to run `deploy.yml` after an approve or remove.

Set each with `npx wrangler secret put NAME`.

## First deploy

1. `npx wrangler d1 create minmeychang-notes`, then put the returned id in `wrangler.toml`.
2. `npx wrangler d1 execute minmeychang-notes --remote --file schema.sql`.
3. `npx wrangler r2 bucket create minmeychang-notes`.
4. `npx wrangler deploy` from this folder. Deploy the Worker before any site build that expects `reply` in `GET /posts`: an old Worker sends posts without it, and the site would drop every post.
5. Set the secrets above. Pipe each value in (`... | npx wrangler secret put NAME`): the prompt does not work from a non-interactive shell, and wrangler then stores an empty string. For a token on the clipboard: `pbpaste | tr -d '\n' | npx wrangler secret put GITHUB_TOKEN && pbcopy </dev/null`.

Email needs no Email Sending onboarding: `alephco.io` already uses Cloudflare Email Routing, and a Worker's `send_email` binding may always send to a verified Email Routing destination address. `NOTIFY_TO` must be one (it is, as of 2026-12-25).

The Turnstile widget ("minmeychang notes", domain `minmeychang.com`) only works on that domain, so a real post can only be tested on the live site. A copy of `HMAC_KEYS` is in the macOS Keychain: `security find-generic-password -s minmeychang-notes-HMAC_KEYS -w`.

## Rotating HMAC keys

Add a new, higher version to `HMAC_KEYS` (`{"1":"old","2":"new"}`): new links are signed with 2, old links still work. To kill all old links, remove the old version. Review and admin links expire after 30 days either way.

## Getting a fresh admin link

Admin links arrive in new-post emails and last 30 days (a forwarded email is a credential, so they are not longer). If yours has lapsed and no post has arrived, mint one locally from the key, which is read from the environment and never written anywhere:

```
HMAC_KEYS='{"1":"<your key>"}' node worker/notes/scripts/admin-link.mjs [--days N]
```

`--days` sets the lifetime (default 30, maximum 365); choose longer only for a link you will keep to yourself.

It prints `https://notes-api.alephco.io/admin?t=...`. Keep the key out of shell history if you can (for example `read -s HMAC_KEYS; export HMAC_KEYS`).

## Privacy

A post's IP hash is kept only while it is pending (it drives the rate limit) and is cleared the moment the post is approved, rejected or removed. Pending posts are never auto-deleted. Because the hash is cleared on decision, the per-IP rate limit counts only pending posts.

## Cleanup

A daily cron (09:00 UTC) deletes rejected and removed posts older than 30 days, photo first, then the row. A failed photo delete is logged and retried the next day.
