---
title: 'Five traps met while moving the browser checks into Playwright'
date: 2026-11-30
category: test-failures
problem_type: e2e_flakiness_and_false_failures
component: playwright.config.ts / tests/e2e / src/features/numerology/numerology.spec.ts
severity: medium
symptoms:
  - 'config.webServer times out although `npm run preview` works by hand'
  - 'a re-screenshot after a rebuild shows the old page'
  - 'an "is the photo in view" test fails 3 in 20 runs, only with 4 workers'
  - 'toBeInViewport fails on an element that is plainly on screen'
  - 'grantPermissions: Unknown permission: clipboard-write, in WebKit only'
root_cause: 'Each was the test harness, not the site: argument duplication, same-document navigation, fixed waits on smooth scroll, an unreliable viewport check on a tall element, and a WebKit permission gap.'
---

## Context

PRs #75 and #78 replaced three hand-run scripts (`.playwright-mcp/*-check.js`) with 50
Playwright specs, run in Chromium and WebKit on every PR. None of the five problems below
was a bug in the site. Each one would have been easy to "fix" by changing the site,
weakening the test, or adding retries. These are the real causes and fixes.

## 1. `npm run preview -- --port 3170` serves on 4321

The `preview` script already passes `--port 3170`. Passing it again gives Astro two
values, and it quietly falls back to its default, 4321. Playwright waited on 3170 and timed
out after 60s. **Fix:** `webServer.command` is plain `npm run preview`. The config has a
comment saying why.

## 2. Navigating to the same URL with only a new `#hash` doesn't reload

With the MCP browser, `navigate('/numerology/#hand-heading')` after a rebuild changed only
the fragment, so the browser stayed on the old document. Three "fixed" hand drawings looked
identical, and that sent the investigation down the wrong path. **Fix:** reload explicitly,
or go to `about:blank` first. The archive spec does the latter on purpose: a shared link
is a fresh load, not a hash change.

## 3. "Wait until scrolling settles" was flaky under parallel workers

The old script waited 300ms, then until `scrollY` stopped changing for 150ms. Under 4
workers it failed 3 times in 20: the check ran before the smooth scroll had finished. **Not the
fix:** longer sleeps. **Fix:** poll the condition itself, `expect.poll(() => top is within
[-5, innerHeight))`. A first attempt polled only `top >= -5`. That passed before the scroll
even started, and then a second check failed. Both bounds have to be inside the poll.

## 4. `toBeInViewport()` failed on an element that was on screen

On a tall decade `<section>` (about 1,700px), it failed 1 run in 30. A diagnostic logged at
the moment of failure showed `top 503` in an 844px window, plainly visible. A separate
12-run sampling showed that the page always landed with the target 80px from the top
within about a second. So the site was right and the matcher was wrong. **Fix:** the polled
position check in 3. After that, 200 repeated runs passed, and the whole suite passed 3 times
over (150 runs).

## 5. WebKit has no clipboard permissions in Playwright

`context.grantPermissions(['clipboard-read', 'clipboard-write'])` throws in WebKit. **Not the
fix:** skipping the test there. **Fix:** replace `navigator.clipboard` with a recorder and
assert on what the site passed to `writeText`. The site only calls `writeText` (in
`src/layouts/Base.astro`), so this checks the same behavior in both engines. Pointing photo
shares at `/archive#id` still turns it red: 4 failures, 2 languages × 2 engines.

## 6. A computed style read right after a click returns the old value

The Numerology fold's arrow turns with a 0.15s CSS transition. A test that clicked it and then
read `getComputedStyle(summary, '::before').transform` once got the closed rotation back in
Chromium (WebKit happened to pass), because at time zero a transition reports its start value.
**Not the fix:** a fixed wait, or dropping the transition. **Fix:** `expect.poll` on the
computed value until it differs from the closed one.

## 7. Counting links right after a click that navigates

`navigation.spec.ts` walked the reading order by clicking "Previous" and then
counting `a[rel="prev"]` to decide whether to continue. The click returns before
the next page has loaded, so the count sometimes ran during the load, found 0, and
ended the walk early: 6 of 18 runs, once an unrelated top-bar change (2026-12-07)
shifted load timing. Fix: after each click, `waitForURL` to a different path, then
`waitForLoadState('domcontentloaded')`, before reading anything from the page.

## 8. Heavy specs near the 30-second default

The contrast spec hovers every link and button on a page (155 on the archive) and
measures after each hover. The Chinese archive ran 10–24s and timed out twice at
30s (once even run alone). A timing comparison against `main` showed no
regression, just thin headroom. Since `deploy.yml` runs these tests, a random
timeout can block a deploy. Fix: `test.describe.configure({ timeout })` at the top
of the file (90s for contrast, 60s for large text). Confirm it took effect by
printing `test.info().timeout` from a throwaway test, rather than inferring it
from a green run.

## 9. Reusing a class for a new element breaks an old test's locator

**Symptom (2026-12-07, PR #101):** `numerology-pages › "Read your own number" jumps to the reader` went red in both browsers with a strict-mode violation, on a change that did not touch that link.

**Cause:** the test clicked `.numerology-jump`. The new "Read your own number" links after each worked example reused that class for its look, so the locator matched three elements, and Playwright refuses to act on an ambiguous locator.

**Fix:** the old test now targets the top link (`.numerology-jump:not(.numerology-to-reader)`), and the new links carry their own class for their own test. Before giving a new element an existing style class, grep the specs for that class: a style class doubles as a test hook here.

## How each test was shown to fail

Each break was made locally and reverted:
- Removing `minmax(0, 1fr)` from `.numerology-steps` turns `large-text › en numerology` red (scrollWidth 377 at 320px).
- Removing the 7→1 rule in `readNumber` turns two numerology specs red.
- Pointing `photoSharePath()` at `/archive#id` turns four share specs red.

## Rule of thumb

When a browser test is intermittent, first find out what the page actually did: log its
state at the moment of failure, and sample it across runs. Change the site only if that
shows the page is wrong. In every case here it wasn't.
