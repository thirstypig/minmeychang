import { test, expect } from '@playwright/test'
import { unlock, PASSPHRASE } from './helpers'

// Numerology is split in two (2026-11-30, James's decision):
// - /numerology is the public reference page: what her number reading is, her
//   view that it has to be talked through in person, its background, links.
//   It carries NONE of the method.
// - /numbers holds the full method and the reader, behind a passphrase. It is
//   a soft gate, not secrecy (the repo is public): what these tests guard is
//   that nothing points a visitor or a search engine at it.

const HIDDEN = ['/numbers/', '/zh-hant/numbers/']
const PUBLIC = ['/numerology/', '/zh-hant/numerology/']

test.describe('hidden page stays hidden', () => {
  for (const path of HIDDEN) {
    test(`${path} is noindex`, async ({ request }) => {
      const html = await (await request.get(path)).text()
      expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"/)
      expect(html).not.toMatch(/content="index, follow/)
    })
  }

  test('the sitemap and robots.txt never mention /numbers', async ({ request }) => {
    const index = await (await request.get('/sitemap-index.xml')).text()
    const maps = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname)
    expect(maps.length).toBeGreaterThan(0)
    for (const map of maps) {
      const xml = await (await request.get(map)).text()
      expect(xml).toContain('/numerology') // positive control: the sitemap is the real one
      expect(xml).not.toMatch(/\/numbers\b/)
    }
    // Listing it in robots.txt would advertise the address to anyone who looks.
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).not.toMatch(/numbers/)
  })

  test('no public page links to /numbers', async ({ request }) => {
    const index = await (await request.get('/sitemap-index.xml')).text()
    const pages: string[] = []
    for (const m of index.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const xml = await (await request.get(new URL(m[1]!).pathname)).text()
      for (const p of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) pages.push(new URL(p[1]!).pathname)
    }
    expect(pages.length).toBeGreaterThan(15)
    for (const path of pages) {
      const html = await (await request.get(path)).text()
      expect(html, `${path} links to the hidden page`).not.toMatch(/href="[^"]*\/numbers\/?["#]/)
    }
  })
})

test.describe('public Numerology page', () => {
  for (const path of PUBLIC) {
    test(`${path} carries none of the method`, async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('#numerology-input')).toHaveCount(0)
      await expect(page.locator('.hand-marker')).toHaveCount(0)
      await expect(page.locator('.numerology-card')).toHaveCount(0)
      // Her method's own lines are checked in
      // src/features/numerology/numerology.spec.ts, which can read the data.
    })

    test(`${path} has every section`, async ({ page }) => {
      await page.goto(path)
      for (const id of ['numerology-about', 'numerology-philosophy', 'numerology-history', 'customs-heading', 'numerology-links']) {
        await expect(page.locator(`#${id}`), `missing #${id}`).toHaveCount(1)
      }
      // Her Talks page is one of the links, in the page's own language.
      const talks = path.startsWith('/zh-hant') ? '/zh-hant/talks' : '/talks'
      await expect(page.locator(`section:has(> h2#numerology-links) a[href^="${talks}"]`).first()).toBeVisible()
    })
  }

  test('every link on the public page is either internal and live, or https', async ({ page, request }) => {
    for (const path of PUBLIC) {
      await page.goto(path)
      const hrefs = await page.locator('main a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!))
      expect(hrefs.length).toBeGreaterThan(5)
      for (const href of hrefs) {
        if (href.startsWith('#')) continue
        if (href.startsWith('/')) {
          expect((await request.get(href)).status(), `${path} → ${href}`).toBe(200)
        } else {
          expect(href, `${path} has a non-https link`).toMatch(/^https:\/\//)
        }
      }
    }
  })
})

test.describe('passphrase gate', () => {
  test('the method is hidden until the passphrase is given', async ({ page }) => {
    await page.goto('/numbers/')
    await expect(page.locator('#gate-input')).toBeVisible()
    await expect(page.locator('.numerology')).toBeHidden()

    await page.locator('#gate-input').fill('jim')
    await page.locator('.gate-button').click()
    await expect(page.locator('.gate-error')).toBeVisible()
    await expect(page.locator('.numerology')).toBeHidden()

    await page.locator('#gate-input').fill(PASSPHRASE)
    await page.locator('.gate-button').click()
    await expect(page.locator('.numerology')).toBeVisible()
    await expect(page.locator('#gate-input')).toBeHidden()
  })

  test('the Chinese page opens with the same passphrase, and stays open on reload', async ({ page }) => {
    await unlock(page, '/zh-hant/numbers/')
    await page.reload()
    await expect(page.locator('.numerology')).toBeVisible()
  })
})

test.describe('hidden page design fixes', () => {
  test.beforeEach(async ({ page }) => page.setViewportSize({ width: 390, height: 844 }))

  test('"Read your own number" jumps to the reader', async ({ page }) => {
    await unlock(page)
    await page.locator('.numerology-jump').click()
    await expect
      .poll(() => page.locator('#numerology-input').evaluate((el) => {
        const r = el.getBoundingClientRect()
        return r.top >= 0 && r.bottom <= innerHeight
      }))
      .toBe(true)
  })

  test('a reading opens with a summary, and the full cards are folded away', async ({ page }) => {
    await unlock(page)
    await page.locator('#numerology-input').fill('1405')
    await page.locator('.numerology-reader-button').click()
    const result = page.locator('.numerology-result')
    const summary = result.locator('.numerology-summary li')
    await expect(summary).toHaveCount(4)
    await expect(summary.nth(0)).toContainText('1')
    await expect(summary.nth(0)).toContainText('A starting point')
    await expect(summary.nth(2)).toContainText('Multiplies the 4 before it')
    await expect(result.locator('details.numerology-full')).not.toHaveAttribute('open')
    await expect(result.locator('.numerology-step').first()).toBeHidden()
    await result.locator('details.numerology-full summary').click()
    await expect(result.locator('.numerology-step').first()).toBeVisible()
    // The worked examples get the same summary.
    await expect(page.locator('#example-address .numerology-summary li')).toHaveCount(4)
  })

  test('digits use lining figures, so 0 is as tall as 8', async ({ page }) => {
    await unlock(page)
    await page.locator('#numerology-input').fill('1405')
    await page.locator('.numerology-reader-button').click()
    for (const selector of ['.numerology-number', '.numerology-summary-digit', '#numerology-input']) {
      const [zero, eight] = await page.locator(selector).first().evaluate((el) => {
        const ctx = document.createElement('canvas').getContext('2d')!
        const cs = getComputedStyle(el)
        ctx.font = `${cs.fontSize} ${cs.fontFamily}`
        return ['0', '8'].map((d) => ctx.measureText(d).actualBoundingBoxAscent)
      })
      expect(zero / eight, `${selector}: 0 is shorter than 8 (old-style figures)`).toBeGreaterThan(0.9)
    }
  })
})
