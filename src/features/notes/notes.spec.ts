import { test, expect } from '@playwright/test'
import { routes, locales, pagePath, setTextScale, setTheme, freezeTransitions, lowContrast } from '../../../tests/e2e/helpers'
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

  // James, 2026-12-26: Notes joined the top menu (ten buttons), labeled with the short nav label.
  test(`${locale}: the top menu has ten page buttons, one of them Notes`, async ({ page }) => {
    await page.goto(pagePath(locale, 'notes'))
    await expect(page.locator('.nav-grid [data-nav-page]')).toHaveCount(10)
    const btn = page.locator('.nav-grid a[href*="notes"]')
    await expect(btn).toHaveCount(1)
    await expect(btn).toHaveText(tr(locale, 'navNotes'))
    await expect(btn).toHaveAttribute('aria-current', 'page')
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

// ---------------------------------------------------------------------------
// The page script (Task 5). Every request to the notes server and to Turnstile
// is mocked: no test reaches the real Worker or Cloudflare.

import type { Page, Request } from '@playwright/test'
import type { PublicPost } from './notes-data'

import { GA4_MEASUREMENT_ID, measurementIdOrNull } from '../../data/analytics'
const GA_ID = measurementIdOrNull(GA4_MEASUREMENT_ID)
const API = 'https://notes-api.alephco.io'
const CORS = { 'access-control-allow-origin': '*' }
const TURNSTILE_STUB = `window.turnstile = {
  render(el, o) {
    const i = document.createElement('input');
    i.type = 'hidden'; i.name = 'cf-turnstile-response'; i.value = 'test-token';
    el.appendChild(i);
    if (o && o.callback) o.callback('test-token');
    return 'w1';
  },
  reset() { window.__turnstileResets = (window.__turnstileResets || 0) + 1; },
};`

const mk = (over: Partial<PublicPost> = {}): PublicPost => ({
  id: 'p1',
  created: '2026-12-20T10:00:00.000Z',
  name: 'Ada',
  relation: 'Former student',
  message: 'She taught me to read.',
  lang: 'en',
  photoUrl: null,
  reply: null,
  ...over,
})

type Mocks = {
  posts?: PublicPost[] | unknown
  getStatus?: number
  postStatus?: number
  postBody?: unknown
  postDelayMs?: number
}

/** Mocks the notes server and Turnstile; returns the POST requests seen and the
 *  Turnstile script requests seen. */
async function mockNotes(page: Page, m: Mocks = {}) {
  const posted: Request[] = []
  const turnstileHits: string[] = []
  await page.route(`${API}/posts`, async (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      posted.push(req)
      if (m.postDelayMs) await new Promise((r) => setTimeout(r, m.postDelayMs))
      const status = m.postStatus ?? 201
      await route.fulfill({
        status,
        headers: CORS,
        contentType: 'application/json',
        body: JSON.stringify(m.postBody ?? (status === 201 ? { ok: true } : { ok: false, errors: ['server'] })),
      })
      return
    }
    await route.fulfill({
      status: m.getStatus ?? 200,
      headers: CORS,
      contentType: 'application/json',
      body: JSON.stringify(m.posts ?? []),
    })
  })
  await page.route(/challenges\.cloudflare\.com/, async (route) => {
    turnstileHits.push(route.request().url())
    await route.fulfill({ status: 200, contentType: 'text/javascript', body: TURNSTILE_STUB })
  })
  return { posted, turnstileHits }
}

const raw = (r: Request) => (r.postDataBuffer() ?? Buffer.alloc(0)).toString('latin1')

async function pngBuffer(page: Page, w: number, h: number, noisy = false): Promise<Buffer> {
  const b64 = await page.evaluate(
    ([w, h, noisy]) => {
      const c = document.createElement('canvas')
      c.width = w as number
      c.height = h as number
      const g = c.getContext('2d')!
      if (noisy) {
        const img = g.createImageData(c.width, c.height)
        for (let i = 0; i < img.data.length; i++) img.data[i] = i % 4 === 3 ? 255 : Math.floor(Math.random() * 256)
        g.putImageData(img, 0, 0)
      } else {
        g.fillStyle = '#c33'
        g.fillRect(0, 0, c.width, c.height)
      }
      return c.toDataURL('image/png').split(',')[1]!
    },
    [w, h, noisy] as const,
  )
  return Buffer.from(b64, 'base64')
}

/** Records what the page's fetch sends as `photo` (type, size, first bytes,
 *  decoded size). Playwright's WebKit does not expose file bytes in the
 *  request body, so this reads the Blob inside the page instead. */
async function watchPhoto(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __photo?: unknown; __photoCalls: number }
    w.__photoCalls = 0
    const real = window.fetch.bind(window)
    window.fetch = async (input, init) => {
      const body = init?.body
      if (body instanceof FormData) {
        w.__photoCalls++
        const f = body.get('photo')
        if (f instanceof Blob) {
          const head = new Uint8Array(await f.slice(0, 2).arrayBuffer())
          const bmp = await createImageBitmap(f)
          w.__photo = {
            type: f.type,
            size: f.size,
            name: (f as File).name,
            head: [head[0], head[1]],
            width: bmp.width,
            height: bmp.height,
          }
        }
      }
      return real(input, init)
    }
  })
}
type SentPhoto = { type: string; size: number; name: string; head: number[]; width: number; height: number }
const sentPhoto = (page: Page) => page.evaluate(() => (window as unknown as { __photo?: SentPhoto }).__photo)

async function openRemoval(page: Page) {
  await page.locator('[data-notes-removal] > summary').click()
}

async function fillForm(page: Page, o: { name?: string; message?: string; consent?: boolean } = {}) {
  await page.locator('#notes-name').fill(o.name ?? 'Grace')
  await page.locator('#notes-relation').fill('Neighbor')
  await page.locator('#notes-message').fill(o.message ?? 'Hello Min Mey')
  if (o.consent !== false) await page.locator('#notes-consent').check()
  await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveCount(1)
}

const send = (page: Page) => page.locator('.notes-send')

test.describe('the page script (English)', () => {
  test('refresh shows approved posts newest first with name, relationship, date, text, lang and photo', async ({ page }) => {
    await mockNotes(page, {
      posts: [
        mk({ id: 'b', name: 'Bao', relation: '', message: '謝謝您', lang: 'zh-Hant', created: '2026-12-22T10:00:00.000Z', photoUrl: `${API}/photo/b` }),
        mk({ id: 'a', name: 'Ada' }),
      ],
    })
    await page.goto(pagePath('en', 'notes'))
    const notes = page.locator('[data-notes-list] article.note')
    await expect(notes).toHaveCount(2)
    await expect(notes.nth(0)).toHaveAttribute('data-note', 'b')
    await expect(notes.nth(0)).toHaveAttribute('lang', 'zh-Hant')
    await expect(notes.nth(0).locator('.note-name')).toHaveText('Bao')
    await expect(notes.nth(0).locator('.note-message')).toHaveText('謝謝您')
    await expect(notes.nth(0).locator('time')).toHaveText('December 22, 2026')
    await expect(notes.nth(0).locator('img.note-photo')).toHaveAttribute('src', `${API}/photo/b`)
    await expect(notes.nth(0).locator('img.note-photo')).toHaveAttribute('alt', "Bao's photo")
    await expect(notes.nth(0).locator('img.note-photo')).toHaveAttribute('loading', 'lazy')
    await expect(notes.nth(0).locator('img.note-photo')).toHaveAttribute('referrerpolicy', 'no-referrer')
    await expect(notes.nth(1)).toHaveAttribute('data-note', 'a')
    await expect(notes.nth(1).locator('.note-meta')).toContainText('Former student')
    await expect(notes.nth(1).locator('.note-meta')).toContainText('December 20, 2026')
    await expect(page.locator('[data-notes-empty]')).toHaveCount(0)
  })

  test('a refreshed photo opens larger in a new tab through a link around the image', async ({ page }) => {
    await mockNotes(page, { posts: [mk({ id: 'b', name: 'Bao', photoUrl: `${API}/photo/b` })] })
    await page.goto(pagePath('en', 'notes'))
    const link = page.locator('[data-notes-list] a.note-photo-link')
    await expect(link).toHaveAttribute('href', `${API}/photo/b`)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(link.locator('img.note-photo')).toHaveAttribute('alt', "Bao's photo")
    await expect(link.getByRole('img', { name: "Bao's photo" })).toBeVisible()
  })

  test('one malformed post is dropped and the others still show', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', (m) => m.type() === 'warning' && warnings.push(m.text()))
    await mockNotes(page, {
      posts: [mk({ id: 'good', name: 'Good' }), { id: 'bad', photoUrl: 'javascript:alert(1)' }],
    })
    await page.goto(pagePath('en', 'notes'))
    await expect(page.locator('[data-notes-list] article')).toHaveCount(1)
    await expect(page.locator('[data-notes-list] article')).toHaveAttribute('data-note', 'good')
    await expect.poll(() => warnings.some((w) => /dropped 1 malformed post/.test(w))).toBe(true)
  })

  test('refreshed posts render markup as text', async ({ page }) => {
    const evil = '<script>window.__pwn=1</script><img src=x onerror="window.__pwn=2">'
    await mockNotes(page, { posts: [mk({ name: '<b>Eve</b>', relation: '<i>x</i>', message: evil })] })
    await page.goto(pagePath('en', 'notes'))
    await expect(page.locator('.note-message')).toHaveText(evil)
    await expect(page.locator('.note-name')).toHaveText('<b>Eve</b>')
    await expect(page.locator('[data-notes-list] b, [data-notes-list] i, [data-notes-list] script')).toHaveCount(0)
    await expect(page.locator('.note-message img')).toHaveCount(0)
    expect(await page.evaluate(() => (window as unknown as { __pwn?: number }).__pwn)).toBeUndefined()
  })

  test('long unbroken note wraps at 320px and 1.6x text', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await mockNotes(page, { posts: [mk({ message: 'https://example.com/' + 'a'.repeat(300) })] })
    await page.goto(pagePath('en', 'notes'))
    await expect(page.locator('.note')).toHaveCount(1)
    await setTextScale(page, 1.6)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))
      .toBe(true)
  })

  test('a post absent from GET /posts never shows', async ({ page }) => {
    await mockNotes(page, { posts: [] })
    const asked = page.waitForRequest(`${API}/posts`)
    await page.goto(pagePath('en', 'notes'))
    await asked
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-notes-list]')).toContainText('No notes yet')
    await expect(page.locator('[data-notes-list] article')).toHaveCount(0)
  })

  test('an invalid or failed refresh leaves the page as built', async ({ page }) => {
    await mockNotes(page, { posts: [{ id: 'x', photoUrl: 'javascript:alert(1)' }] })
    const asked = page.waitForRequest(`${API}/posts`)
    await page.goto(pagePath('en', 'notes'))
    await asked
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-notes-list]')).toContainText('No notes yet')
    await page.unroute(`${API}/posts`)
    await mockNotes(page, { getStatus: 500 })
    const askedAgain = page.waitForRequest(`${API}/posts`)
    await page.reload()
    await askedAgain
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-notes-list]')).toContainText('No notes yet')
  })

  test('filling the form posts every field and the photo as image/jpeg, then shows the thank-you', async ({ page }) => {
    const { posted } = await mockNotes(page)
    await watchPhoto(page)
    await page.goto(pagePath('en', 'notes'))
    const png = await pngBuffer(page, 400, 300)
    await fillForm(page, { name: 'Grace', message: 'Hello Min Mey' })
    await page.locator('#notes-photo').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: png })
    await send(page).click()
    await expect.poll(() => posted.length).toBe(1)
    const body = raw(posted[0]!)
    expect(posted[0]!.url()).toBe(`${API}/posts`)
    expect(posted[0]!.headers()['content-type']).toMatch(/^multipart\/form-data/)
    for (const [k, v] of [
      ['name', 'Grace'],
      ['relation', 'Neighbor'],
      ['message', 'Hello Min Mey'],
      ['consent', 'yes'],
      ['website', ''],
      ['cf-turnstile-response', 'test-token'],
    ]) {
      expect(body, k).toMatch(new RegExp(`name="${k}"\\r\\n\\r\\n${v}\\r\\n`))
    }
    expect(body).not.toContain('name="removal"')
    expect(body).toMatch(/name="photo"; filename="photo\.jpg"\r\nContent-Type: image\/jpeg/i)
    const photo = (await sentPhoto(page))!
    expect(photo.type).toBe('image/jpeg')
    expect(photo.size).toBeLessThanOrEqual(2_000_000)
    expect(photo.head).toEqual([0xff, 0xd8])
    await expect(page.locator('[data-notes-status]')).toHaveText(tr('en', 'notesThanks'))
    await expect(page.locator('[data-notes-status]')).toHaveAttribute('role', 'status')
    await expect(page.locator('#notes-name')).toHaveValue('')
  })

  test('without a photo the photo field is not sent', async ({ page }) => {
    const { posted } = await mockNotes(page)
    await page.goto(pagePath('en', 'notes'))
    await fillForm(page)
    await openRemoval(page)
    await page.locator('#notes-removal').check()
    await send(page).click()
    await expect.poll(() => posted.length).toBe(1)
    expect(raw(posted[0]!)).not.toContain('name="photo"')
    expect(await sentPhoto(page)).toBeUndefined()
    expect(raw(posted[0]!)).toMatch(/name="removal"\r\n\r\nyes\r\n/)
  })

  test('a large PNG becomes a JPEG under 2 MB with longest side 1600', async ({ page }) => {
    const { posted } = await mockNotes(page)
    await watchPhoto(page)
    await page.goto(pagePath('en', 'notes'))
    const png = await pngBuffer(page, 3200, 2400, true)
    await fillForm(page)
    await page.locator('#notes-photo').setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: png })
    await send(page).click()
    await expect.poll(() => posted.length, { timeout: 30_000 }).toBe(1)
    const photo = (await sentPhoto(page))!
    expect(photo.type).toBe('image/jpeg')
    expect(photo.name).toBe('photo.jpg')
    expect(photo.size).toBeLessThanOrEqual(2_000_000)
    expect({ w: photo.width, h: photo.height }).toEqual({ w: 1600, h: 1200 })
  })

  test('missing name, missing note or unticked consent sends nothing and marks the field', async ({ page }) => {
    const { posted } = await mockNotes(page)
    await page.goto(pagePath('en', 'notes'))
    await send(page).click()
    for (const id of ['notes-name', 'notes-message', 'notes-consent']) {
      const el = page.locator(`#${id}`)
      await expect(el).toHaveAttribute('aria-invalid', 'true')
      const msgId = await el.getAttribute('aria-describedby')
      expect(msgId, id).toBeTruthy()
      await expect(page.locator(`[id="${msgId}"]`)).toHaveText(tr('en', 'notesMissing'))
    }
    await expect(page.locator('#notes-name')).toBeFocused()
    // Fixing one clears just that one.
    await page.locator('#notes-name').fill('Grace')
    await send(page).click()
    await expect(page.locator('#notes-name')).not.toHaveAttribute('aria-invalid', 'true')
    await expect(page.locator('#notes-message')).toBeFocused()
    expect(posted).toHaveLength(0)
  })

  test('the removal box stays tucked away until the visitor opens it, and closes again after sending', async ({ page }) => {
    const { posted } = await mockNotes(page)
    await page.goto(pagePath('en', 'notes'))
    const toggle = page.locator('[data-notes-removal] > summary')
    await expect(toggle).toBeVisible()
    await expect(toggle).toHaveText(tr('en', 'notesRemovalToggle'))
    await expect(page.locator('#notes-removal')).toBeHidden()
    // The consent box is no longer directly followed by another tick box.
    const next = await page.locator('#notes-consent').evaluate((el) => el.closest('p')!.nextElementSibling?.tagName)
    expect(next).toBe('DETAILS')
    await toggle.click()
    await expect(page.locator('#notes-removal')).toBeVisible()
    await fillForm(page)
    await page.locator('#notes-removal').check()
    await send(page).click()
    await expect.poll(() => posted.length).toBe(1)
    await expect(page.locator('#notes-removal')).toBeHidden()
    await expect(page.locator('#notes-removal')).not.toBeChecked()
  })

  test('a removal request needs no consent box, and a normal note still does', async ({ page }) => {
    const { posted } = await mockNotes(page)
    await page.goto(pagePath('en', 'notes'))
    await fillForm(page, { consent: false })
    await send(page).click()
    await expect(page.locator('#notes-consent')).toHaveAttribute('aria-invalid', 'true')
    expect(posted).toHaveLength(0)
    await openRemoval(page)
    await page.locator('#notes-removal').check()
    await send(page).click()
    await expect.poll(() => posted.length).toBe(1)
    expect(raw(posted[0]!)).toMatch(/name="removal"\r\n\r\nyes\r\n/)
    expect(raw(posted[0]!)).not.toContain('name="consent"')
    await expect(page.locator('[data-notes-status]')).toHaveText(tr('en', 'notesThanks'))
  })

  test('a too-long note from the server shows the too-long message, not the generic one', async ({ page }) => {
    await mockNotes(page, { postStatus: 400, postBody: { ok: false, errors: ['message-long'] } })
    await page.goto(pagePath('en', 'notes'))
    await fillForm(page)
    await send(page).click()
    const message = page.locator('#notes-message')
    await expect(message).toHaveAttribute('aria-invalid', 'true')
    const msgId = await message.getAttribute('aria-describedby')
    await expect(page.locator(`[id="${msgId}"]`)).toHaveText(tr('en', 'notesTooLong'))
    await expect(message).toBeFocused()
  })

  test('an undecodable photo is refused and nothing is sent', async ({ page }) => {
    const { posted } = await mockNotes(page)
    await page.goto(pagePath('en', 'notes'))
    await fillForm(page)
    await page
      .locator('#notes-photo')
      .setInputFiles({ name: 'x.heic', mimeType: 'image/heic', buffer: Buffer.from('not an image at all') })
    await send(page).click()
    await expect(page.locator('[data-notes-photo-error]')).toHaveText(tr('en', 'notesPhotoRefused'))
    await expect(page.locator('#notes-photo')).toBeFocused()
    await expect(page.locator('[data-notes-status]')).toHaveText(tr('en', 'notesPhotoRefused'))
    expect(posted).toHaveLength(0)
    await expect(send(page)).toBeEnabled()
  })

  test('double tap sends one post', async ({ page }) => {
    const { posted } = await mockNotes(page, { postDelayMs: 400 })
    await page.goto(pagePath('en', 'notes'))
    await fillForm(page)
    await send(page).dblclick()
    await expect(page.locator('[data-notes-status]')).toHaveText(tr('en', 'notesThanks'))
    expect(posted).toHaveLength(1)
  })

  test('server error keeps the note and shows the error', async ({ page }) => {
    const { posted } = await mockNotes(page, { postStatus: 500 })
    await page.goto(pagePath('en', 'notes'))
    await fillForm(page, { name: 'Grace', message: 'Do not lose me' })
    await send(page).click()
    await expect(page.locator('[data-notes-status]')).toHaveText(tr('en', 'notesError'))
    await expect(page.locator('#notes-message')).toHaveValue('Do not lose me')
    await expect(page.locator('#notes-name')).toHaveValue('Grace')
    await expect(page.locator('#notes-consent')).toBeChecked()
    await expect(send(page)).toBeEnabled()
    expect(posted).toHaveLength(1)
  })

  test('a network failure keeps the note and shows the error', async ({ page }) => {
    await mockNotes(page)
    await page.unroute(`${API}/posts`)
    await page.route(`${API}/posts`, (r) =>
      r.request().method() === 'POST'
        ? r.abort()
        : r.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: '[]' }),
    )
    await page.goto(pagePath('en', 'notes'))
    await fillForm(page, { message: 'still here' })
    await send(page).click()
    await expect(page.locator('[data-notes-status]')).toHaveText(tr('en', 'notesError'))
    await expect(page.locator('#notes-message')).toHaveValue('still here')
  })

  test('a 400 for the photo shows the photo message; a 400 for a field marks it', async ({ page }) => {
    await mockNotes(page, { postStatus: 400, postBody: { ok: false, errors: ['photo'] } })
    await page.goto(pagePath('en', 'notes'))
    await fillForm(page)
    await send(page).click()
    await expect(page.locator('[data-notes-photo-error]')).toHaveText(tr('en', 'notesPhotoRefused'))
    await page.unroute(`${API}/posts`)
    await mockNotes(page, { postStatus: 400, postBody: { ok: false, errors: ['name'] } })
    await send(page).click()
    await expect(page.locator('#notes-name')).toHaveAttribute('aria-invalid', 'true')
    // Both failed sends used up a token, so Turnstile was reset each time.
    expect(await page.evaluate(() => (window as unknown as { __turnstileResets?: number }).__turnstileResets)).toBe(2)
  })

  test('Turnstile loads only after the form is focused, and a reset follows a send', async ({ page }) => {
    const { turnstileHits, posted } = await mockNotes(page)
    await page.goto(pagePath('en', 'notes'))
    await page.waitForLoadState('networkidle')
    expect(turnstileHits).toEqual([])
    await page.locator('#notes-name').focus()
    await expect.poll(() => turnstileHits.length).toBe(1)
    expect(turnstileHits[0]).toContain('/turnstile/v0/api.js')
    await page.locator('#notes-message').focus()
    await fillForm(page)
    await send(page).click()
    await expect.poll(() => posted.length).toBe(1)
    await expect(page.locator('[data-notes-status]')).toHaveText(tr('en', 'notesThanks'))
    expect(turnstileHits).toHaveLength(1)
    expect(await page.evaluate(() => (window as unknown as { __turnstileResets?: number }).__turnstileResets)).toBe(1)
  })

  test('nothing typed reaches Google', async ({ page, baseURL }) => {
    test.skip(!GA_ID, 'no GA4 id configured: gtag never loads, so there is nothing to leak to')
    await mockNotes(page)
    const toGoogle: string[] = []
    await page.route(/google-analytics\.com|googletagmanager\.com/, (r) => {
      toGoogle.push(r.request().url() + ' ' + (r.request().postData() ?? ''))
      return r.abort()
    })
    // Served as the live domain, so the analytics tag really loads.
    await page.route('https://minmeychang.com/**', async (r) => {
      const local = new URL(new URL(r.request().url()).pathname, baseURL).href
      return r.fulfill({ response: await page.request.fetch(local) })
    })
    await page.goto('https://minmeychang.com/notes/')
    await expect.poll(() => toGoogle.some((u) => u.includes('gtag/js'))).toBe(true)
    const secret = 'zebra-unique-7731'
    await fillForm(page, { name: secret, message: secret })
    await send(page).click()
    await expect(page.locator('[data-notes-status]')).toHaveText(tr('en', 'notesThanks'))
    await page.waitForLoadState('networkidle')
    expect(toGoogle.filter((s) => s.includes(secret))).toEqual([])
  })
})

test('zh-hant notes: the too-long message is Chinese', async ({ page }) => {
  await mockNotes(page, { postStatus: 400, postBody: { ok: false, errors: ['message-long'] } })
  await page.goto(pagePath('zh-hant', 'notes'))
  await page.locator('#notes-name').fill('小明')
  await page.locator('#notes-message').fill('謝謝')
  await page.locator('#notes-consent').check()
  await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveCount(1)
  await page.locator('.notes-send').click()
  await expect(page.locator('[data-error-for="notes-message"]')).toHaveText(tr('zh-hant', 'notesTooLong'))
})

test('zh-hant notes: refreshed dates and photo alt are localized, and missing-field text is Chinese', async ({ page }) => {
  await mockNotes(page, { posts: [mk({ photoUrl: `${API}/photo/a` })] })
  await page.goto(pagePath('zh-hant', 'notes'))
  await expect(page.locator('.note time')).toHaveText('2026年12月20日')
  await expect(page.locator('.note-photo')).toHaveAttribute('alt', `Ada${tr('zh-hant', 'notesPhotoAlt')}`)
  await page.locator('.notes-send').click()
  await expect(page.locator('#notes-name')).toHaveAttribute('aria-invalid', 'true')
  const id = await page.locator('#notes-name').getAttribute('aria-describedby')
  await expect(page.locator(`[id="${id}"]`)).toHaveText(tr('zh-hant', 'notesMissing'))
})

const REPLY = { message: 'Thank you for the kind note.\nCome and visit.', at: '2026-12-23T08:00:00.000Z', lang: 'en' as const }

for (const locale of locales) {
  test(`${locale} notes: a reply shows inside its note with the label and date; markup in it is text`, async ({ page }) => {
    const evil = '<script>window.__pwn=1</script><img src=x onerror="window.__pwn=2">'
    await mockNotes(page, {
      posts: [mk({ id: 'a', reply: REPLY }), mk({ id: 'b', created: '2026-12-19T10:00:00.000Z', reply: { message: evil, at: REPLY.at, lang: 'en' } }), mk({ id: 'c', created: '2026-12-18T10:00:00.000Z' })],
    })
    await page.goto(pagePath(locale, 'notes'))
    const notes = page.locator('[data-notes-list] article.note')
    await expect(notes).toHaveCount(3)
    const reply = notes.nth(0).locator('[data-note-reply]')
    await expect(reply).toHaveCount(1)
    await expect(reply.locator('.note-reply-label')).toContainText(locale === 'en' ? 'Reply from the family' : '家人的回覆')
    await expect(reply.locator('time')).toHaveText(locale === 'en' ? 'December 23, 2026' : '2026年12月23日')
    await expect(reply.locator('.note-reply-message')).toHaveText(REPLY.message)
    await expect(reply.locator('.note-reply-message')).toHaveCSS('white-space', 'pre-line')
    await expect(notes.nth(1).locator('.note-reply-message')).toHaveText(evil)
    await expect(page.locator('[data-note-reply] script, [data-note-reply] img')).toHaveCount(0)
    expect(await page.evaluate(() => (window as unknown as { __pwn?: number }).__pwn)).toBeUndefined()
    await expect(notes.nth(2).locator('[data-note-reply]')).toHaveCount(0)
  })
}

test('8. the browser refresh shows a reply added after the build and drops one that was deleted', async ({ page }) => {
  let withReply = true
  await mockNotes(page, { posts: [mk({ id: 'a', reply: REPLY })] })
  await page.route(`${API}/posts`, (route) => {
    if (route.request().method() !== 'GET') return route.fallback()
    return route.fulfill({
      status: 200, headers: CORS, contentType: 'application/json',
      body: JSON.stringify([mk({ id: 'a', reply: withReply ? REPLY : null })]),
    })
  })
  await page.goto(pagePath('en', 'notes'))
  await expect(page.locator('[data-note-reply]')).toHaveCount(1)
  withReply = false
  await page.reload()
  await expect(page.locator('[data-notes-list] article.note')).toHaveCount(1)
  await expect(page.locator('[data-note-reply]')).toHaveCount(0)
})

for (const [locale, noteLang, replyLang, replyText, labelLang] of [
  ['en', 'en', 'zh-Hant', '謝謝您，歡迎再來。', 'en'],
  ['zh-hant', 'zh-Hant', 'en', 'Thank you, come again.', 'zh-Hant'],
] as const) {
  test(`${locale} notes: the reply's language follows its own text, its label follows the page`, async ({ page }) => {
    await mockNotes(page, {
      posts: [mk({ lang: noteLang, reply: { message: replyText, at: REPLY.at, lang: replyLang } })],
    })
    await page.goto(pagePath(locale, 'notes'))
    const note = page.locator('[data-notes-list] article.note')
    await expect(note).toHaveAttribute('lang', noteLang)
    await expect(note.locator('.note-reply-message')).toHaveAttribute('lang', replyLang)
    await expect(note.locator('.note-reply-label')).toHaveAttribute('lang', labelLang)
  })
}

test('10. a reply with an unbroken string wraps at 320px and 1.6x text, and has enough contrast in both themes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await mockNotes(page, { posts: [mk({ reply: { message: 'https://example.com/' + 'b'.repeat(300), at: REPLY.at, lang: 'en' } })] })
  for (const theme of ['light', 'dark'] as const) {
    await setTheme(page, theme)
    await page.goto(pagePath('en', 'notes'))
    await expect(page.locator('[data-note-reply]')).toHaveCount(1)
    await setTextScale(page, 1.6)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))
      .toBe(true)
    await freezeTransitions(page)
    expect(await lowContrast(page, page.locator('[data-note-reply]')), theme).toEqual([])
  }
})
