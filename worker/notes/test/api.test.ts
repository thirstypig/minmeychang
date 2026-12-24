import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { handleList, handleOptions, handlePhoto, handlePost, type Deps } from '../src/api'
import type { Post, R2Like } from '../src/types'
import { memoryStore } from './memory-store'

const fixture = new Uint8Array(readFileSync(new URL('./fixtures/gps.jpg', import.meta.url)))
const has = (b: Uint8Array, s: string) => Buffer.from(b).includes(Buffer.from(s, 'latin1'))
const ORIGIN = 'https://minmeychang.com'
const NOW = new Date('2026-12-24T12:00:00Z')

function fakeR2() {
  const objects = new Map<string, Uint8Array>()
  const r2: R2Like = {
    async put(key, value) {
      objects.set(key, value instanceof Uint8Array ? value : new Uint8Array(value))
    },
    async get(key) {
      const v = objects.get(key)
      if (!v) return null
      return { body: new Blob([v.slice().buffer as ArrayBuffer]).stream(), httpMetadata: { contentType: 'image/jpeg' } }
    },
    async delete(key) {
      objects.delete(key)
    },
  }
  return { r2, objects }
}

function makeDeps(over: Partial<Deps> = {}, seed: Post[] = []) {
  const store = memoryStore(seed)
  const { r2, objects } = fakeR2()
  const deps: Deps = {
    store,
    photos: r2,
    verifyTurnstile: vi.fn(async () => true),
    notify: vi.fn(async () => {}),
    now: () => NOW,
    hashIp: async (ip) => `h:${ip}`,
    publicBase: 'https://notes-api.alephco.io',
    ...over,
  }
  return { deps, store, objects }
}

async function postReq(fields: Record<string, string>, opts: { photo?: Uint8Array; origin?: string | null; ip?: string; length?: number | null } = {}) {
  const fd = new FormData()
  const base = { name: 'Amy', relation: 'Friend', message: 'Hello', consent: 'yes', website: '', 'cf-turnstile-response': 'tok' }
  for (const [k, v] of Object.entries({ ...base, ...fields })) fd.set(k, v)
  if (opts.photo) fd.set('photo', new File([opts.photo.slice().buffer as ArrayBuffer], 'p.jpg', { type: 'image/jpeg' }))
  const headers: Record<string, string> = { 'CF-Connecting-IP': opts.ip ?? '1.2.3.4' }
  if (opts.origin !== null) headers.Origin = opts.origin ?? ORIGIN
  const raw = new Request('https://notes-api.alephco.io/posts', { method: 'POST', body: fd })
  const body = await raw.arrayBuffer()
  headers['Content-Type'] = raw.headers.get('Content-Type')!
  if (opts.length !== null) headers['Content-Length'] = String(opts.length ?? body.byteLength)
  return new Request('https://notes-api.alephco.io/posts', { method: 'POST', body, headers })
}

const seedPost = (o: Partial<Post>): Post => ({
  id: 'x',
  created: '2026-12-01T00:00:00Z',
  name: 'N',
  relation: 'R',
  message: 'M',
  lang: 'en',
  photoKey: null,
  status: 'approved',
  removalRequest: false,
  ipHash: 'h:9.9.9.9',
  decidedAt: null,
  reply: null,
  replyAt: null,
  ...o,
})

describe('POST /posts', () => {
  it('valid post is stored pending and notify is called once', async () => {
    const { deps, store } = makeDeps()
    const res = await handlePost(await postReq({ message: 'Thank you, Mrs. Chang' }), deps)
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ ok: true })
    const all = store.all()
    expect(all).toHaveLength(1)
    expect(all[0]).toMatchObject({ status: 'pending', name: 'Amy', lang: 'en', removalRequest: false, ipHash: 'h:1.2.3.4', photoKey: null })
    expect(all[0].created).toBe(NOW.toISOString())
    expect(deps.notify).toHaveBeenCalledTimes(1)
    expect(deps.verifyTurnstile).toHaveBeenCalledWith('tok', '1.2.3.4')
  })

  it('detects Chinese notes', async () => {
    const { deps, store } = makeDeps()
    await handlePost(await postReq({ message: '謝謝您' }), deps)
    expect(store.all()[0].lang).toBe('zh-Hant')
  })

  it('failed Turnstile → 400, nothing stored', async () => {
    const { deps, store } = makeDeps({ verifyTurnstile: vi.fn(async () => false) })
    const res = await handlePost(await postReq({}), deps)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ ok: false, errors: ['turnstile'] })
    expect(store.all()).toHaveLength(0)
    expect(deps.notify).not.toHaveBeenCalled()
  })

  it('validation errors → 400 with codes', async () => {
    const { deps, store } = makeDeps()
    const res = await handlePost(await postReq({ consent: 'no', message: '' }), deps)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ ok: false, errors: ['message', 'consent'] })
    expect(store.all()).toHaveLength(0)
  })

  it('a filled honeypot is refused', async () => {
    const { deps, store } = makeDeps()
    const res = await handlePost(await postReq({ website: 'http://spam' }), deps)
    expect(res.status).toBe(400)
    expect(store.all()).toHaveLength(0)
  })

  it('sixth post from one ipHash within 60 minutes → 429', async () => {
    const { deps, store } = makeDeps()
    for (let i = 0; i < 5; i++) expect((await handlePost(await postReq({}), deps)).status).toBe(201)
    const res = await handlePost(await postReq({}), deps)
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ ok: false, errors: ['rate'] })
    expect(store.all()).toHaveLength(5)
    // another visitor is unaffected
    expect((await handlePost(await postReq({}, { ip: '5.6.7.8' }), deps)).status).toBe(201)
  })

  it('posts older than 60 minutes do not count toward the limit', async () => {
    const old = Array.from({ length: 5 }, (_, i) => seedPost({ id: `o${i}`, created: '2026-12-24T10:00:00Z', ipHash: 'h:1.2.3.4' }))
    const { deps } = makeDeps({}, old)
    expect((await handlePost(await postReq({}), deps)).status).toBe(201)
  })

  it('a photo is stored with metadata stripped', async () => {
    const { deps, store, objects } = makeDeps()
    expect(has(fixture, 'GPS')).toBe(true)
    const res = await handlePost(await postReq({}, { photo: fixture }), deps)
    expect(res.status).toBe(201)
    const post = store.all()[0]
    expect(post.photoKey).toBe(`photos/${post.id}.jpg`)
    const stored = objects.get(post.photoKey!)!
    expect(has(stored, 'GPS')).toBe(false)
    expect(has(stored, 'Exif')).toBe(false)
    expect([stored[0], stored[1]]).toEqual([0xff, 0xd8])
  })

  it('a photo that is not a JPEG → 400 photo', async () => {
    const { deps, store } = makeDeps()
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])
    const res = await handlePost(await postReq({}, { photo: png }), deps)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ ok: false, errors: ['photo'] })
    expect(store.all()).toHaveLength(0)
  })

  it('a removal request is stored with removalRequest=true and never listed', async () => {
    const { deps, store } = makeDeps()
    const res = await handlePost(await postReq({ removal: 'yes' }), deps)
    expect(res.status).toBe(201)
    const post = store.all()[0]
    expect(post.removalRequest).toBe(true)
    await store.setStatus(post.id, 'approved', NOW.toISOString())
    const list = await (await handleList(new Request('https://x/posts'), deps)).json()
    expect(list).toEqual([])
  })

  it('a notify failure does not lose the post', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { deps, store } = makeDeps({ notify: vi.fn(async () => { throw new Error('mail down') }) })
    const res = await handlePost(await postReq({}), deps)
    expect(res.status).toBe(201)
    expect(store.all()).toHaveLength(1)
    expect(err).toHaveBeenCalledWith('notes: notify failed (mail down)')
    err.mockRestore()
  })

  it('an empty photo file input is treated as no photo', async () => {
    const { deps, store } = makeDeps()
    const res = await handlePost(await postReq({}, { photo: new Uint8Array(0) }), deps)
    expect(res.status).toBe(201)
    expect(store.all()[0].photoKey).toBeNull()
  })

  it('rejects a missing or oversized Content-Length with 413 before parsing', async () => {
    const { deps, store } = makeDeps()
    const big = await handlePost(await postReq({}, { length: 2_500_001 }), deps)
    expect(big.status).toBe(413)
    expect(await big.json()).toEqual({ ok: false, errors: ['size'] })
    const none = await handlePost(await postReq({}, { length: null }), deps)
    expect(none.status).toBe(413)
    expect(store.all()).toHaveLength(0)
  })

  it('a failed photo upload removes the row and returns 500', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { deps, store } = makeDeps()
    deps.photos = { ...deps.photos, put: async () => { throw new Error('r2 down') } }
    const res = await handlePost(await postReq({}, { photo: fixture }), deps)
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ ok: false, errors: ['server'] })
    expect(store.all()).toHaveLength(0)
    expect(deps.notify).not.toHaveBeenCalled()
    err.mockRestore()
  })

  it('concurrent posts from one IP cannot exceed the limit', async () => {
    const { deps, store } = makeDeps()
    const reqs = await Promise.all(Array.from({ length: 8 }, () => postReq({})))
    const res = await Promise.all(reqs.map((r) => handlePost(r, deps)))
    expect(res.filter((r) => r.status === 201)).toHaveLength(5)
    expect(store.all()).toHaveLength(5)
  })

  it('a request from https://evil.example gets no CORS headers and POST is refused (403)', async () => {
    const { deps, store } = makeDeps()
    const res = await handlePost(await postReq({}, { origin: 'https://evil.example' }), deps)
    expect(res.status).toBe(403)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull()
    expect(store.all()).toHaveLength(0)
    const missing = await handlePost(await postReq({}, { origin: null }), deps)
    expect(missing.status).toBe(403)
  })

  it('an allowed origin gets CORS headers on the response', async () => {
    const { deps } = makeDeps()
    const res = await handlePost(await postReq({}), deps)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
  })
})

describe('OPTIONS', () => {
  it('OPTIONS from minmeychang.com returns the CORS headers', () => {
    const res = handleOptions(new Request('https://x/posts', { method: 'OPTIONS', headers: { Origin: ORIGIN } }))
    expect(res.status).toBe(204)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('POST')
    expect(res.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type')
  })
  it('OPTIONS from another origin is refused', () => {
    const res = handleOptions(new Request('https://x/posts', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }))
    expect(res.status).toBe(403)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull()
  })
})

describe('GET /posts', () => {
  const seed = [
    seedPost({ id: 'pend', status: 'pending', created: '2026-12-10T00:00:00Z' }),
    seedPost({ id: 'rej', status: 'rejected', created: '2026-12-11T00:00:00Z' }),
    seedPost({ id: 'rem', status: 'removed', created: '2026-12-12T00:00:00Z' }),
    seedPost({ id: 'rr', status: 'approved', removalRequest: true, created: '2026-12-13T00:00:00Z' }),
    seedPost({ id: 'old', status: 'approved', created: '2026-12-02T00:00:00Z' }),
    seedPost({ id: 'new', status: 'approved', created: '2026-12-05T00:00:00Z', photoKey: 'photos/new.jpg' }),
  ]

  it('GET /posts returns approved only, newest first', async () => {
    const { deps } = makeDeps({}, seed)
    const res = await handleList(new Request('https://x/posts'), deps)
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>[]
    expect(body.map((p) => p.id)).toEqual(['new', 'old'])
    expect(body[0].photoUrl).toBe('https://notes-api.alephco.io/photo/new')
    expect(body[1].photoUrl).toBeNull()
    for (const p of body) expect(Object.keys(p).sort()).toEqual(['created', 'id', 'lang', 'message', 'name', 'photoUrl', 'relation', 'reply'])
  })

  it('works with no Origin header and sets CORS only for the allowed origin', async () => {
    const { deps } = makeDeps({}, seed)
    const none = await handleList(new Request('https://x/posts'), deps)
    expect(none.headers.get('Access-Control-Allow-Origin')).toBeNull()
    const ok = await handleList(new Request('https://x/posts', { headers: { Origin: ORIGIN } }), deps)
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
    const bad = await handleList(new Request('https://x/posts', { headers: { Origin: 'https://evil.example' } }), deps)
    expect(bad.status).toBe(200)
    expect(bad.headers.get('Access-Control-Allow-Origin')).toBeNull()
  })
})

describe('GET /photo/:id', () => {
  it('photo of a pending or removed post → 404; approved → 200', async () => {
    const { deps, objects } = makeDeps({}, [
      seedPost({ id: 'a', status: 'approved', photoKey: 'photos/a.jpg' }),
      seedPost({ id: 'p', status: 'pending', photoKey: 'photos/p.jpg' }),
      seedPost({ id: 'r', status: 'removed', photoKey: 'photos/r.jpg' }),
      seedPost({ id: 'n', status: 'approved', photoKey: null }),
    ])
    for (const k of ['a', 'p', 'r']) objects.set(`photos/${k}.jpg`, new Uint8Array([0xff, 0xd8, 0xff, 0xd9]))
    expect((await handlePhoto('p', deps)).status).toBe(404)
    expect((await handlePhoto('r', deps)).status).toBe(404)
    expect((await handlePhoto('n', deps)).status).toBe(404)
    expect((await handlePhoto('missing', deps)).status).toBe(404)
    const ok = await handlePhoto('a', deps)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('Content-Type')).toBe('image/jpeg')
    expect(ok.headers.get('Cache-Control')).toBe('public, max-age=60')
  })
})
