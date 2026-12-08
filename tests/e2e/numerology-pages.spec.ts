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
    // The top link; the same style also follows each worked example (2026-12-07).
    await page.locator('.numerology-jump:not(.numerology-to-reader)').click()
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

// Second design pass (2026-11-30): the items James picked from the full review.
test.describe('numerology design pass 2', () => {
  // Measures a 0 against an 8 in the element's own font stack, after the
  // digit-only font face (if any) has loaded. Old-style figures give ~0.65.
  const zeroToEight = (el: Element) =>
    (async () => {
      const cs = getComputedStyle(el)
      const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      await document.fonts.load(font, '08')
      const ctx = document.createElement('canvas').getContext('2d')!
      ctx.font = font
      const [zero, eight] = ['0', '8'].map((d) => ctx.measureText(d).actualBoundingBoxAscent)
      return zero! / eight!
    })()

  test('digits inside sentences use lining figures, on both pages', async ({ page }) => {
    await page.goto('/numerology/')
    const customs = page.locator('.numerology-customs-list li > span:not(.numerology-customs-digit)').first()
    expect(await customs.evaluate(zeroToEight), 'public customs text').toBeGreaterThan(0.9)
    await unlock(page)
    const prose = page.locator('.numerology-example > p.leading-relaxed').first()
    expect(await prose.evaluate(zeroToEight), 'worked-example text').toBeGreaterThan(0.9)
  })

  test('"Every digit in full" shows an arrow that turns when opened', async ({ page }) => {
    await unlock(page)
    const summary = page.locator('.numerology-full > summary').first()
    const closed = await summary.evaluate((el) => {
      const b = getComputedStyle(el, '::before')
      return { content: b.content, width: parseFloat(b.width), transform: b.transform }
    })
    expect(closed.content).not.toBe('none')
    expect(closed.width).toBeGreaterThan(4)
    await summary.click()
    // The arrow turns with a short transition, so poll rather than read once.
    await expect
      .poll(() => summary.evaluate((el) => getComputedStyle(el, '::before').transform))
      .not.toBe(closed.transform)
  })

  test('"Side by side" sits with the summary, before the fold', async ({ page }) => {
    await unlock(page)
    const before = (scope: string) =>
      page.locator(scope).evaluate((root) => {
        const pairs = root.querySelector('.numerology-pairs')
        const fold = root.querySelector('.numerology-full')
        return !!pairs && !!fold && !!(pairs.compareDocumentPosition(fold) & Node.DOCUMENT_POSITION_FOLLOWING)
      })
    expect(await before('.numerology-example >> nth=0')).toBe(true)
    await page.locator('#numerology-input').fill('336')
    await page.locator('.numerology-reader-button').click()
    expect(await before('.numerology-result')).toBe(true)
  })

  test('a leading 0 is skipped: 0912345678 reads from the 9', async ({ page }) => {
    await unlock(page)
    await page.locator('#numerology-input').fill('0912345678')
    await page.locator('.numerology-reader-button').click()
    const digits = page.locator('.numerology-result .numerology-summary-digit')
    await expect(digits).toHaveCount(9)
    await expect(digits.first()).toHaveText('9')
    await expect(page.locator('.numerology-result .numerology-summary li').first()).toContainText('Happiness and joy')
  })

  test('the public page: source links are easy to tap, and both lower sections are divided alike', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/numerology/')
    const boxes = await page.locator('.numerology-customs-list li').first().locator('.numerology-source').evaluateAll((els) =>
      els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect),
    )
    expect(boxes.length).toBeGreaterThan(1)
    for (const b of boxes) expect(b.height, 'source link height').toBeGreaterThanOrEqual(24)
    for (let i = 1; i < boxes.length; i++) {
      const [a, b] = [boxes[i - 1]!, boxes[i]!]
      if (Math.abs(a.top - b.top) < 4) expect(b.left - a.right, 'gap between source links').toBeGreaterThanOrEqual(8)
    }
    const border = (id: string) =>
      page.locator(`section:has(> h2#${id})`).evaluate((s) => getComputedStyle(s).borderTopWidth)
    expect(await border('customs-heading')).toBe('1px')
    expect(await border('numerology-links')).toBe('1px')
  })

  test('the gate puts the cursor in the box, and hides the error once you retype', async ({ page }) => {
    await page.goto('/numbers/')
    await expect(page.locator('#gate-input')).toBeFocused()
    await page.locator('#gate-input').fill('wrong')
    await page.locator('.gate-button').click()
    await expect(page.locator('.gate-error')).toBeVisible()
    await page.locator('#gate-input').press('J')
    await expect(page.locator('.gate-error')).toBeHidden()
  })

  test('the hand markers are at least 44px on a 375px phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await unlock(page)
    const sizes = await page.locator('.hand-marker circle').evaluateAll((els) =>
      els.map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)),
    )
    expect(sizes.length).toBeGreaterThan(0)
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(44)
  })
})
