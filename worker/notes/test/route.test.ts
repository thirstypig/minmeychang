import { describe, expect, it, vi } from 'vitest'
import { makeDeps, parseKeys, route } from '../src/index'
import { signLink, verifyLink } from '../src/sign'
import type { D1Like, Env, Post } from '../src/types'

const keys = { '1': 'route-key' }
const base = 'https://notes-api.alephco.io'
const NOW = new Date()

function stubDeps() {
  // Stub store: only what route() reaches in these tests.
  const posts = new Map<string, Post>()
  const store = {
    get: vi.fn(async (id: string) => posts.get(id) ?? null),
    setStatus: vi.fn(async () => {}),
    listByStatus: vi.fn(async () => []),
    listApproved: vi.fn(async () => []),
  }
  const dispatch = vi.fn(async () => ({ ok: true }))
  const deps = { store, keys, now: () => NOW, dispatch, publicBase: base, photos: {} } as unknown as Parameters<typeof route>[1]
  return { deps, store, posts, dispatch }
}
const pending = (id: string): Post => ({
  id, created: 'c', name: 'n', relation: 'r', message: 'm', lang: 'en', photoKey: null, status: 'pending',
  removalRequest: false, ipHash: 'h', decidedAt: null, reply: null, replyAt: null,
})
const req = (method: string, path: string, headers: Record<string, string> = {}) =>
  new Request(base + path, { method, headers })

describe('route', () => {
  it('maps /admin?t= to the admin token', async () => {
    const { deps, store } = stubDeps()
    const t = await signLink('admin', 'all', keys, NOW)
    expect((await route(req('GET', `/admin?t=${t}`), deps)).status).toBe(200)
    expect(store.listByStatus).toHaveBeenCalled()
    const review = await signLink('review', 'all', keys, NOW)
    expect((await route(req('GET', `/admin?t=${review}`), deps)).status).toBe(403)
  })
  it('GET /review/:id/approve is 404; POST reaches handleAction', async () => {
    const { deps, posts, store } = stubDeps()
    posts.set('p1', pending('p1'))
    const t = await signLink('review', 'p1', keys, NOW)
    expect((await route(req('GET', `/review/p1/approve?t=${t}`), deps)).status).toBe(404)
    expect(store.setStatus).not.toHaveBeenCalled()
    expect((await route(req('POST', `/review/p1/approve?t=${t}`), deps)).status).toBe(200)
    expect(store.setStatus).toHaveBeenCalledTimes(1)
  })
  it('admin token via ?a= works on POST', async () => {
    const { deps, posts, store } = stubDeps()
    posts.set('p1', pending('p1'))
    const a = await signLink('admin', 'all', keys, NOW)
    expect((await route(req('POST', `/review/p1/reject?a=${a}`), deps)).status).toBe(200)
    expect(store.setStatus).toHaveBeenCalled()
  })
  it('unknown action and ids with a slash are 404', async () => {
    const { deps, posts } = stubDeps()
    posts.set('p1', pending('p1'))
    const t = await signLink('review', 'p1', keys, NOW)
    expect((await route(req('POST', `/review/p1/delete?t=${t}`), deps)).status).toBe(404)
    expect((await route(req('POST', `/review/p1/x/approve?t=${t}`), deps)).status).toBe(404)
    expect((await route(req('GET', `/review/a/b?t=${t}`), deps)).status).toBe(404)
    expect((await route(req('GET', `/nope`), deps)).status).toBe(404)
  })
  it('OPTIONS reaches handleOptions', async () => {
    const { deps } = stubDeps()
    const ok = await route(req('OPTIONS', '/posts', { Origin: 'https://minmeychang.com' }), deps)
    expect(ok.status).toBe(204)
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://minmeychang.com')
    expect((await route(req('OPTIONS', '/posts', { Origin: 'https://evil.example' }), deps)).status).toBe(403)
  })
})

describe('notify wiring', () => {
  it('sends from NOTIFY_FROM to NOTIFY_TO with verifiable review and admin links', async () => {
    const send = vi.fn(async () => ({}))
    const env = {
      DB: {} as D1Like, PHOTOS: {}, EMAIL: { send }, NOTIFY_FROM: 'notes@sender.test', NOTIFY_TO: 'owner@dest.test',
      PUBLIC_BASE: base, HMAC_KEYS: JSON.stringify(keys), TURNSTILE_SECRET: 's', GITHUB_TOKEN: 'g',
    } as unknown as Env
    const deps = makeDeps(env, keys)
    const post: Post = { ...pending('post-9'), name: 'Amy', photoKey: 'photos/post-9.jpg' }
    await deps.notify(post)
    const msg = (send.mock.calls[0] as unknown as [{ from: string; to: string; subject: string; text: string }])[0]
    expect(msg.from).toBe('notes@sender.test')
    expect(msg.to).toBe('owner@dest.test')
    expect(msg.subject).toBe('New note for Min Mey from Amy')
    expect(msg.text).not.toContain('owner@dest.test')
    const review = msg.text.match(/https:\/\/\S+\/review\/post-9\?t=(\S+)/)!
    expect(await verifyLink(review[1], 'review', 'post-9', keys, new Date())).toBe(true)
    expect(await verifyLink(review[1], 'review', 'other', keys, new Date())).toBe(false)
    const photo = msg.text.match(/\/review\/post-9\/photo\?t=(\S+)/)!
    expect(await verifyLink(photo[1], 'review', 'post-9', keys, new Date())).toBe(true)
    const admin = msg.text.match(/\/admin\?t=(\S+)/)!
    expect(await verifyLink(admin[1], 'admin', 'all', keys, new Date())).toBe(true)
    expect(msg.text.startsWith('A new note')).toBe(true)
  })
})

describe('parseKeys', () => {
  const messageOf = (value: string) => {
    try {
      parseKeys({ HMAC_KEYS: value })
    } catch (e) {
      return (e as Error).message
    }
    return null
  }
  it('accepts a valid object', () => {
    expect(parseKeys({ HMAC_KEYS: '{"1":"a","12":"b"}' })).toEqual({ '1': 'a', '12': 'b' })
  })
  it('a malformed value throws a fixed message that quotes none of the input', () => {
    const secret = 'sUpErSeCrEt-key-material'
    for (const bad of [`{"1":"${secret}`, `${secret}{`, `'${secret}'`]) {
      const m = messageOf(bad)
      expect(m).toBe('HMAC_KEYS is not valid JSON')
      expect(m).not.toContain(secret)
      expect(m).not.toContain(secret.slice(0, 5))
    }
  })
  it('rejects non-objects, empty objects, non-numeric versions and non-string secrets, without quoting them', () => {
    for (const bad of ['[]', 'null', '"x"', '{}', '{"a":"s3cretvalue"}', '{"1":5}', '{"1":""}']) {
      const m = messageOf(bad)
      expect(m).toMatch(/^HMAC_KEYS /)
      expect(m).not.toContain('s3cretvalue')
    }
  })
})
