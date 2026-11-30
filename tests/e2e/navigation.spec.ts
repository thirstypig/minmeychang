import { test, expect } from '@playwright/test'
import { routes, locales, pagePath, setTextScale } from './helpers'
import { readingOrder } from '../../src/i18n/routes'

const strip = (url: string) => new URL(url).pathname.replace(/\/$/, '') || '/'
const norm = (p: string) => p.replace(/\/$/, '') || '/'

for (const locale of locales) {
  test(`${locale}: the menu lists every page and marks the current one`, async ({ page }) => {
    for (const route of routes) {
      await page.goto(pagePath(locale, route.id))
      const links = page.locator('.nav-grid a')
      await expect(links).toHaveCount(routes.length)
      const current = page.locator('.nav-grid a[aria-current="page"]')
      await expect(current).toHaveCount(1)
      expect(norm((await current.getAttribute('href'))!)).toBe(norm(pagePath(locale, route.id)))
    }
  })

  test(`${locale}: next and previous walk the whole reading order`, async ({ page }) => {
    const expected = readingOrder.map((r) => norm(pagePath(locale, r.id)))
    await page.goto(pagePath(locale, readingOrder[0]!.id))
    const forward = [strip(page.url())]
    while ((await page.locator('a[rel="next"]').count()) > 0) {
      await page.locator('a[rel="next"]').click()
      forward.push(strip(page.url()))
      expect(forward.length, 'next links loop').toBeLessThanOrEqual(expected.length)
    }
    expect(forward).toEqual(expected)

    const backward = [strip(page.url())]
    while ((await page.locator('a[rel="prev"]').count()) > 0) {
      await page.locator('a[rel="prev"]').click()
      backward.push(strip(page.url()))
      expect(backward.length, 'previous links loop').toBeLessThanOrEqual(expected.length)
    }
    expect(backward).toEqual([...expected].reverse())
  })
}

test('the language link goes to the same page in the other language and back', async ({ page }) => {
  for (const route of routes) {
    await page.goto(pagePath('en', route.id))
    await page.locator('nav a[hreflang]').click()
    expect(strip(page.url())).toBe(norm(pagePath('zh-hant', route.id)))
    await page.locator('nav a[hreflang]').click()
    expect(strip(page.url())).toBe(norm(pagePath('en', route.id)))
  }
})

// Promoted from .playwright-mcp/toprow-check.js: the share and language
// buttons stay on screen and apart at every width and text size.
test('the top row fits at every width and text size', async ({ page }) => {
  const failures: string[] = []
  for (const width of [320, 360, 390, 414, 430, 640, 1024]) {
    for (const path of ['/calligraphy/', '/zh-hant/calligraphy/', '/archive/']) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      for (const scale of [0.9, 1, 1.3, 1.6]) {
        await setTextScale(page, scale)
        const r = await page.evaluate(() => {
          const nav = document.querySelector('nav')!
          const row = nav.querySelector('div > div')!
          const lr = nav.querySelector('a[hreflang]')!.getBoundingClientRect()
          const sr = nav.querySelector('[data-share]')!.getBoundingClientRect()
          return {
            pageScroll: document.documentElement.scrollWidth > innerWidth,
            rowOverflow: row.scrollWidth > row.clientWidth + 1,
            langOff: lr.right > innerWidth || lr.left < 0,
            shareOff: sr.left < 0 || sr.right > innerWidth,
            overlap: !(sr.right <= lr.left || sr.bottom <= lr.top || sr.top >= lr.bottom),
          }
        })
        const bad = Object.entries(r).filter(([, v]) => v).map(([k]) => k)
        if (bad.length) failures.push(`${width}px ${scale}x ${path}: ${bad.join(', ')}`)
      }
    }
  }
  expect(failures, failures.join('\n')).toEqual([])
})
