import type { Page } from '@playwright/test'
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

/** The site smooth-scrolls to a fragment, and a long page takes ~1.5s. Wait
 *  until scrollY stops changing instead of sleeping a fixed time. */
export async function waitForScrollToSettle(page: Page) {
  await page.waitForTimeout(300)
  for (let last = -1, i = 0; i < 30; i++) {
    const y = await page.evaluate(() => scrollY)
    if (y === last) return
    last = y
    await page.waitForTimeout(150)
  }
}

/** Trailing slash, as GitHub Pages and astro preview serve directories. */
export const pagePath = (locale: Locale, id: RouteId) => {
  const p = routePath(locale, id)
  return p.endsWith('/') ? p : `${p}/`
}
