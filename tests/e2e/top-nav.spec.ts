import { test, expect } from '@playwright/test'
import { setTextScale } from './helpers'

// The top navigation on a phone, tightened for her and her friends (James,
// 2026-12-06): older readers, many reading Chinese, mostly arriving from a
// shared link. Every page stays visible as a button (hiding them behind a menu
// is what went undiscovered before 2026-11), but the bar was 295px tall on a
// 375px phone (378px at 1.6x text on 320px) before the page title. Now one row
// of controls (Share, A−, A+, language) above the page buttons, and the
// rarely used dark-mode switch lives in the footer. Since 2026-12-07 her seal
// starts that row and is the way home; the Home button left the grid
// (James, 2026-12-07) so English fits two rows on a 375px phone.

const LOCALES = [
  // dark / light: the footer toggle names what tapping does (James, 2026-12-07).
  { tag: 'en', P: '', home: 'Home', homeName: 'Min Mey Chang: Home', share: 'Share', dark: 'Switch to dark mode', light: 'Switch to light mode', smaller: 'A−', larger: 'A+', husband: 'Her husband: ', notes: 'Notes' },
  { tag: 'zh', P: '/zh-hant', home: '首頁', homeName: '張馬敏妹：首頁', share: '分享', dark: '切換為深色模式', light: '切換為淺色模式', smaller: '字小', larger: '字大', husband: '夫婿：', notes: '留言' },
] as const

const navHeight = (page: import('@playwright/test').Page) =>
  page.locator('nav').first().evaluate((n) => Math.round(n.getBoundingClientRect().height))

for (const { tag, P, home, homeName, share, dark, light, smaller, larger, husband, notes } of LOCALES) {
  test.describe(tag, () => {
    test('the top bar is short enough to show the page title on the first screen', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 700 })
      await page.goto(P + '/story/')
      expect(await navHeight(page), 'nav height at 375px, normal text').toBeLessThanOrEqual(170)

      await page.setViewportSize({ width: 320, height: 640 })
      await setTextScale(page, 1.6)
      expect(await navHeight(page), 'nav height at 320px, 1.6x text').toBeLessThanOrEqual(310)
    })

    test('the seal, Share, A−, A+ and language sit on one row; at 1.6x on 320px they may wrap but stay on screen', async ({ page }) => {
      const nav = page.locator('nav').first()
      const row = () => [
        nav.locator('a.top-bar-seal'),
        nav.locator('[data-share]'),
        nav.locator('[data-type-scale="down"]'),
        nav.locator('[data-type-scale="up"]'),
        nav.locator('a[hreflang]'),
      ]
      await page.setViewportSize({ width: 375, height: 700 })
      await page.goto(P + '/story/')
      await expect(nav.locator('[data-share]')).toHaveText(share)
      let boxes = await Promise.all(row().map(async (l) => (await l.boundingBox())!))
      for (const b of boxes) {
        expect(Math.abs(b.y + b.height / 2 - (boxes[0].y + boxes[0].height / 2)), 'control wrapped at 375px').toBeLessThanOrEqual(2)
        expect(b.x + b.width).toBeLessThanOrEqual(375)
      }

      // 320px at 1.6x: about 306px of controls for 272px, so the row may wrap
      // (James accepted this, 2026-12-07). Nothing may leave the screen, and
      // the seal stays beside Share.
      await page.setViewportSize({ width: 320, height: 640 })
      await setTextScale(page, 1.6)
      boxes = await Promise.all(row().map(async (l) => (await l.boundingBox())!))
      for (const b of boxes) {
        expect(b.x).toBeGreaterThanOrEqual(0)
        expect(b.x + b.width).toBeLessThanOrEqual(320)
      }
      expect(Math.abs(boxes[0].y + boxes[0].height / 2 - (boxes[1].y + boxes[1].height / 2)), 'seal not beside Share').toBeLessThanOrEqual(2)
    })

    test('every page button is visible at 320px and 1.6x text', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await page.goto(P + '/story/')
      await setTextScale(page, 1.6)
      const links = page.locator('[data-nav-page]')
      await expect(links).toHaveCount(11)
      for (const box of await links.evaluateAll((as) => as.map((a) => a.getBoundingClientRect().toJSON()))) {
        expect(box.width).toBeGreaterThan(0)
        expect(box.left).toBeGreaterThanOrEqual(0)
        expect(box.right).toBeLessThanOrEqual(320)
      }
    })

    test('her seal is the link home; Home is not in the grid', async ({ page }) => {
      await page.goto(P + '/story/')
      const nav = page.locator('nav').first()
      const seal = nav.locator('a.top-bar-seal')
      await expect(seal).toHaveCount(1)
      expect(new URL(await seal.evaluate((a) => (a as HTMLAnchorElement).href)).pathname.replace(/\/$/, '')).toBe(P)
      await expect(seal.locator('img[src="/name-seal.png"]')).toBeVisible()
      await expect(seal).toHaveAccessibleName(homeName)
      expect((await seal.innerText()).trim(), 'no written name beside the seal').toBe('')
      const box = (await seal.boundingBox())!
      expect(box.width).toBeGreaterThanOrEqual(44)
      expect(box.height).toBeGreaterThanOrEqual(44)
      await expect(seal).not.toHaveAttribute('aria-current', 'page')

      await expect(page.locator('.nav-grid a')).toHaveCount(10)
      await expect(page.locator('.nav-grid a', { hasText: new RegExp(`^${home}$`) })).toHaveCount(0)

      await page.goto(P ? P + '/' : '/')
      await expect(page.locator('nav a.top-bar-seal')).toHaveAttribute('aria-current', 'page')
    })

    // James, 2026-12-26: Notes from friends gets its own button, labeled Notes / 留言.
    test('the Notes button is in the menu, labeled in this language, and marked current on the notes page', async ({ page }) => {
      await page.goto(P + '/story/')
      const btn = page.locator('.nav-grid a', { hasText: new RegExp(`^${notes}$`) })
      await expect(btn).toHaveCount(1)
      expect(new URL(await btn.evaluate((a) => (a as HTMLAnchorElement).href)).pathname.replace(/\/$/, '')).toBe(P + '/notes')
      await btn.click()
      await expect(page.locator('.nav-grid a[aria-current="page"]')).toHaveText(notes)
    })

    test('the page buttons fit two rows on common phones', async ({ page }) => {
      const widths = tag === 'en' ? [375, 390] : [360, 375]
      for (const w of widths) {
        await page.setViewportSize({ width: w, height: 700 })
        await page.goto(P + '/story/')
        const rows = await page
          .locator('.nav-grid a')
          .evaluateAll((as) => new Set(as.map((a) => Math.round(a.getBoundingClientRect().top))).size)
        expect(rows, `rows at ${w}px`).toBe(2)
      }
    })

    // James, 2026-12-07: no page button alone on a row. Rows are balanced
    // (text-wrap: balance), so three rows split 3/3/3 and two split 5/4, at
    // every phone width and text size, instead of 4/4/1.
    test('no page button sits alone on a row; rows are balanced', async ({ page }) => {
      for (const w of [320, 360, 375, 390, 414, 430]) {
        for (const scale of [1, 1.3, 1.6]) {
          await page.setViewportSize({ width: w, height: 800 })
          await page.goto(P + '/story/')
          await setTextScale(page, scale)
          const counts = await page.locator('.nav-grid a').evaluateAll((as) => {
            const rows = new Map<number, number>()
            for (const a of as) {
              const top = Math.round(a.getBoundingClientRect().top)
              rows.set(top, (rows.get(top) ?? 0) + 1)
            }
            return [...rows.entries()].sort((x, y) => x[0] - y[0]).map((e) => e[1])
          })
          const where = `${w}px at ${scale}x: ${counts.join('/')}`
          expect(counts.at(-1)!, `lone button, ${where}`).toBeGreaterThanOrEqual(2)
          expect(Math.max(...counts) - Math.min(...counts), `unbalanced, ${where}`).toBeLessThanOrEqual(1)
        }
      }
    })

    // James, 2026-12-07: the buttons stretch to fill each row, so both edges
    // of the menu line up. The buttons grow; the gaps between them stay 6px.
    test('the page buttons stretch to fill each row, edge to edge', async ({ page }) => {
      for (const w of [320, 360, 375, 390, 414, 430]) {
        for (const scale of [1, 1.3, 1.6]) {
          await page.setViewportSize({ width: w, height: 800 })
          await page.goto(P + '/story/')
          await setTextScale(page, scale)
          const problems = () =>
            page.locator('.nav-grid').evaluate((grid) => {
              const g = grid.getBoundingClientRect()
              const rows = new Map<number, DOMRect[]>()
              for (const a of grid.querySelectorAll('a')) {
                const r = a.getBoundingClientRect()
                const top = Math.round(r.top)
                rows.set(top, [...(rows.get(top) ?? []), r])
              }
              const out: string[] = []
              for (const [top, rs] of rows) {
                rs.sort((x, y) => x.left - y.left)
                if (Math.abs(rs[0].left - g.left) > 1) out.push(`row ${top} starts ${Math.round(rs[0].left - g.left)}px in`)
                if (Math.abs(rs.at(-1)!.right - g.right) > 1.5) out.push(`row ${top} ends ${Math.round(g.right - rs.at(-1)!.right)}px short`)
                for (let i = 1; i < rs.length; i++) {
                  const gap = rs[i].left - rs[i - 1].right
                  if (gap > 8) out.push(`row ${top} gap ${Math.round(gap)}px`)
                }
              }
              return out
            })
          await expect.poll(problems, { message: `${w}px at ${scale}x` }).toEqual([])
        }
      }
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

    // Design review, 2026-12-07 (James accepted all items).
    test('phone page buttons are at least 44px tall', async ({ page }) => {
      for (const [w, scale] of [[375, 1], [320, 1.6]] as const) {
        await page.setViewportSize({ width: w, height: 800 })
        await page.goto(P + '/story/')
        await setTextScale(page, scale)
        const heights = await page.locator('.nav-grid a').evaluateAll((as) => as.map((a) => a.getBoundingClientRect().height))
        expect(Math.min(...heights), `${w}px at ${scale}x`).toBeGreaterThanOrEqual(44)
      }
    })

    test('in dark mode every button outline stands out 3:1 from the page', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark' })
      await page.setViewportSize({ width: 390, height: 800 })
      await page.goto(P + '/story/')
      const ratios = await page.evaluate(() => {
        const lum = (c: string) => {
          const [r, g, b] = (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number).map((v) => {
            const x = v / 255
            return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
          })
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        const bg = lum(getComputedStyle(document.documentElement).backgroundColor)
        const sel = '.nav-grid a:not([aria-current]), nav .control-button'
        return [...document.querySelectorAll(sel)].map((el) => {
          const l = lum(getComputedStyle(el).borderTopColor)
          return { el: el.textContent!.trim(), ratio: (Math.max(l, bg) + 0.05) / (Math.min(l, bg) + 0.05) }
        })
      })
      for (const { el, ratio } of ratios) expect(ratio, el).toBeGreaterThanOrEqual(3)
    })

    test('in dark mode the seal sits on a light paper tile; in light mode, no tile', async ({ page }) => {
      const tile = () => page.locator('nav a.top-bar-seal').evaluate((a) => getComputedStyle(a).backgroundColor)
      await page.emulateMedia({ colorScheme: 'dark' })
      await page.goto(P + '/story/')
      const dark = (await tile()).match(/[\d.]+/g)!.map(Number)
      expect(Math.min(...dark.slice(0, 3)), 'dark tile is light').toBeGreaterThan(200)
      await page.emulateMedia({ colorScheme: 'light' })
      await page.goto(P + '/story/')
      expect(await tile()).toBe('rgba(0, 0, 0, 0)')
    })

    test('the text-size buttons read as text size in this language', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 700 })
      await page.goto(P + '/story/')
      await expect(page.locator('nav [data-type-scale="down"]')).toHaveText(smaller)
      await expect(page.locator('nav [data-type-scale="up"]')).toHaveText(larger)
    })

    test('on desktop the menu lines up with the page text column', async ({ page }) => {
      for (const w of [800, 1440]) {
        await page.setViewportSize({ width: w, height: 900 })
        await page.goto(P + '/story/')
        const grid = (await page.locator('.nav-grid').boundingBox())!
        const text = (await page.locator('main h1').boundingBox())!
        expect(Math.abs(grid.x - text.x), `left edge at ${w}px`).toBeLessThanOrEqual(1)
        expect(Math.abs(grid.x + grid.width - (text.x + text.width)), `right edge at ${w}px`).toBeLessThanOrEqual(1)
      }
    })

    test("the footer's family labels use this language's colon", async ({ page }) => {
      await page.goto(P + '/story/')
      const footer = (await page.locator('footer').innerText()).replace(/\s+/g, ' ')
      expect(footer).toContain(husband.trimEnd())
      if (tag === 'zh') expect(footer).not.toMatch(/[夫婿子孫輩]:/)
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
