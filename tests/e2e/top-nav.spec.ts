import { test, expect } from '@playwright/test'
import { setTextScale } from './helpers'

// The top navigation on a phone, tightened for her and her friends (James,
// 2026-12-06): older readers, many reading Chinese, mostly arriving from a
// shared link. Every page stays visible as a button (hiding them behind a menu
// is what went undiscovered before 2026-11), but the bar was 295px tall on a
// 375px phone (378px at 1.6x text on 320px) before the page title. Now one row
// of controls (Share, A−, A+, language) above the page buttons, and the
// rarely used dark-mode switch lives in the footer.

const LOCALES = [
  { tag: 'en', P: '', share: 'Share', dark: 'Dark mode', light: 'Light mode' },
  { tag: 'zh', P: '/zh-hant', share: '分享', dark: '深色模式', light: '淺色模式' },
] as const

const navHeight = (page: import('@playwright/test').Page) =>
  page.locator('nav').first().evaluate((n) => Math.round(n.getBoundingClientRect().height))

for (const { tag, P, share, dark, light } of LOCALES) {
  test.describe(tag, () => {
    test('the top bar is short enough to show the page title on the first screen', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 700 })
      await page.goto(P + '/story/')
      expect(await navHeight(page), 'nav height at 375px, normal text').toBeLessThanOrEqual(220)

      await page.setViewportSize({ width: 320, height: 640 })
      await setTextScale(page, 1.6)
      expect(await navHeight(page), 'nav height at 320px, 1.6x text').toBeLessThanOrEqual(300)
    })

    test('Share, A−, A+ and the language button sit on one row at 320px and 1.6x text', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await page.goto(P + '/story/')
      await setTextScale(page, 1.6)
      const nav = page.locator('nav').first()
      const shareButton = nav.locator('[data-share]')
      await expect(shareButton).toHaveText(share)
      const row = [
        shareButton,
        nav.locator('[data-type-scale="down"]'),
        nav.locator('[data-type-scale="up"]'),
        nav.locator('a[hreflang]'),
      ]
      const boxes = await Promise.all(row.map(async (l) => (await l.boundingBox())!))
      for (const b of boxes) {
        expect(Math.abs(b.y - boxes[0].y), 'control wrapped to another line').toBeLessThanOrEqual(2)
        expect(b.x).toBeGreaterThanOrEqual(0)
        expect(b.x + b.width).toBeLessThanOrEqual(320)
      }
    })

    test('every page button is visible at 320px and 1.6x text', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await page.goto(P + '/story/')
      await setTextScale(page, 1.6)
      const links = page.locator('.nav-grid a')
      await expect(links).toHaveCount(10)
      for (const box of await links.evaluateAll((as) => as.map((a) => a.getBoundingClientRect().toJSON()))) {
        expect(box.width).toBeGreaterThan(0)
        expect(box.left).toBeGreaterThanOrEqual(0)
        expect(box.right).toBeLessThanOrEqual(320)
      }
    })

    test('dark mode is switched from the footer, with a visible label, and the choice sticks', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' })
      await page.goto(P + '/story/')
      await expect(page.locator('nav [data-theme-toggle]')).toHaveCount(0)
      const toggle = page.locator('footer [data-theme-toggle]')
      await expect(toggle).toHaveCount(1)
      await expect(toggle).toHaveText(new RegExp(dark))

      await toggle.click()
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
      await expect(toggle).toHaveText(new RegExp(light))

      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
      await expect(page.locator('footer [data-theme-toggle]')).toHaveText(new RegExp(light))
    })
  })
}
