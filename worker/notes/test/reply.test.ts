import { describe, expect, it, vi } from 'vitest'
import { handleList } from '../src/api'
import { route } from '../src/index'
import { handleAdminPage, handleReply, handleReviewPage, type ReviewDeps } from '../src/review'
import { signLink } from '../src/sign'
import type { Post, R2Like } from '../src/types'
import { memoryStore } from './memory-store'

const NOW = new Date('2026-12-24T12:00:00Z')
const keys = { '1': 'k-one' }
const seed = (o: Partial<Post>): Post => ({
  id: 'p1', created: '2026-12-20T00:00:00Z', name: 'Amy', relation: 'Friend', message: 'Hello there', lang: 'en',
  photoKey: null, status: 'approved', removalRequest: false, ipHash: null, decidedAt: '2026-12-21T00:00:00Z',
  reply: null, replyAt: null, ...o,
})
function setup(posts: Post[], dispatchOk = true) {
  const photos: R2Like = { async put() {}, async delete() {}, async get() { return null } }
  const store = memoryStore(posts)
  const dispatch = vi.fn(async () => ({ ok: dispatchOk }))
  const deps: ReviewDeps = { store, photos, keys, now: () => NOW, dispatch }
  return { deps, store, dispatch }
}
const review = (id: string) => signLink('review', id, keys, NOW)
const admin = () => signLink('admin', 'all', keys, NOW)

describe('family replies (worker)', () => {
  it('1. saving a reply on an approved note stores it, stamps the time and triggers dispatch', async () => {
    const { deps, store, dispatch } = setup([seed({})])
    const res = await handleReply('p1', { t: await review('p1') }, 'Thank you for writing.', deps)
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('Reply saved.')
    expect(await store.get('p1')).toMatchObject({ reply: 'Thank you for writing.', replyAt: NOW.toISOString() })
    expect(dispatch).toHaveBeenCalledTimes(1)
    // an admin token works too, and a failed dispatch is reported in the same words as approve
    const bad = setup([seed({})], false)
    const html = await (await handleReply('p1', { a: await admin() }, 'Hi', bad.deps)).text()
    expect(html).toContain('did not start rebuilding')
    expect((await bad.store.get('p1'))!.reply).toBe('Hi')
  })

  it('2. no valid token, or a token for another id, gets 403 and changes nothing', async () => {
    const { deps, store, dispatch } = setup([seed({})])
    for (const auth of [{}, { t: 'junk' }, { t: await review('other') }, { a: await review('all') }]) {
      expect((await handleReply('p1', auth, 'Sneaky', deps)).status).toBe(403)
    }
    expect((await store.get('p1'))!.reply).toBeNull()
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('3. pending, rejected and removed notes and removal requests get 409', async () => {
    const t = await review('p1')
    for (const o of [
      { status: 'pending' as const }, { status: 'rejected' as const }, { status: 'removed' as const },
      { status: 'approved' as const, removalRequest: true }, { status: 'pending' as const, removalRequest: true },
    ]) {
      const { deps, store, dispatch } = setup([seed(o)])
      expect((await handleReply('p1', { t }, 'Hello', deps)).status, JSON.stringify(o)).toBe(409)
      expect((await store.get('p1'))!.reply).toBeNull()
      expect(dispatch).not.toHaveBeenCalled()
    }
    expect((await handleReply('nope', { t: await review('nope') }, 'x', setup([]).deps)).status).toBe(404)
  })

  it('4. saving an empty (or whitespace-only) reply deletes it and rebuilds', async () => {
    const { deps, store, dispatch } = setup([seed({ reply: 'Old', replyAt: '2026-12-22T00:00:00Z' })])
    const res = await handleReply('p1', { t: await review('p1') }, '  \r\n ', deps)
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('Reply deleted.')
    expect(await store.get('p1')).toMatchObject({ reply: null, replyAt: null })
    expect(dispatch).toHaveBeenCalledTimes(1)
  })

  it('5. 1,501 characters is 400; exactly 1,500 after CRLF normalization is accepted even when the raw text is longer', async () => {
    const t = await review('p1')
    const store1 = async (text: string) => {
      const s = setup([seed({})])
      const res = await handleReply('p1', { t }, text, s.deps)
      return { res, post: (await s.store.get('p1'))!, dispatch: s.dispatch }
    }
    const over = await store1('a'.repeat(1501))
    expect(over.res.status).toBe(400)
    expect(over.post.reply).toBeNull()
    expect(over.dispatch).not.toHaveBeenCalled()
    // 1,501 once CRLF counts as one character, though 1,551 raw
    expect((await store1('a'.repeat(1450) + '\r\nb'.repeat(51))).res.status).toBe(400)
    // exactly 1,500 after normalization, 1,550 raw
    const crlf = 'a'.repeat(1400) + '\r\nb'.repeat(50)
    expect(crlf.length).toBe(1550)
    const ok = await store1(crlf)
    expect(ok.res.status).toBe(200)
    expect(ok.post.reply).not.toContain('\r')
    expect(ok.post.reply!.length).toBe(1500)
    // a plain 1,500
    const plain = await store1('a'.repeat(1500))
    expect(plain.res.status).toBe(200)
    expect(plain.post.reply!.length).toBe(1500)
  })

  it('6. GET /posts includes the reply; a note without one has reply null', async () => {
    const { deps } = setup([
      seed({ id: 'with', created: '2026-12-22T00:00:00Z', reply: 'We are glad.', replyAt: '2026-12-23T08:00:00Z' }),
      seed({ id: 'without', created: '2026-12-21T00:00:00Z' }),
      seed({ id: 'zh', created: '2026-12-20T00:00:00Z', reply: '謝謝您的來信', replyAt: '2026-12-23T08:00:00Z' }),
    ])
    const res = await handleList(new Request('https://x/posts'), { ...deps, publicBase: 'https://notes-api.alephco.io' } as never)
    const body = (await res.json()) as Record<string, unknown>[]
    expect(body[0].reply).toEqual({ message: 'We are glad.', at: '2026-12-23T08:00:00Z', lang: 'en' })
    expect(body[2].reply).toEqual({ message: '謝謝您的來信', at: '2026-12-23T08:00:00Z', lang: 'zh-Hant' })
    expect(body[1].reply).toBeNull()
    expect(body[2].id).toBe('zh')
    expect(Object.keys(body[0]).sort()).toEqual(['created', 'id', 'lang', 'message', 'name', 'photoUrl', 'relation', 'reply'])
  })

  it('9. removing a note deletes its reply with it, so it is gone from GET /posts', async () => {
    const { deps, store } = setup([seed({ reply: 'Kind words', replyAt: '2026-12-22T00:00:00Z' })])
    const { handleAction } = await import('../src/review')
    expect((await handleAction('p1', 'remove', { t: await review('p1') }, deps)).status).toBe(200)
    expect(await store.get('p1')).toMatchObject({ status: 'removed', reply: null, replyAt: null })
    const res = await handleList(new Request('https://x/posts'), { ...deps, publicBase: 'https://x' } as never)
    expect(await res.json()).toEqual([])
  })

  it('shows the reply form (prefilled, escaped) on the review page and the admin list for approved posts only', async () => {
    const t = await review('p1')
    const a = await admin()
    const { deps } = setup([
      seed({ reply: '<b>"hi"</b> & more', replyAt: '2026-12-22T00:00:00Z' }),
      seed({ id: 'p2', status: 'pending' }),
    ])
    const page = await (await handleReviewPage('p1', { t }, deps)).text()
    expect(page).toContain(`action="/review/p1/reply?t=${t}"`)
    expect(page).toContain('name="reply"')
    expect(page).toContain('Save reply')
    expect(page).toContain('&lt;b&gt;&quot;hi&quot;&lt;/b&gt; &amp; more')
    expect(page).not.toContain('<b>"hi"')
    const list = await (await handleAdminPage({ a }, deps)).text()
    expect(list).toContain(`action="/review/p1/reply?a=${a}"`)
    expect(list).not.toContain('/review/p2/reply')
  })

  it('POST /review/:id/reply is routed and reads the form field', async () => {
    const { deps, store } = setup([seed({})])
    const t = await review('p1')
    const body = new URLSearchParams({ reply: 'Line one\r\nLine two' })
    const res = await route(
      new Request(`https://notes-api.alephco.io/review/p1/reply?t=${t}`, { method: 'POST', body, headers: { 'Content-Length': String(body.toString().length) } }),
      { ...deps, publicBase: 'x' } as never,
    )
    expect(res.status).toBe(200)
    expect((await store.get('p1'))!.reply).toBe('Line one\nLine two')
    const get = await route(new Request(`https://notes-api.alephco.io/review/p1/reply?t=${t}`), { ...deps, publicBase: 'x' } as never)
    expect(get.status).toBe(404)
  })

  it('a request without a reply field, or with an unreadable body, is 400 and never deletes the reply', async () => {
    const { deps, store, dispatch } = setup([seed({ reply: 'Keep me', replyAt: '2026-12-22T00:00:00Z' })])
    const t = await review('p1')
    const url = `https://notes-api.alephco.io/review/p1/reply?t=${t}`
    const full = { ...deps, publicBase: 'x' } as never
    const inits: RequestInit[] = [
      { method: 'POST', body: 'other=x', headers: { 'Content-Length': '7', 'Content-Type': 'application/x-www-form-urlencoded' } },
      { method: 'POST', headers: { 'Content-Length': '0' } },
      { method: 'POST', body: '{"reply":""}', headers: { 'Content-Length': '12', 'Content-Type': 'application/json' } },
    ]
    for (const init of inits) {
      expect((await route(new Request(url, init), full)).status).toBe(400)
    }
    expect((await store.get('p1'))!.reply).toBe('Keep me')
    expect(dispatch).not.toHaveBeenCalled()
    // an explicitly present empty field does delete
    const res = await route(new Request(url, { method: 'POST', body: 'reply=', headers: { 'Content-Length': '6', 'Content-Type': 'application/x-www-form-urlencoded' } }), full)
    expect(res.status).toBe(200)
    expect((await store.get('p1'))!.reply).toBeNull()
  })

  it('the reply route checks the token before reading the body, and caps the body at 16 KB', async () => {
    const { deps, store, dispatch } = setup([seed({})])
    const full = { ...deps, publicBase: 'x' } as never
    const t = await review('p1')
    const readBody = vi.spyOn(Request.prototype, 'formData')
    const huge = 'reply=' + 'a'.repeat(100_000)
    const post = (q: string, headers: Record<string, string>, body: string = 'reply=x') =>
      route(new Request(`https://notes-api.alephco.io/review/p1/reply?${q}`, { method: 'POST', body, headers }), full)
    const form = 'application/x-www-form-urlencoded'
    // unauthorized: 403 whatever the body, and the body is never parsed
    expect((await post('t=junk', { 'Content-Type': form, 'Content-Length': String(huge.length) }, huge)).status).toBe(403)
    expect((await post(`t=${await review('other')}`, { 'Content-Type': form }, 'reply=x')).status).toBe(403)
    expect((await post('', { 'Content-Type': form })).status).toBe(403)
    expect(readBody).not.toHaveBeenCalled()
    // authorized but oversize, or no length at all: 413, still not parsed
    expect((await post(`t=${t}`, { 'Content-Type': form, 'Content-Length': String(huge.length) }, huge)).status).toBe(413)
    expect((await post(`t=${t}`, { 'Content-Type': form })).status).toBe(413)
    expect((await post(`t=${t}`, { 'Content-Type': form, 'Content-Length': '16385' })).status).toBe(413)
    expect(readBody).not.toHaveBeenCalled()
    expect((await store.get('p1'))!.reply).toBeNull()
    expect(dispatch).not.toHaveBeenCalled()
    // exactly at the cap is read
    expect((await post(`t=${t}`, { 'Content-Type': form, 'Content-Length': '16384' })).status).toBe(200)
    expect(readBody).toHaveBeenCalledTimes(1)
    readBody.mockRestore()
  })
})
