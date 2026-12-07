import { test, expect } from '@playwright/test'
import { setTextScale } from './helpers'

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

// Design review 2026-11-23: a bare ✕ is easy to miss for the readers this site
// is for, so the viewer's close control says what it does, in both languages.
for (const { P, label } of [
  { P: '', label: 'Close' },
  { P: '/zh-hant', label: '關閉' },
]) {
  test(`${P || '/'}: the photo viewer's close button is labeled and fits a 320px phone at 1.6x text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(`${P}/archive/#calligraphy-exhibition`)
    await setTextScale(page, 1.6)
    const close = page.locator('.lb-close')
    await expect(close).toBeVisible()
    await expect(close).toHaveText(new RegExp(label))
    await expect(close).toHaveAccessibleName(label)

    const box = (await close.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
    expect(box.height).toBeGreaterThanOrEqual(44)
    await expect(page.locator('.lb-img')).toBeVisible()
    const img = (await page.locator('.lb-img').boundingBox())!
    expect(box.y + box.height, 'close button overlaps the photo').toBeLessThanOrEqual(img.y)
  })
}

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
      // Polled, so it waits for the smooth scroll to land. Not toBeInViewport:
      // it failed 1 in 30 runs on a tall decade section whose top was at
      // 503px of an 844px window, i.e. plainly on screen. The fixed settle
      // loop this replaced was flaky too (3 in 20) under four workers.
      await expect
        .poll(
          () =>
            page.evaluate((i) => {
              const el = document.getElementById(i)
              if (!el) return 'missing'
              const top = el.getBoundingClientRect().top
              return top >= -5 && top < innerHeight ? 'in view' : `top ${Math.round(top)}`
            }, id),
          { message: `${id} not in view on ${to}`, timeout: 10_000 },
        )
        .toBe('in view')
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
