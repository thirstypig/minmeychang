import { corsHeaders } from './cors'
import { stripJpegMetadata } from './jpeg'
import type { PostStore } from './store'
import type { Post, PublicPost, R2Like } from './types'
import { detectLang, validatePost } from './validate'

export type Deps = {
  store: PostStore
  photos: R2Like
  verifyTurnstile(token: string, ip: string): Promise<boolean>
  notify(post: Post): Promise<void>
  now(): Date
  hashIp(ip: string): Promise<string>
  /** Public base URL of this Worker, e.g. https://notes-api.alephco.io */
  publicBase: string
}

export const RATE_LIMIT = { posts: 5, windowMinutes: 60 }
export const MAX_BODY_BYTES = 2_500_000

function json(body: unknown, status: number, req: Request): Response {
  const headers = new Headers({ 'Content-Type': 'application/json' })
  const cors = corsHeaders(req.headers.get('Origin'))
  cors?.forEach((v, k) => headers.set(k, v))
  return new Response(JSON.stringify(body), { status, headers })
}

const fail = (errors: string[], status: number, req: Request) => json({ ok: false, errors }, status, req)

export function handleOptions(req: Request): Response {
  const cors = corsHeaders(req.headers.get('Origin'))
  if (!cors) return new Response(null, { status: 403 })
  return new Response(null, { status: 204, headers: cors })
}

export async function handlePost(req: Request, deps: Deps): Promise<Response> {
  if (!corsHeaders(req.headers.get('Origin'))) return new Response('Forbidden', { status: 403 })

  const len = Number(req.headers.get('Content-Length'))
  if (!req.headers.get('Content-Length') || !Number.isFinite(len) || len > MAX_BODY_BYTES) {
    return fail(['size'], 413, req)
  }

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return fail(['form'], 400, req)
  }

  const fields: Record<string, string> = {}
  for (const key of ['name', 'relation', 'message', 'consent', 'website', 'removal']) {
    const v = form.get(key)
    if (typeof v === 'string') fields[key] = v
  }
  const rawPhoto = form.get('photo')
  const file = rawPhoto && typeof rawPhoto !== 'string' && rawPhoto.size > 0 ? rawPhoto : null

  const result = validatePost(fields, file ? { type: file.type, size: file.size } : null)
  if (!result.ok) return fail(result.errors, 400, req)

  const ip = req.headers.get('CF-Connecting-IP') ?? ''
  const token = form.get('cf-turnstile-response')
  if (typeof token !== 'string' || !(await deps.verifyTurnstile(token, ip))) {
    return fail(['turnstile'], 400, req)
  }

  const now = deps.now()
  const ipHash = await deps.hashIp(ip)
  const since = new Date(now.getTime() - RATE_LIMIT.windowMinutes * 60_000).toISOString()

  const id = crypto.randomUUID()
  let clean: Uint8Array | null = null
  if (file) {
    try {
      clean = stripJpegMetadata(new Uint8Array(await file.arrayBuffer()))
    } catch {
      return fail(['photo'], 400, req)
    }
  }
  const photoKey = clean ? `photos/${id}.jpg` : null

  const post: Post = {
    id,
    created: now.toISOString(),
    name: result.value.name,
    relation: result.value.relation,
    message: result.value.message,
    lang: detectLang(result.value.message),
    photoKey,
    status: 'pending',
    removalRequest: result.value.removalRequest,
    ipHash,
    decidedAt: null,
    reply: null,
    replyAt: null,
  }
  if (!(await deps.store.insertIfUnderLimit(post, since, RATE_LIMIT.posts))) return fail(['rate'], 429, req)

  if (clean && photoKey) {
    try {
      await deps.photos.put(photoKey, clean, { httpMetadata: { contentType: 'image/jpeg' } })
    } catch (e) {
      console.error(`notes: photo put failed (${e instanceof Error ? e.message : String(e)})`)
      await deps.store.deleteRow(id)
      return fail(['server'], 500, req)
    }
  }

  try {
    await deps.notify(post)
  } catch (e) {
    console.error(`notes: notify failed (${e instanceof Error ? e.message : String(e)})`)
  }
  return json({ ok: true }, 201, req)
}

export async function handleList(req: Request, deps: Deps): Promise<Response> {
  const posts = await deps.store.listApproved()
  const out: PublicPost[] = posts
    .filter((p) => !p.removalRequest)
    .map((p) => ({
      id: p.id,
      created: p.created,
      name: p.name,
      relation: p.relation,
      message: p.message,
      lang: p.lang,
      photoUrl: p.photoKey ? `${deps.publicBase}/photo/${p.id}` : null,
      reply: p.reply && p.replyAt ? { message: p.reply, at: p.replyAt, lang: detectLang(p.reply) } : null,
    }))
  return json(out, 200, req)
}

export async function handlePhoto(id: string, deps: Deps): Promise<Response> {
  const post = await deps.store.get(id)
  if (!post || post.status !== 'approved' || post.removalRequest || !post.photoKey) {
    return new Response('Not found', { status: 404 })
  }
  const obj = await deps.photos.get(post.photoKey)
  if (!obj) return new Response('Not found', { status: 404 })
  return new Response(obj.body, {
    status: 200,
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=60' },
  })
}
