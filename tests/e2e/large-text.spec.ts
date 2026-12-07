import { test, expect, type Page } from '@playwright/test'
import { routes, locales, pagePath, setTextScale, unlock } from './helpers'

// 60s per test, not the default 30s: the hidden Numerology page at 1.6x ran
// 12s alone and timed out at 32s in a full parallel run (2026-12-07). Headroom
// only: nothing it checks changed.
test.describe.configure({ timeout: 60_000 })

// Readers use enlarged text on 320–360px phones. Every page, both languages,
// four phone widths, three text sizes: nothing may scroll sideways. Promoted
// from the gitignored .playwright-mcp/page-overflow-check.js, which caught
// #59 and the numerology reader overflow in #72.

const WIDTHS = [320, 360, 390, 430]
const SCALES = [1, 1.3, 1.6]
const LONG_NUMBER = '(626) 330-5089 8ABC523 1250'

/** null when the page fits; otherwise the page width and the widest leaf. */
function overflow(page: Page) {
  return page.evaluate(() => {
    const sw = document.documentElement.scrollWidth
    if (sw <= innerWidth) return null
    let worst: { right: number; text: string } | null = null
    for (const el of document.querySelectorAll('body *')) {
      const right = el.getBoundingClientRect().left + el.scrollWidth
      if (right > innerWidth + 1 && el.children.length === 0 && (!worst || right > worst.right)) {
        worst = { right: Math.round(right), text: (el.textContent ?? '').trim().slice(0, 40) }
      }
    }
    return { scrollWidth: sw, worst }
  })
}

for (const locale of locales) {
  for (const route of routes) {
    test(`${locale} ${route.id}: no sideways scroll at large text`, async ({ page }) => {
      const failures: string[] = []
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 })
        await page.goto(pagePath(locale, route.id))
        for (const scale of SCALES) {
          await setTextScale(page, scale)
          const r = await overflow(page)
          if (r) failures.push(`${width}px ${scale}x: scrollWidth ${r.scrollWidth}, widest ${JSON.stringify(r.worst)}`)
        }
      }
      expect(failures, failures.join('\n')).toEqual([])
    })
  }
}

// The hidden Numerology page (/numbers, not in routes.ts), unlocked, with a long
// number read and the full cards unfolded.
for (const path of ['/numbers/', '/zh-hant/numbers/']) {
  test(`hidden ${path}: no sideways scroll at large text`, async ({ page }) => {
    const failures: string[] = []
    await unlock(page, path)
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 })
      for (const scale of SCALES) {
        await setTextScale(page, scale)
        await page.locator('#numerology-input').fill(LONG_NUMBER)
        await page.locator('.numerology-reader-button').click()
        await page.locator('.numerology-result details.numerology-full summary').click()
        const r = await overflow(page)
        if (r) failures.push(`${width}px ${scale}x: scrollWidth ${r.scrollWidth}, widest ${JSON.stringify(r.worst)}`)
      }
    }
    expect(failures, failures.join('\n')).toEqual([])
  })
}
