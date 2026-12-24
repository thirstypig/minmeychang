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

const GOOGLE = /google-analytics\.com|googletagmanager\.com/

for (const path of paths) {
  test(`${path}: GA4 ${id ? 'snippet once, silent off the live site' : 'absent'}`, async ({ page }) => {
    const toGoogle: string[] = []
    page.on('request', (r) => GOOGLE.test(r.url()) && toGoogle.push(r.url()))
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    const html = await page.content()
    expect(html.split('googletagmanager.com/gtag/js?id=').length - 1).toBe(id ? 1 : 0)
    if (id) expect(html).toContain(`gtag/js?id=${id}`)
    // localhost is not a production host: nothing may reach Google from tests.
    expect(toGoogle).toEqual([])
    await expect(page.locator('[data-analytics-note]')).toHaveCount(id ? 1 : 0)
  })
}

// The same built page, served as if from the live domain, does load the tag.
for (const path of ['/', '/zh-hant/']) {
  test(`${path} on minmeychang.com: loads gtag.js ${id ? 'for the property' : 'never'}`, async ({ page, baseURL }) => {
    const toGoogle: string[] = []
    await page.route(GOOGLE, (r) => {
      toGoogle.push(r.request().url())
      return r.abort()
    })
    await page.route('https://minmeychang.com/**', async (r) => {
      const local = new URL(new URL(r.request().url()).pathname, baseURL).href
      return r.fulfill({ response: await page.request.fetch(local) })
    })
    await page.goto(`https://minmeychang.com${path}`)
    if (id) await expect.poll(() => toGoogle.some((u) => u.includes(`gtag/js?id=${id}`))).toBe(true)
    else expect(toGoogle).toEqual([])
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
