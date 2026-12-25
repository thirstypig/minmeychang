import type { Locale } from '../../i18n/ui'

// Notes from friends (2026-12-24): visitors write a note, James approves it,
// and it shows on /notes. The comment server lives in worker/notes and this
// site never imports it; the shape below is re-declared from its public
// `GET /posts`.

export const NOTES_API = 'https://notes-api.alephco.io'

/** Cloudflare Turnstile's public site key. A placeholder until the widget is
 *  wired to the real one (a site key is public by design). */
export const TURNSTILE_SITE_KEY = '0x4AAAAAAHBBX8mSzwTyvmlT'

export type PublicPost = {
  id: string
  created: string
  name: string
  relation: string
  message: string
  lang: 'en' | 'zh-Hant'
  photoUrl: string | null
  /** The family's reply under the note, or null. */
  reply: { message: string; at: string; lang: 'en' | 'zh-Hant' } | null
}

const TIMEOUT_MS = 5000

/** A photo may only come from the notes server's own /photo/ path: anything
 *  else (data:, javascript:, another host, plain http) never reaches an
 *  <img src>. Shared with the browser script that refreshes the list. */
export function isAllowedPhotoUrl(url: string): boolean {
  try {
    const u = new URL(url)
    return u.origin === NOTES_API && u.pathname.startsWith('/photo/')
  } catch {
    return false
  }
}

function isReply(r: unknown): r is PublicPost['reply'] {
  if (r === null) return true
  if (!r || typeof r !== 'object') return false
  const o = r as Record<string, unknown>
  return typeof o.message === 'string' && typeof o.at === 'string' && (o.lang === 'en' || o.lang === 'zh-Hant')
}

function isPost(p: unknown): p is PublicPost {
  if (!p || typeof p !== 'object') return false
  const o = p as Record<string, unknown>
  return (
    typeof o.id === 'string' &&
    typeof o.created === 'string' &&
    typeof o.name === 'string' &&
    typeof o.relation === 'string' &&
    typeof o.message === 'string' &&
    (o.lang === 'en' || o.lang === 'zh-Hant') &&
    isReply(o.reply) &&
    (o.photoUrl === null || (typeof o.photoUrl === 'string' && isAllowedPhotoUrl(o.photoUrl)))
  )
}

/** The well-formed posts from a `GET /posts` body, or null when the body is not
 *  a list at all. A malformed post is dropped on its own (and counted in a
 *  warning), so one bad post never hides the others. Used at build time and by
 *  the browser script's refresh. */
export function parsePosts(json: unknown): PublicPost[] | null {
  if (!Array.isArray(json)) return null
  const posts = json.filter(isPost)
  const dropped = json.length - posts.length
  if (dropped > 0) console.warn(`notes: dropped ${dropped} malformed post${dropped === 1 ? '' : 's'} from the list`)
  return posts
}

/** Approved posts, fetched once while the site builds, so the page is complete
 *  without JavaScript and for search engines. Fetches only when the deploy
 *  build asks for it (NOTES_BUILD_FETCH=1): CI and local builds make no
 *  request. Any failure builds the page with no posts and says why in the log;
 *  the browser script refreshes the list on the live page. */
export async function loadBuiltInPosts(
  fetchFn: typeof fetch = fetch,
  env: Record<string, string | undefined> = process.env,
): Promise<PublicPost[]> {
  if (env.NOTES_BUILD_FETCH !== '1') return []
  try {
    const res = await fetchFn(`${NOTES_API}/posts`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const body = parsePosts(await res.json())
    if (!body) throw new Error('unexpected response')
    return body
  } catch (err) {
    const why = err instanceof Error ? err.message : String(err)
    console.warn(`notes: could not load posts at build (${why}); building with none`)
    return []
  }
}

/** "December 24, 2026" or "2026年12月24日". UTC, so the build machine's
 *  time zone cannot move a note to another day. */
export function formatNoteDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'zh-Hant-TW', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso))
}
