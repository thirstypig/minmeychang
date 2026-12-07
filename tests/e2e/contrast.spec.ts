import { test, expect, type Page } from '@playwright/test'
import { routes, locales, pagePath, setTheme, freezeTransitions, lowContrast, unlock } from './helpers'

// Rendered contrast: every route, both languages, both themes, at rest and
// with each link and button hovered. This checks which token a component
// actually paints on which surface, the one thing a token-level contrast test
// cannot see (shengchangmd PR #104).

// 90s per test, not the default 30s. Each test hovers every link and button on
// a page (155 on the archive) and measures after each hover. Measured
// 2026-12-07: the Chinese archive ran 10–24s in full runs and timed out at
// 30s twice (once even alone, 31s), so a random timeout could block a deploy
// (deploy.yml runs these). Headroom only: nothing it checks changed.
test.describe.configure({ timeout: 90_000 })

async function hoverFailures(page: Page): Promise<string[]> {
  const failures: string[] = []
  const targets = page.locator('a:visible, button:visible')
  const n = await targets.count()
  for (let i = 0; i < n; i++) {
    const target = targets.nth(i)
    try {
      await target.hover({ timeout: 2000 })
    } catch {
      continue // covered or off-screen: a reader cannot hover it either
    }
    for (const f of await lowContrast(page, target)) failures.push(`hover ${f}`)
  }
  return failures
}

for (const theme of ['light', 'dark'] as const) {
  for (const locale of locales) {
    for (const route of routes) {
      test(`${theme} ${locale} ${route.id}: all text meets WCAG AA, at rest and on hover`, async ({ page }) => {
        await setTheme(page, theme)
        await page.goto(pagePath(locale, route.id))
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
        await freezeTransitions(page)
        const failures = [...(await lowContrast(page)), ...(await hoverFailures(page))]
        expect(failures, failures.join('\n')).toEqual([])
      })
    }
  }
}

// The hidden Numerology page (/numbers, not in routes.ts), unlocked, with a
// number read and the full cards unfolded, so the reader's colored cards are
// measured too.
for (const theme of ['light', 'dark'] as const) {
  for (const path of ['/numbers/', '/zh-hant/numbers/']) {
    test(`${theme} hidden ${path}: all text meets WCAG AA, at rest and on hover`, async ({ page }) => {
      await setTheme(page, theme)
      await unlock(page, path)
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await freezeTransitions(page)
      await page.locator('#numerology-input').fill('(626) 330-5089')
      await page.locator('.numerology-reader-button').click()
      await page.locator('.numerology-result details.numerology-full summary').click()
      const failures = [...(await lowContrast(page)), ...(await hoverFailures(page))]
      expect(failures, failures.join('\n')).toEqual([])
    })
  }
}
