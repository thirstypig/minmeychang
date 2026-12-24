import { test, expect } from '@playwright/test'
import { locales, pagePath } from '../../../tests/e2e/helpers'
// The data module, not ./index: Playwright cannot load the .astro export.
import { summaries, publishedSummary } from './talk-summaries'

// Talk summaries on the Talks page (2026-12-24). Each one is drafted from a
// local transcript and shows only after James approves it (`reviewedBy`).

const ids = Object.keys(summaries)
const approved = ids.filter((id) => publishedSummary(id))
const drafts = ids.filter((id) => !publishedSummary(id))
const label = { en: 'Key points', 'zh-hant': '重點' } as const

for (const locale of locales) {
  test(`${locale} talks: an approved talk shows its gist and timestamped points`, async ({ page }) => {
    test.skip(approved.length === 0, 'No summary is approved yet; every one is still a draft.')
    await page.goto(pagePath(locale, 'talks'))
    for (const id of approved) {
      const s = summaries[id]!
      const card = page.locator(`[data-video="${id}"]`)
      const block = card.locator('[data-talk-summary]')
      await expect(block).toContainText(locale === 'en' ? s.gist.en : s.gist.zhHant)

      const toggle = block.locator('summary')
      await expect(toggle).toHaveText(label[locale])
      const links = block.locator('a[href*="&t="]')
      await expect(links.first()).toBeHidden()
      await toggle.click()
      await expect(links).toHaveCount(s.points.length)
      for (const [i, p] of s.points.entries()) {
        await expect(links.nth(i)).toBeVisible()
        await expect(links.nth(i)).toHaveAttribute('href', new RegExp(`v=${id}&t=${p.at}s$`))
        await expect(links.nth(i)).toHaveText(/^\d+:\d{2}$/)
      }
    }
  })

  test(`${locale} talks: a talk still in review shows no summary`, async ({ page }) => {
    await page.goto(pagePath(locale, 'talks'))
    for (const id of drafts) {
      await expect(page.locator(`[data-video="${id}"]`)).toHaveCount(1)
      await expect(page.locator(`[data-video="${id}"] [data-talk-summary]`)).toHaveCount(0)
    }
  })
}
