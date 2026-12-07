import { test, expect } from '@playwright/test'
import { setTextScale } from './helpers'

// The top navigation on a phone, tightened for her and her friends (James,
// 2026-12-06): older readers, many reading Chinese, mostly arriving from a
// shared link. Every page stays visible as a button (hiding them behind a menu
// is what went undiscovered before 2026-11), but the bar was 295px tall on a
// 375px phone (378px at 1.6x text on 320px) before the page title. Now one row
// of controls (Share, A−, A+, language) above the page buttons, and the
// rarely used dark-mode switch lives in the footer. Since 2026-12-07 her seal
// and name head the bar as the link home, and Home left the page grid.

const LOCALES = [
  { tag: 'en', P: '', home: 'Home', share: 'Share', dark: 'Dark mode', light: 'Light mode' },
  { tag: 'zh', P: '/zh-hant', home: '首頁', share: '分享', dark: '深色模式', light: '淺色模式' },
] as const

const navHeight = (page: import('@playwright/test').Page) =>
  page.locator('nav').first().evaluate((n) => Math.round(n.getBoundingClientRect().height))

for (const { tag, P, home, share, dark, light } of LOCALES) {
  test.describe(tag, () => {
    test('the top bar is short enough to show the page title on the first screen', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 700 })
      await page.goto(P + '/story/')
      expect(await navHeight(page), 'nav height at 375px, normal text').toBeLessThanOrEqual(260)

      await page.setViewportSize({ width: 320, height: 640 })
      await setTextScale(page, 1.6)
      expect(await navHeight(page), 'nav height at 320px, 1.6x text').toBeLessThanOrEqual(310)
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
      const links = page.locator('[data-nav-page]')
      await expect(links).toHaveCount(10)
      for (const box of await links.evaluateAll((as) => as.map((a) => a.getBoundingClientRect().toJSON()))) {
        expect(box.width).toBeGreaterThan(0)
        expect(box.left).toBeGreaterThanOrEqual(0)
        expect(box.right).toBeLessThanOrEqual(320)
      }
    })

    test('her seal and name head the bar as the one link home', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await page.goto(P + '/story/')
      await setTextScale(page, 1.6)
      const nav = page.locator('nav').first()
      const homeHref = P ? P + '/' : '/'
      const name = nav.locator('a.top-bar-name')
      await expect(name).toHaveCount(1)
      expect(new URL(await name.evaluate((a) => (a as HTMLAnchorElement).href)).pathname.replace(/\/$/, '')).toBe(P)
      // The seal is decorative here (alt=""): her name is written beside it,
      // and a labeled seal would have screen readers say it twice.
      await expect(name.locator('img[src="/name-seal.png"][alt=""]')).toBeVisible()
      await expect(name).toContainText('Min Mey Chang')
      await expect(name).toContainText('張馬敏妹')
      const box = (await name.boundingBox())!
      expect(box.height).toBeGreaterThanOrEqual(44)
      expect(box.x + box.width).toBeLessThanOrEqual(320)
      await expect(name).not.toHaveAttribute('aria-current', 'page')

      // Home left the page grid: the name is the way home now.
      await expect(page.locator('.nav-grid a')).toHaveCount(9)
      await expect(page.locator('.nav-grid a', { hasText: new RegExp(`^${home}$`) })).toHaveCount(0)

      await page.goto(homeHref)
      await expect(page.locator('nav a.top-bar-name')).toHaveAttribute('aria-current', 'page')
    })

    test('a button alone on the last row keeps its own size', async ({ page }) => {
      for (const [w, scale] of [[375, 1], [320, 1.6]] as const) {
        await page.setViewportSize({ width: w, height: 700 })
        await page.goto(P + '/story/')
        await setTextScale(page, scale)
        const grid = (await page.locator('.nav-grid').boundingBox())!
        const last = (await page.locator('.nav-grid li:last-child a').boundingBox())!
        expect(last.width, `last button at ${w}px, ${scale}x`).toBeLessThan(grid.width * 0.45)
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
