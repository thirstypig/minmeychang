import { expect, type Locator, type Page } from '@playwright/test'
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

/** Pin the theme the way a returning visitor's stored choice does: TopBar's
 *  inline script reads localStorage 'theme' before first paint. */
export async function setTheme(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((t) => {
    try {
      localStorage.setItem('theme', t)
    } catch {
      /* ignore */
    }
  }, theme)
}

/** Turn transitions off, so a color read right after :hover is the hovered
 *  value, not a transition's start value (playwright-e2e-traps, trap 6). */
export async function freezeTransitions(page: Page) {
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' })
}

/**
 * Every visible element that carries its own text, and whose WCAG contrast
 * against what is actually painted behind it is below AA: 4.5:1, or 3:1 for
 * large text (24px, or 18.66px bold). With `within`, only that element and
 * its descendants are measured (used for a hovered link).
 *
 * The background is found by walking up the ancestors until one is opaque;
 * a translucent layer is composited over the next, and a gradient counts
 * every stop and reports the worst. Text over a photograph (a url()
 * background) cannot be measured from styles and is skipped. Colors are
 * normalized through a canvas, so hex, rgb() and oklch() resolve alike.
 *
 * This exists because a token-level contrast test cannot see which token a
 * component paints on which surface. shengchangmd's sticky call bar put
 * --brand text on a --brand-fill bar: every token pair passed its unit test,
 * and the rendered bar measured 3.06:1 in dark mode (shengchangmd PR #104).
 */
export async function lowContrast(page: Page, within?: Locator): Promise<string[]> {
  const run = (root: Element | null) => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const toRgba = (css: string): number[] => {
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = '#000'
      ctx.fillStyle = css
      ctx.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
      return [r, g, b, a / 255]
    }
    const over = (t: number[], u: number[]) => [0, 1, 2].map((i) => t[i] * t[3] + u[i] * (1 - t[3])).concat(1)
    const lum = (c: number[]) => {
      const [r, g, b] = c.slice(0, 3).map((v) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const ratio = (a: number[], b: number[]) => {
      const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x)
      return (l1 + 0.05) / (l2 + 0.05)
    }
    const stops = (img: string) => img.match(/(?:rgba?|oklch|oklab|lab|lch|hsla?|color)\([^()]*\)|#[0-9a-f]{3,8}\b/gi) ?? []
    const contrast = (el: Element): number | null => {
      const layers: number[][][] = []
      for (let n: Element | null = el; n; n = n.parentElement) {
        const cs = getComputedStyle(n)
        const img = cs.backgroundImage
        if (img && img !== 'none' && /url\(/.test(img)) return null
        if (img && img !== 'none' && /gradient/.test(img)) {
          const cols = stops(img).map(toRgba)
          if (cols.length) {
            layers.push(cols)
            if (cols.every((c) => c[3] === 1)) break
          }
        }
        const bg = toRgba(cs.backgroundColor)
        if (bg[3] > 0) {
          layers.push([bg])
          if (bg[3] === 1) break
        }
      }
      layers.push([[255, 255, 255, 1]])
      let behind = layers[layers.length - 1]
      for (let i = layers.length - 2; i >= 0; i--) behind = layers[i].flatMap((t) => behind.map((u) => over(t, u)))
      const fg = toRgba(getComputedStyle(el).color)
      return Math.min(...behind.map((b) => ratio(over(fg, b), b)))
    }
    const scope = root ? [root, ...root.querySelectorAll('*')] : [...document.querySelectorAll('body *')]
    const failures: string[] = []
    for (const el of scope) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue
      const box = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      if (!box.width || !box.height || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue
      if (el.closest('[hidden], dialog:not([open])')) continue
      const r = contrast(el)
      if (r === null) continue
      const px = parseFloat(cs.fontSize)
      const large = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700)
      if (r < (large ? 3 : 4.5)) {
        const name = el.tagName.toLowerCase() + [...el.classList].slice(0, 2).map((c) => '.' + c).join('')
        failures.push(`${name} "${el.textContent!.trim().slice(0, 30)}" ${r.toFixed(2)}:1 (${cs.color})`)
      }
    }
    return failures
  }
  return within ? within.evaluate(run) : page.evaluate(run, null)
}
