import { test, expect } from '@playwright/test'
import { routes, locales, pagePath } from '../../../tests/e2e/helpers'
// The data module, not ./index: Playwright cannot load the .astro export.
import { TURNSTILE_SITE_KEY } from './notes-data'
import { getTranslation } from '../../i18n/ui'

const tr = (locale: (typeof locales)[number], key: Parameters<typeof getTranslation>[1]) =>
  getTranslation(locale, key)

for (const locale of locales) {
  test(`${locale} notes: heading, invitation, form labels and privacy line`, async ({ page }) => {
    await page.goto(pagePath(locale, 'notes'))
    await expect(page.locator('h1')).toHaveText(tr(locale, 'notesTitle'))
    await expect(page.locator('main')).toContainText(tr(locale, 'notesInvite'))
    const form = page.locator('[data-notes-form]')
    await expect(form).toContainText(tr(locale, 'notesFormHeading'))
    for (const [field, key] of [
      ['name', 'notesName'],
      ['relation', 'notesRelation'],
      ['message', 'notesMessage'],
      ['photo', 'notesPhoto'],
      ['consent', 'notesConsent'],
      ['removal', 'notesRemoval'],
    ] as const) {
      await expect(form.getByLabel(tr(locale, key), { exact: true })).toHaveAttribute('name', field)
    }
    await expect(form.locator('input[name="photo"]')).toHaveAttribute('accept', 'image/*')
    await expect(form.locator('input[name="consent"]')).toHaveAttribute('value', 'yes')
    await expect(form.locator('input[name="consent"]')).toHaveAttribute('required', '')
    await expect(form.locator('input[name="removal"]')).toHaveAttribute('value', 'yes')
    const trap = form.locator('input[name="website"]')
    await expect(trap).toHaveAttribute('tabindex', '-1')
    await expect(trap).toHaveAttribute('autocomplete', 'off')
    await expect(form.locator('[data-turnstile]')).toHaveCount(1)
    await expect(form.getByRole('button', { name: tr(locale, 'notesSend') })).toBeVisible()
    await expect(page.locator('main')).toContainText(tr(locale, 'notesPrivacy'))
  })

  test(`${locale} notes: an empty list shows the empty line and no article`, async ({ page }) => {
    await page.goto(pagePath(locale, 'notes'))
    await expect(page.locator('[data-notes-list]')).toContainText(tr(locale, 'notesEmpty'))
    await expect(page.locator('[data-notes-list] article')).toHaveCount(0)
  })

  test(`${locale}: the home page links to the notes page`, async ({ page }) => {
    await page.goto(pagePath(locale, 'home'))
    await expect(page.locator('main a[href$="/notes/"], main a[href$="/notes"]').first()).toHaveText(
      tr(locale, 'notesHomeLink'),
    )
  })

  test(`${locale}: every page's footer links to the notes page`, async ({ page }) => {
    for (const route of routes) {
      await page.goto(pagePath(locale, route.id))
      const link = page.locator('footer a[data-notes-link]')
      await expect(link, route.id).toHaveText(tr(locale, 'notesTitle'))
      await expect(link, route.id).toHaveAttribute('href', new RegExp(`${locale === 'en' ? '' : '/zh-hant'}/notes/?$`))
    }
  })

  test(`${locale}: the top menu still has nine page buttons`, async ({ page }) => {
    await page.goto(pagePath(locale, 'notes'))
    await expect(page.locator('.nav-grid [data-nav-page]')).toHaveCount(9)
    await expect(page.locator('.nav-grid a[href*="notes"]')).toHaveCount(0)
  })
}

test('with JavaScript disabled the page renders and no request goes to notes-api', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  const hits: string[] = []
  page.on('request', (r) => {
    if (/notes-api|challenges\.cloudflare/.test(r.url())) hits.push(r.url())
  })
  await page.goto(pagePath('en', 'notes'))
  await expect(page.locator('h1')).toHaveText('Notes from friends')
  await expect(page.locator('[data-notes-list]')).toContainText('No notes yet')
  expect(hits).toEqual([])
  expect(TURNSTILE_SITE_KEY.length).toBeGreaterThan(0)
  await context.close()
})
