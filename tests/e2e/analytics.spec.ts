import { test, expect } from '@playwright/test'
import { routes, locales, pagePath, unlock, PASSPHRASE } from './helpers'
import { GA4_MEASUREMENT_ID, measurementIdOrNull } from '../../src/data/analytics'

// GA4 (James, 2026-12-23). While the ID is the placeholder, no page may load
// Google's tag or show the notice; once it is real, every page must do both,
// exactly once. The Numerology tests hold either way: what a visitor types is
// never sent to any host, in a URL or a request body.

const id = measurementIdOrNull(GA4_MEASUREMENT_ID)
// Every listed page in both languages, plus the unlinked Numerology page.
const paths = [
  ...locales.flatMap((locale) => routes.map((r) => pagePath(locale, r.id))),
  '/numbers/',
  '/zh-hant/numbers/',
]

for (const path of paths) {
  test(`${path}: GA4 tag and notice ${id ? 'present once' : 'absent'}`, async ({ page }) => {
    await page.route(/google-analytics\.com|googletagmanager\.com/, (r) => r.abort())
    await page.goto(path)
    const tags = page.locator('script[src*="googletagmanager.com/gtag/js"]')
    await expect(tags).toHaveCount(id ? 1 : 0)
    if (id) await expect(tags).toHaveAttribute('src', new RegExp(`id=${id}$`))
    await expect(page.locator('[data-analytics-note]')).toHaveCount(id ? 1 : 0)
  })
}

// Digits that appear nowhere else on the page, so a match can only be a leak.
const TYPED = '86419'

for (const path of ['/numbers/', '/zh-hant/numbers/']) {
  test(`${path}: the passphrase and a typed number are never sent anywhere`, async ({ page }) => {
    const sent: string[] = []
    page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''}`))
    // Google's endpoints answer nothing, so the test never reaches Google, but
    // the request (and what it carried) is still recorded above.
    await page.route(/google-analytics\.com|googletagmanager\.com/, (r) => r.abort())

    await unlock(page, path)
    await page.locator('#numerology-input').fill(TYPED)
    await page.locator('.numerology-reader-button').click()
    await expect(page.locator('.numerology-result')).toBeVisible()
    await page.waitForLoadState('networkidle')

    expect(page.url()).not.toContain(TYPED)
    const leaks = sent.filter((s) => s.includes(TYPED) || s.includes(PASSPHRASE))
    expect(leaks).toEqual([])
  })
}
