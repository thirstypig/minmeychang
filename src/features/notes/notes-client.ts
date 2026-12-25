import { NOTES_API, TURNSTILE_SITE_KEY, formatNoteDate, parsePosts, type PublicPost } from './notes-data'
import { resizeToJpeg } from './photo'
import type { Locale } from '../../i18n/ui'

// The browser half of the notes page: refreshes the list from the server,
// checks and sends the form, and loads Turnstile on first use. Visitor text is
// only ever set with textContent or setAttribute, never as HTML.

type Strings = {
  empty: string
  thanks: string
  error: string
  photoRefused: string
  missing: string
  tooLong: string
  photoAlt: string
  replyLabel: string
}

declare global {
  interface Window {
    turnstile?: {
      render(el: HTMLElement, opts: { sitekey: string; callback?: (token: string) => void }): string
      reset(id?: string): void
    }
  }
}

const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

export function renderPost(p: PublicPost, locale: Locale, photoAlt: string, replyLabel = ''): HTMLElement {
  const article = document.createElement('article')
  article.className = 'note'
  article.setAttribute('data-note', p.id)
  article.setAttribute('lang', p.lang)

  const name = document.createElement('h2')
  name.className = 'note-name'
  name.textContent = p.name

  const meta = document.createElement('p')
  meta.className = 'note-meta'
  meta.append(p.relation ? `${p.relation} · ` : '')
  const time = document.createElement('time')
  time.setAttribute('datetime', p.created)
  time.textContent = formatNoteDate(p.created, locale)
  meta.append(time)

  const message = document.createElement('p')
  message.className = 'note-message'
  message.textContent = p.message

  article.append(name, meta, message)
  if (p.photoUrl) {
    const img = document.createElement('img')
    img.className = 'note-photo'
    img.setAttribute('src', p.photoUrl)
    img.setAttribute('alt', `${p.name}${photoAlt}`)
    img.setAttribute('loading', 'lazy')
    img.setAttribute('referrerpolicy', 'no-referrer')
    // Tap to view larger: the photo opens on its own in a new tab.
    const link = document.createElement('a')
    link.className = 'note-photo-link'
    link.setAttribute('href', p.photoUrl)
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', 'noopener noreferrer')
    link.append(img)
    article.append(link)
  }
  if (p.reply) {
    const box = document.createElement('div')
    box.className = 'note-reply'
    box.setAttribute('data-note-reply', '')
    const label = document.createElement('p')
    label.className = 'note-reply-label'
    label.textContent = replyLabel
    // The label and date are the page's own text, so they carry the page language, not the note's.
    label.setAttribute('lang', locale === 'en' ? 'en' : 'zh-Hant')
    const when = document.createElement('time')
    when.setAttribute('datetime', p.reply.at)
    when.textContent = formatNoteDate(p.reply.at, locale)
    label.append(' · ', when)
    const text = document.createElement('p')
    text.className = 'note-reply-message'
    text.textContent = p.reply.message
    text.setAttribute('lang', p.reply.lang)
    box.append(label, text)
    article.append(box)
  }
  return article
}

async function refresh(list: HTMLElement, locale: Locale, s: Strings) {
  try {
    const res = await fetch(`${NOTES_API}/posts`, { signal: AbortSignal.timeout(8000) })
    if (res.status !== 200) return
    const posts = parsePosts(await res.json())
    if (!posts) return
    list.replaceChildren()
    if (posts.length === 0) {
      const p = document.createElement('p')
      p.className = 'notes-empty'
      p.setAttribute('data-notes-empty', '')
      p.textContent = s.empty
      list.append(p)
      return
    }
    for (const post of posts) list.append(renderPost(post, locale, s.photoAlt, s.replyLabel))
  } catch (err) {
    console.warn('notes: could not refresh the list; keeping the page as built', err)
  }
}

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = TURNSTILE_SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('turnstile script failed'))
    document.head.append(script)
  })
}

export function initNotes(root: HTMLElement, locale: Locale) {
  const form = root.querySelector<HTMLFormElement>('[data-notes-form]')
  const list = root.querySelector<HTMLElement>('[data-notes-list]')
  if (!form || !list) return
  const d = form.dataset
  const s: Strings = {
    empty: d.empty ?? '',
    thanks: d.thanks ?? '',
    error: d.error ?? '',
    photoRefused: d.photoRefused ?? '',
    missing: d.missing ?? '',
    tooLong: d.tooLong ?? '',
    photoAlt: d.photoAlt ?? '',
    replyLabel: d.replyLabel ?? '',
  }
  const status = form.querySelector<HTMLElement>('[data-notes-status]')!
  const sendButton = form.querySelector<HTMLButtonElement>('.notes-send')!
  const widgetBox = form.querySelector<HTMLElement>('[data-turnstile]')!
  let widgetId: string | undefined
  let turnstileStarted = false
  let posting = false

  void refresh(list, locale, s)

  // Turnstile: the third-party script loads only once someone uses the form.
  form.addEventListener('focusin', () => {
    if (turnstileStarted) return
    turnstileStarted = true
    loadTurnstile()
      .then(() => {
        widgetId = window.turnstile?.render(widgetBox, { sitekey: TURNSTILE_SITE_KEY })
      })
      .catch((err) => {
        turnstileStarted = false
        console.warn('notes: Turnstile did not load', err)
      })
  })

  const fieldMessage = (id: string) => form.querySelector<HTMLElement>(`[data-error-for="${id}"]`)

  function mark(el: HTMLElement, text: string) {
    el.setAttribute('aria-invalid', 'true')
    let msg = fieldMessage(el.id)
    if (!msg) {
      msg = document.createElement('span')
      msg.className = 'notes-error'
      msg.id = `${el.id}-error`
      msg.setAttribute('data-error-for', el.id)
      const anchor = el.closest('p') ?? el.parentElement
      anchor?.append(msg)
    }
    msg.textContent = text
    addDescribedBy(el, msg.id)
  }

  function addDescribedBy(el: HTMLElement, id: string) {
    const ids = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)
    if (!ids.includes(id)) ids.push(id)
    el.setAttribute('aria-describedby', ids.join(' '))
  }

  function removeDescribedBy(el: Element, id: string) {
    const ids = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((x) => x && x !== id)
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '))
    else el.removeAttribute('aria-describedby')
  }

  function clearMarks() {
    form!.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'))
    form!.querySelectorAll('[data-error-for]').forEach((msg) => {
      const field = form!.querySelector(`#${msg.getAttribute('data-error-for')}`)
      if (field) removeDescribedBy(field, msg.id)
      msg.remove()
    })
    const photoMsg = form!.querySelector('[data-notes-photo-error]')
    if (photoMsg) {
      const photoField = form!.querySelector('#notes-photo')
      if (photoField) removeDescribedBy(photoField, photoMsg.id)
      photoMsg.remove()
    }
    status.textContent = ''
  }

  function photoRefused() {
    const photo = form!.querySelector<HTMLInputElement>('#notes-photo')!
    form!.querySelector('[data-notes-photo-error]')?.remove()
    const msg = document.createElement('span')
    msg.className = 'notes-error'
    msg.id = 'notes-photo-error'
    msg.setAttribute('data-notes-photo-error', '')
    msg.textContent = s.photoRefused
    addDescribedBy(photo, msg.id)
    photo.setAttribute('aria-invalid', 'true')
    photo.closest('p')?.append(msg)
    status.textContent = s.photoRefused
    photo.focus()
  }

  function done(text: string) {
    status.textContent = text
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (posting) return
    clearMarks()

    const name = form.querySelector<HTMLInputElement>('#notes-name')!
    const message = form.querySelector<HTMLTextAreaElement>('#notes-message')!
    const consent = form.querySelector<HTMLInputElement>('#notes-consent')!
    const photo = form.querySelector<HTMLInputElement>('#notes-photo')!
    const removal = form.querySelector<HTMLInputElement>('#notes-removal')
    // A removal request is about an earlier note, so it needs no consent to show anything.
    const missing = [
      name.value.trim() === '' ? name : null,
      message.value.trim() === '' ? message : null,
      consent.checked || removal?.checked ? null : consent,
    ].filter((el): el is HTMLInputElement | HTMLTextAreaElement => el !== null)
    if (missing.length) {
      for (const el of missing) mark(el, s.missing)
      missing[0]!.focus()
      return
    }

    const data = new FormData(form)
    if (!data.get('cf-turnstile-response')) {
      done(s.error)
      return
    }

    posting = true
    let attempted = false
    sendButton.disabled = true
    try {
      const file = photo.files?.[0]
      if (file && file.size > 0) {
        const jpeg = await resizeToJpeg(file)
        if (!jpeg) {
          photoRefused()
          return
        }
        data.set('photo', jpeg, 'photo.jpg')
      } else {
        data.delete('photo')
      }

      let res: Response
      try {
        attempted = true
        res = await fetch(`${NOTES_API}/posts`, { method: 'POST', body: data })
      } catch (err) {
        console.warn('notes: send failed', err)
        done(s.error)
        return
      }
      if (res.status === 201) {
        form.reset()
        form.querySelector<HTMLDetailsElement>('[data-notes-removal]')?.removeAttribute('open')
        done(s.thanks)
        return
      }
      let errors: string[] = []
      try {
        const body = (await res.json()) as { errors?: unknown }
        if (Array.isArray(body.errors)) errors = body.errors.filter((e): e is string => typeof e === 'string')
      } catch {
        // not JSON: treated as a general failure below
      }
      if (res.status === 413 || (res.status === 400 && errors.includes('photo'))) {
        photoRefused()
        return
      }
      if (res.status === 400) {
        const byCode: Record<string, [HTMLElement, string]> = {
          name: [name, s.missing],
          message: [message, s.missing],
          'message-long': [message, s.tooLong],
          consent: [consent, s.missing],
        }
        const fields = errors.map((c) => byCode[c]).filter((x): x is [HTMLElement, string] => !!x)
        if (fields.length) {
          for (const [el, text] of fields) mark(el, text)
          fields[0]![0].focus()
          return
        }
      }
      done(s.error)
    } finally {
      // A Turnstile token is single use: any attempted send needs a fresh one.
      if (attempted) window.turnstile?.reset(widgetId)
      posting = false
      sendButton.disabled = false
    }
  })
}
