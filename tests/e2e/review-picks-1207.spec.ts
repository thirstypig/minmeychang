import { test, expect, type Page } from '@playwright/test'
import { unlock, PASSPHRASE } from './helpers'

// James's picks from the 2026-12-07 design review (built 2026-12-24).
// Wording picks (2, 4, 8) are pinned in numerology.test.ts; these check what
// only a browser can: layout, focus and rendered styles.

const LOCALES = [
  { tag: 'en', home: '/', numbers: '/numbers/', as: '(as 1)' },
  { tag: 'zh', home: '/zh-hant/', numbers: '/zh-hant/numbers/', as: '（同 1）' },
] as const

async function read(page: Page, number: string) {
  await page.locator('#numerology-input').fill(number)
  await page.locator('.numerology-reader-button').click()
  return page.locator('.numerology-result')
}

test.beforeEach(async ({ page }) => page.setViewportSize({ width: 390, height: 844 }))

for (const { tag, home, numbers, as } of LOCALES) {
  test.describe(`review picks 2026-12-07 (${tag})`, () => {
    test('(1) a 7 read as 1 is tagged in "At a glance", in the example and the reader', async ({ page }) => {
      await unlock(page, numbers)
      // 33700: the third digit is a 7 that is not the first digit.
      const exampleRow = page.locator('#example-plate .numerology-summary li').nth(2)
      await expect(exampleRow).toContainText(as)
      const result = await read(page, '33700')
      const readerRow = result.locator('.numerology-summary li').nth(2)
      await expect(readerRow).toContainText(as)
      // Digits that read as themselves carry no tag.
      await expect(result.locator('.numerology-summary li').nth(0)).not.toContainText(as.slice(0, 3))
    })

    test('(3) each social label in the footer stays on one line', async ({ page }) => {
      await page.goto(home)
      const links = page.locator('[data-socials] a')
      expect(await links.count()).toBeGreaterThan(0)
      const lines = await links.evaluateAll((els) =>
        els.map((a) => {
          // Distinct line tops among the link's text boxes.
          const tops = new Set([...a.getClientRects()].map((r) => Math.round(r.top)))
          return { text: a.textContent?.trim(), lines: tops.size }
        }),
      )
      for (const l of lines) expect(l.lines, l.text).toBe(1)
    })

    test('(4) the footer heading has room above it', async ({ page }) => {
      await page.goto(home)
      const marginTop = await page
        .locator('[data-socials]')
        .evaluate((el) => parseFloat(getComputedStyle(el).marginTop))
      expect(marginTop).toBeGreaterThanOrEqual(16)
    })

    test('(5) the reader plate has the same inner frame as the example plate', async ({ page }) => {
      await unlock(page, numbers)
      const result = await read(page, '33700')
      const shadow = (sel: ReturnType<Page['locator']>) => sel.evaluate((el) => getComputedStyle(el).boxShadow)
      const example = await shadow(page.locator('.numerology-number--plate').first())
      expect(example).not.toBe('none')
      expect(await shadow(result.locator('.numerology-number'))).toBe(example)
    })

    test('(6) unlocking by keyboard focuses the first heading, not the jump button', async ({ page }) => {
      await page.goto(numbers)
      await page.locator('#gate-input').fill(PASSPHRASE)
      await page.keyboard.press('Enter')
      await expect(page.locator('.numerology')).toBeVisible()
      await expect(page.locator('.gate-content h2').first()).toBeFocused()
      const jump = page.locator('.numerology-jump').first()
      await expect(jump).not.toBeFocused()
      const bg = await jump.evaluate((el) => getComputedStyle(el).backgroundColor)
      expect(bg).toBe('rgba(0, 0, 0, 0)')
    })

    test('(7) the (7) (8) (9) on the hand are readable and fit their circles', async ({ page }) => {
      await unlock(page, numbers)
      const subs = page.locator('.hand-sub')
      expect(await subs.count()).toBe(3)
      for (const sub of await subs.all()) {
        const size = await sub.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
        expect(size).toBeGreaterThanOrEqual(15)
        const fits = await sub.evaluate((el) => {
          const circle = el.parentElement!.querySelector('circle')!.getBoundingClientRect()
          const t = el.getBoundingClientRect()
          return t.left >= circle.left && t.right <= circle.right && t.top >= circle.top && t.bottom <= circle.bottom
        })
        expect(fits).toBe(true)
      }
    })
  })
}
