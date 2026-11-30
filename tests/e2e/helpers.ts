import { expect, type Page } from '@playwright/test'
import { routes, routePath, type RouteId } from '../../src/i18n/routes'
import { locales, type Locale } from '../../src/i18n/ui'

export { routes, routePath, locales, type Locale, type RouteId }

/** The text-size control's variable. 1 is normal; the site allows 0.9–1.6. */
export async function setTextScale(page: Page, scale: number) {
  await page.evaluate((s) => document.documentElement.style.setProperty('--type-scale', String(s)), scale)
}

/** Replace the Web Share API with a recorder; read it back with sharedData(). */
export async function stubShare(page: Page) {
  await page.evaluate(() => {
    ;(window as unknown as { __shared: unknown }).__shared = null
    navigator.share = (d?: ShareData) => {
      ;(window as unknown as { __shared: unknown }).__shared = d
      return Promise.resolve()
    }
    navigator.canShare = () => true
  })
}

export async function sharedData(page: Page) {
  return page.evaluate(() => (window as unknown as { __shared: ShareData | null }).__shared)
}

/** Trailing slash, as GitHub Pages and astro preview serve directories. */
export const pagePath = (locale: Locale, id: RouteId) => {
  const p = routePath(locale, id)
  return p.endsWith('/') ? p : `${p}/`
}

/** The hidden Numerology page's passphrase. A soft gate only: see
 *  src/features/numerology/Gate.astro. */
export const PASSPHRASE = 'Jimmy'

/** Open the hidden Numerology page and get past its passphrase screen. */
export async function unlock(page: Page, path = '/numbers/') {
  await page.goto(path)
  await page.locator('#gate-input').fill(PASSPHRASE)
  await page.locator('.gate-button').click()
  await expect(page.locator('.numerology')).toBeVisible()
}
