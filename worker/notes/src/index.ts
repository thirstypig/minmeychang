import { handleList, handleOptions, handlePhoto, handlePost, type Deps } from './api'
import { buildNotification } from './email'
import { runExpiry } from './expiry'
import { dispatchDeploy } from './rebuild'
import {
  authorized,
  handleAction,
  handleAdminPage,
  handleReviewPage,
  handleReply,
  handleReviewPhoto,
  type Action,
  type Auth,
  type ReviewDeps,
} from './review'
import { ipBucket } from './ip'
import { signLink } from './sign'
import { d1Store } from './store'
import type { Env, Post, ScheduledLike } from './types'

/** Parses the HMAC_KEYS secret. Every error message is fixed text: V8's JSON.parse error quotes the start
 *  of its input, and the catch-all below logs messages, so the secret must never reach one. */
export function parseKeys(env: Pick<Env, 'HMAC_KEYS'>): Record<string, string> {
  let parsed: unknown
  try {
    parsed = JSON.parse(env.HMAC_KEYS)
  } catch {
    throw new Error('HMAC_KEYS is not valid JSON')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('HMAC_KEYS must be a JSON object')
  const entries = Object.entries(parsed as Record<string, unknown>)
  if (entries.length === 0) throw new Error('HMAC_KEYS must not be empty')
  for (const [version, secret] of entries) {
    if (!/^\d+$/.test(version)) throw new Error('HMAC_KEYS versions must be whole numbers')
    if (typeof secret !== 'string' || secret === '') throw new Error('HMAC_KEYS secrets must be non-empty strings')
  }
  return parsed as Record<string, string>
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function verifyTurnstile(env: Env, token: string, ip: string): Promise<boolean> {
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip })
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })
  if (!res.ok) return false
  const out = (await res.json()) as { success?: boolean }
  return out.success === true
}

export function makeDeps(env: Env, keys: Record<string, string>): Deps & ReviewDeps {
  const store = d1Store(env.DB)
  const now = () => new Date()
  const base = env.PUBLIC_BASE
  return {
    store,
    photos: env.PHOTOS,
    keys,
    now,
    publicBase: base,
    dispatch: () => dispatchDeploy(fetch, env.GITHUB_TOKEN),
    verifyTurnstile: (token, ip) => verifyTurnstile(env, token, ip),
    // Hex SHA-256 of the IP plus the newest key, so the stored hash cannot be reversed by trying every IPv4 address.
    hashIp: async (ip) => {
      const newest = Object.keys(keys).sort((a, b) => Number(b) - Number(a))[0]
      return sha256Hex(ipBucket(ip) + keys[newest])
    },
    notify: async (post: Post) => {
      const t = await signLink('review', post.id, keys, now())
      const reviewUrl = `${base}/review/${post.id}?t=${t}`
      const photoUrl = post.photoKey ? `${base}/review/${post.id}/photo?t=${t}` : null
      const adminUrl = `${base}/admin?t=${await signLink('admin', 'all', keys, now())}`
      const { subject, text } = buildNotification(post, reviewUrl, photoUrl, adminUrl)
      await env.EMAIL.send({
        from: env.NOTIFY_FROM,
        to: env.NOTIFY_TO,
        subject,
        text,
      })
    },
  }
}

/** A reply is at most 1,500 characters; 16 KB leaves room for 4-byte characters and form encoding. */
const MAX_REVIEW_BODY_BYTES = 16384

const ACTIONS: Action[] = ['approve', 'reject', 'remove']

export async function route(req: Request, deps: Deps & ReviewDeps): Promise<Response> {
  const url = new URL(req.url)
  const path = url.pathname
  const auth: Auth = { t: url.searchParams.get('t'), a: url.searchParams.get('a') }

  if (req.method === 'OPTIONS') return handleOptions(req)
  if (path === '/posts' && req.method === 'POST') return handlePost(req, deps)
  if (path === '/posts' && req.method === 'GET') return handleList(req, deps)

  let m = path.match(/^\/photo\/([\w-]+)$/)
  if (m && req.method === 'GET') return handlePhoto(m[1], deps)

  if (path === '/admin' && req.method === 'GET') return handleAdminPage({ a: auth.t }, deps)

  m = path.match(/^\/review\/([\w-]+)\/photo$/)
  if (m && req.method === 'GET') return handleReviewPhoto(m[1], auth, deps)

  m = path.match(/^\/review\/([\w-]+)$/)
  if (m && req.method === 'GET') return handleReviewPage(m[1], auth, deps)

  m = path.match(/^\/review\/([\w-]+)\/reply$/)
  if (m && req.method === 'POST') {
    // Authorize before touching the body, and cap its size, so an anonymous caller cannot make the Worker parse anything.
    if (!(await authorized(m[1], auth, deps))) {
      return new Response('This link is invalid or has expired.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
    }
    const lenHeader = req.headers.get('Content-Length')
    const len = Number(lenHeader)
    if (!lenHeader || !Number.isFinite(len) || len > MAX_REVIEW_BODY_BYTES) {
      return new Response('Request too large', { status: 413 })
    }
    const form = await req.formData().catch(() => null)
    const text = form?.get('reply')
    // Only an explicitly present (possibly empty) field may delete a reply.
    if (typeof text !== 'string') return new Response('Missing reply field', { status: 400 })
    return handleReply(m[1], auth, text, deps)
  }

  m = path.match(/^\/review\/([\w-]+)\/(\w+)$/)
  if (m && req.method === 'POST' && (ACTIONS as string[]).includes(m[2])) {
    return handleAction(m[1], m[2] as Action, auth, deps)
  }
  return new Response('Not found', { status: 404 })
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      return await route(req, makeDeps(env, parseKeys(env)))
    } catch (e) {
      console.error(`notes: unhandled error (${e instanceof Error ? e.message : String(e)})`)
      return new Response('Server error', { status: 500 })
    }
  },
  async scheduled(_event: ScheduledLike, env: Env): Promise<void> {
    await runExpiry(d1Store(env.DB), env.PHOTOS, new Date())
  },
}
