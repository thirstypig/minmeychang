import { test, expect } from '@playwright/test'
import { waitForScrollToSettle } from './helpers'

test.beforeEach(async ({ page }) => page.setViewportSize({ width: 390, height: 844 }))

test('the photo viewer opens, steps through photos and closes', async ({ page }) => {
  await page.goto('/archive/#calligraphy-exhibition')
  const viewer = page.locator('dialog.lightbox')
  await expect(viewer).toBeVisible()
  await expect(page.locator('.lb-caption')).not.toBeEmpty()

  await page.locator('.lb-next').click()
  await expect(page).not.toHaveURL(/#calligraphy-exhibition$/)
  await page.locator('.lb-prev').click()
  await expect(page).toHaveURL(/#calligraphy-exhibition$/)

  await page.locator('.lb-close').click()
  await expect(viewer).toBeHidden()

  await page.goto('about:blank')
  await page.goto('/archive/#calligraphy-exhibition')
  await expect(viewer).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(viewer).toBeHidden()
})

// Photos and sections that moved to their own pages; old links must still
// land on them (categoryPages in src/data/archive.ts).
const MOVED: [string, string][] = [
  ['calligraphy', 'calligraphy'],
  ['calligraphy-red-blazer', 'calligraphy'],
  ['school-founding', 'school'],
  ['chinese-school-1990s', 'school'],
  ['chinese-school', 'school'],
  ['world-journal-commendation', 'school'],
  ['blia-arcadia-chapter-plaque', 'hsi-lai'],
  ['buddhist', 'hsi-lai'],
  ['buddhist-2020s', 'hsi-lai'],
]

for (const P of ['', '/zh-hant']) {
  test(`${P || '/'}: old archive links land on the new page with the photo in view`, async ({ page }) => {
    for (const [id, to] of MOVED) {
      await page.goto('about:blank') // a shared link is a fresh load, not a hash change
      await page.goto(`${P}/archive/#${id}`)
      await page.waitForURL(new RegExp(`${P}/${to}/?#${id}$`))
      await waitForScrollToSettle(page)
      const top = await page.evaluate((i) => document.getElementById(i)?.getBoundingClientRect().top ?? null, id)
      expect(top, `${id} not found on ${to}`).not.toBeNull()
      expect(top!, `${id} not in view`).toBeGreaterThanOrEqual(-5)
      expect(top!, `${id} not in view`).toBeLessThan(844)
    }
  })
}

test('a malformed hash raises no page error', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/archive/#%E0%A4%A')
  await page.waitForTimeout(400)
  expect(errors).toEqual([])
})
