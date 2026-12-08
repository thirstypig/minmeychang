import { test, expect } from '@playwright/test'
import { routes, locales, pagePath } from './helpers'

// Her social accounts live in the footer of every page (James, 2026-12-07),
// instead of a list at the bottom of the Archive that few readers reached.
// The family YouTube channel is linked by James's consent the same day.
// The URLs are spelled out here, not imported from media.ts, so a typo in the
// data cannot pass by agreeing with itself.

const ACCOUNTS = [
  'https://www.facebook.com/minmey.chang',
  'https://www.instagram.com/minmeychang/',
  'https://www.youtube.com/@minmeychang',
  'https://www.youtube.com/@minmeychang9273',
]

const social = (page: import('@playwright/test').Page) =>
  page.locator('[data-socials] a')

for (const locale of locales) {
  for (const { id } of routes) {
    test(`${locale} ${id}: the footer links her four accounts, once each`, async ({ page }) => {
      await page.goto(pagePath(locale, id))
      const links = social(page)
      await expect(links).toHaveCount(ACCOUNTS.length)
      expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(ACCOUNTS)
      for (const rel of await links.evaluateAll((as) => as.map((a) => a.getAttribute('rel') ?? ''))) {
        expect(rel.split(' ')).toContain('me')
      }
      await expect(page.locator('footer [data-socials]')).toHaveCount(1)

      // Each account appears once on the page: the Archive's old list is gone.
      for (const url of ACCOUNTS) {
        await expect(page.locator(`a[href="${url}"]`), url).toHaveCount(1)
      }
    })
  }

  test(`${locale}: search-engine data names the same four accounts`, async ({ page }) => {
    await page.goto(pagePath(locale, 'home'))
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((ss) => ss.map((s) => JSON.parse(s.textContent ?? '{}')))
    const person = blocks.flatMap((b) => (Array.isArray(b['@graph']) ? b['@graph'] : [b])).find((b) => b['@type'] === 'Person')
    expect(person?.sameAs).toEqual(ACCOUNTS)
  })
}
