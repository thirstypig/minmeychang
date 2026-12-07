import { test, expect } from '@playwright/test'
import { stubShare, sharedData, setTextScale } from './helpers'

// Promoted from .playwright-mcp/share-check.js. Share buttons send
// /photo/<id>/, never /<page>#<id>: messaging apps drop the #… part, and
// every preview would fall back to the generic site card (CLAUDE.md).

const LOCALES = [
  { tag: 'en', P: '', PRE: 'Min Mey Chang: ', copied: 'Link copied' },
  { tag: 'zh', P: '/zh-hant', PRE: '張馬敏妹：', copied: '已複製連結' },
] as const

for (const { tag, P, PRE, copied } of LOCALES) {
  test.describe(tag, () => {
    test.beforeEach(async ({ page }) => page.setViewportSize({ width: 390, height: 844 }))

    test('the top share button sends the page link and no text', async ({ page }) => {
      await page.goto(P + '/story/')
      await stubShare(page)
      await expect(page.locator('footer [data-share]')).toHaveCount(0)
      const top = page.locator('nav [data-share]')
      await expect(top).toHaveCount(1)
      expect((await top.boundingBox())!.y).toBeLessThan(100)
      await top.click()
      const d = await sharedData(page)
      expect(d?.url).toMatch(new RegExp(`${P}/story/?$`))
      expect(d && 'text' in d).toBe(false)
    })

    // Design review 2026-11-23: capped at 16px like the other header controls
    // (.control-button), so the top row still fits a 320px phone at 1.6x.
    test('"Share this page" is capped at 16px text, like the header controls', async ({ page }) => {
      await page.goto(P + '/story/')
      await setTextScale(page, 1.6)
      const px = (sel: string) =>
        page.locator(sel).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
      const share = await px('nav [data-share]')
      expect(share).toBeLessThanOrEqual(16)
      expect(share).toBe(await px('nav [data-type-scale="down"]'))
    })

    test('a photo shares its /photo/ page and her name with the caption', async ({ page }) => {
      await page.goto(P + '/calligraphy/')
      await stubShare(page)
      const caption = (await page.locator('#calligraphy-costume-party figcaption p').nth(1).textContent())!.trim()
      await page.locator('#calligraphy-costume-party [data-share]').click()
      const d = await sharedData(page)
      expect(d?.url).toMatch(new RegExp(`${P}/photo/calligraphy-costume-party/$`))
      expect(d?.text).toBe(PRE + caption)
      const names = await page
        .locator('.archive-page-item [data-share]')
        .evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') || b.textContent!.trim()))
      expect(new Set(names).size, JSON.stringify(names)).toBe(names.length)
    })

    // Records what the site writes instead of reading the real clipboard:
    // Playwright's WebKit has no clipboard permissions, and this checks the
    // same thing in both engines.
    test('without the share sheet, only the link is copied', async ({ page }) => {
      await page.goto(P + '/calligraphy/')
      await page.evaluate(() => {
        delete (Navigator.prototype as { share?: unknown }).share
        delete (navigator as { share?: unknown }).share
        const w = window as unknown as { __copied: string | null }
        w.__copied = null
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: { writeText: (t: string) => ((w.__copied = t), Promise.resolve()) },
        })
      })
      await page.locator('#calligraphy [data-share]').click()
      await expect(page.locator('#calligraphy [data-share-label]')).toHaveText(copied)
      const copiedText = await page.evaluate(() => (window as unknown as { __copied: string | null }).__copied)
      expect(copiedText).toMatch(new RegExp(`${P}/photo/calligraphy/$`))
    })

    test("the photo viewer's share follows Next", async ({ page }) => {
      await page.goto(P + '/archive/#calligraphy-exhibition')
      await expect(page.locator('dialog.lightbox')).toBeVisible()
      await stubShare(page)
      const lbCaption = (await page.locator('.lb-caption').textContent())!.trim()
      await page.locator('dialog.lightbox [data-share]').click()
      let d = await sharedData(page)
      expect(d?.text).toBe(PRE + lbCaption)
      expect(d?.url).toMatch(new RegExp(`${P}/photo/calligraphy-exhibition/$`))
      await page.locator('dialog.lightbox .lb-next').click()
      await expect(page).not.toHaveURL(/#calligraphy-exhibition$/)
      const nextId = page.url().split('#')[1]!
      await page.locator('dialog.lightbox [data-share]').click()
      d = await sharedData(page)
      expect(d?.url).toMatch(new RegExp(`${P}/photo/${nextId}/$`))
    })

    for (const [id, home] of [
      ['calligraphy-exhibition', 'archive'],
      ['school-founding', 'school'],
      ['chinese-new-year-2025', 'hsi-lai'],
    ] as const) {
      test(`/photo/${id}/ has its own preview image and forwards to ${home}`, async ({ page, request }) => {
        const html = await (await request.get(`${P}/photo/${id}/`)).text()
        expect(html).toMatch(/og:image" content="[^"]+\/archive\/[^"]+\.jpg"/)
        expect(html).not.toContain('/og.png')
        await page.goto(`${P}/photo/${id}/`)
        await page.waitForURL(new RegExp(`${P}/${home}/?#${id}$`))
      })
    }
  })
}
