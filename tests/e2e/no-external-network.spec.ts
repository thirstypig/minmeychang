import { test, expect } from '@playwright/test'

// playwright.config.ts sends every non-local request to a dead proxy, so a page-only test (large-text,
// contrast, ...) that loads /notes can never reach the real notes API or Turnstile. A spec that needs
// them mocks them with page.route(), which is answered before the proxy is consulted.
const probe = (page: import('@playwright/test').Page, url: string) =>
  page.evaluate(
    (u) =>
      fetch(u, { mode: 'no-cors' }).then(
        () => 'reached',
        () => 'blocked',
      ),
    url,
  )

test('requests to the notes API, Turnstile and any other outside host are blocked unless a test routes them', async ({
  page,
}) => {
  await page.goto('/notes/')
  for (const url of [
    'https://notes-api.alephco.io/posts',
    'https://challenges.cloudflare.com/turnstile/v0/api.js',
    'https://example.com/',
  ]) {
    expect(await probe(page, url), url).toBe('blocked')
  }
})

test("a test's own page.route still wins over the block", async ({ page }) => {
  await page.route('https://notes-api.alephco.io/posts', (r) =>
    r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: '[]' }),
  )
  await page.goto('/notes/')
  expect(await probe(page, 'https://notes-api.alephco.io/posts')).toBe('reached')
})
