import { describe, expect, it, vi } from 'vitest'
import { handleAction, handleAdminPage, handleReviewPage, handleReviewPhoto, type ReviewDeps } from '../src/review'
import { signLink } from '../src/sign'
import type { Post, R2Like } from '../src/types'
import { memoryStore } from './memory-store'

const NOW = new Date('2026-12-24T12:00:00Z')
const keys = { '1': 'k-one' }
const seed = (o: Partial<Post>): Post => ({
  id: 'p1', created: '2026-12-20T00:00:00Z', name: 'Amy', relation: 'Friend', message: 'Hello there', lang: 'en',
  photoKey: null, status: 'pending', removalRequest: false, ipHash: 'h', decidedAt: null, reply: null, replyAt: null, ...o,
})

function setup(posts: Post[], dispatchOk = true, objs: Record<string, Uint8Array> = {}) {
  const photos: R2Like = {
    async put() {}, async delete() {},
    async get(k) { const v = objs[k]; return v ? { body: new Blob([v.slice().buffer as ArrayBuffer]).stream() } : null },
  }
  const store = memoryStore(posts)
  const dispatch = vi.fn(async () => ({ ok: dispatchOk }))
  const deps: ReviewDeps = { store, photos, keys, now: () => NOW, dispatch }
  return { deps, store, dispatch }
}
const review = (id: string) => signLink('review', id, keys, NOW)
const admin = () => signLink('admin', 'all', keys, NOW)

describe('review page', () => {
  it('GET review with a valid token shows the post and three forms posting to /review/:id/*', async () => {
    const { deps } = setup([seed({})])
    const t = await review('p1')
    const res = await handleReviewPage('p1', { t }, deps)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('Hello there')
    expect(html).toContain('Friend')
    for (const a of ['approve', 'reject']) expect(html).toContain(`action="/review/p1/${a}?t=${t}"`)
    expect(html).toContain('method="post"')
    // pending post: remove is not offered (needs approved)
    const { deps: d2 } = setup([seed({ status: 'approved' })])
    expect(await (await handleReviewPage('p1', { t }, d2)).text()).toContain('/review/p1/remove?t=')
  })
  it('GET review never changes status', async () => {
    const { deps, store, dispatch } = setup([seed({})])
    await handleReviewPage('p1', { t: await review('p1') }, deps)
    expect((await store.get('p1'))!.status).toBe('pending')
    expect(dispatch).not.toHaveBeenCalled()
  })
  it('a bad token, or another post\'s token, gets 403', async () => {
    const { deps } = setup([seed({})])
    expect((await handleReviewPage('p1', { t: 'junk' }, deps)).status).toBe(403)
    expect((await handleReviewPage('p1', { t: await review('other') }, deps)).status).toBe(403)
    expect((await handleReviewPage('p1', {}, deps)).status).toBe(403)
  })
  it('HTML-escapes visitor text', async () => {
    const { deps } = setup([seed({ name: '<script>alert(1)</script>', message: '<img src=x onerror="a()"> & \'q\'' })])
    const html = await (await handleReviewPage('p1', { t: await review('p1') }, deps)).text()
    expect(html).not.toContain('<script>alert')
    expect(html).not.toContain('<img src=x')
    expect(html).toContain('&lt;script&gt;')
    expect(html).toContain('&amp;')
    const a = await (await handleAdminPage({ a: await admin() }, setup([seed({ name: '<script>x</script>' })]).deps)).text()
    expect(a).not.toContain('<script>x')
  })
  it('shows a pending photo through the review photo route, not the public one', async () => {
    const { deps } = setup([seed({ photoKey: 'photos/p1.jpg' })], true, { 'photos/p1.jpg': new Uint8Array([1, 2, 3]) })
    const t = await review('p1')
    const html = await (await handleReviewPage('p1', { t }, deps)).text()
    expect(html).toContain(`src="/review/p1/photo?t=${t}"`)
    const ok = await handleReviewPhoto('p1', { t }, deps)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('Content-Type')).toBe('image/jpeg')
    expect((await handleReviewPhoto('p1', { t: 'bad' }, deps)).status).toBe(403)
  })
})

describe('actions', () => {
  it('POST approve with a bad token gets 403 and changes nothing', async () => {
    const { deps, store, dispatch } = setup([seed({})])
    const res = await handleAction('p1', 'approve', { t: 'bad' }, deps)
    expect(res.status).toBe(403)
    expect((await store.get('p1'))!.status).toBe('pending')
    expect(dispatch).not.toHaveBeenCalled()
  })
  it('approve sets approved and calls dispatch once', async () => {
    const { deps, store, dispatch } = setup([seed({})])
    const res = await handleAction('p1', 'approve', { t: await review('p1') }, deps)
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('The page will update in a few minutes')
    expect(await store.get('p1')).toMatchObject({ status: 'approved', decidedAt: NOW.toISOString() })
    expect(dispatch).toHaveBeenCalledTimes(1)
  })
  it('reject does not rebuild', async () => {
    const { deps, store, dispatch } = setup([seed({})])
    expect((await handleAction('p1', 'reject', { t: await review('p1') }, deps)).status).toBe(200)
    expect((await store.get('p1'))!.status).toBe('rejected')
    expect(dispatch).not.toHaveBeenCalled()
  })
  it('remove on an approved post sets removed and calls dispatch', async () => {
    const { deps, store, dispatch } = setup([seed({ status: 'approved' })])
    await handleAction('p1', 'remove', { t: await review('p1') }, deps)
    expect((await store.get('p1'))!.status).toBe('removed')
    expect(dispatch).toHaveBeenCalledTimes(1)
  })
  it('a failed dispatch still approves and the page says it did not start rebuilding', async () => {
    const { deps, store } = setup([seed({})], false)
    const html = await (await handleAction('p1', 'approve', { t: await review('p1') }, deps)).text()
    expect((await store.get('p1'))!.status).toBe('approved')
    expect(html).toContain('The site did not start rebuilding; it will catch up at the next update')
    deps.dispatch = vi.fn(async () => { throw new Error('boom') })
    const { deps: d2, store: s2 } = setup([seed({})])
    d2.dispatch = deps.dispatch
    const h2 = await (await handleAction('p1', 'approve', { t: await review('p1') }, d2)).text()
    expect((await s2.get('p1'))!.status).toBe('approved')
    expect(h2).toContain('did not start rebuilding')
  })
  it('actions follow allowed transitions only', async () => {
    const t = await review('p1')
    for (const [status, action, removalRequest] of [
      ['rejected', 'approve', false], ['removed', 'approve', false], ['pending', 'approve', true],
      ['pending', 'remove', false], ['approved', 'reject', false],
    ] as const) {
      const { deps, store, dispatch } = setup([seed({ status, removalRequest })])
      const res = await handleAction('p1', action, { t }, deps)
      expect(res.status, `${status} ${action}`).toBe(409)
      expect((await store.get('p1'))!.status).toBe(status)
      expect(dispatch).not.toHaveBeenCalled()
    }
  })
  it('repeating the action a post is already in (a double tap) says so with 200 and does not rebuild again', async () => {
    const t = await review('p1')
    for (const [status, action, removalRequest, title] of [
      ['approved', 'approve', false, 'Already approved'],
      ['rejected', 'reject', false, 'Already rejected'],
      ['rejected', 'reject', true, 'Already handled'],
      ['removed', 'remove', false, 'Already removed'],
    ] as const) {
      const { deps, store, dispatch } = setup([seed({ status, removalRequest, decidedAt: '2026-12-21T00:00:00Z' })])
      const res = await handleAction('p1', action, { t }, deps)
      expect(res.status, `${status} ${action}`).toBe(200)
      expect(await res.text()).toContain(title)
      const after = (await store.get('p1'))!
      expect(after.status).toBe(status)
      expect(after.decidedAt).toBe('2026-12-21T00:00:00Z')
      expect(dispatch).not.toHaveBeenCalled()
    }
  })
  it('a removal request can be marked handled (reject)', async () => {
    const { deps, store } = setup([seed({ removalRequest: true })])
    expect((await handleAction('p1', 'reject', { t: await review('p1') }, deps)).status).toBe(200)
    expect((await store.get('p1'))!.status).toBe('rejected')
  })
  it('an unknown post gets 404 and an admin token authorizes any post', async () => {
    const { deps, store } = setup([seed({})])
    expect((await handleAction('nope', 'approve', { t: await review('nope') }, deps)).status).toBe(404)
    expect((await handleAction('p1', 'approve', { a: await admin() }, deps)).status).toBe(200)
    expect((await store.get('p1'))!.status).toBe('approved')
  })
})

describe('admin page', () => {
  it('lists pending and approved with a valid admin token', async () => {
    const { deps } = setup([seed({ id: 'a', name: 'Pend' }), seed({ id: 'b', name: 'Appr', status: 'approved' }), seed({ id: 'c', name: 'Rejd', status: 'rejected' })])
    const a = await admin()
    const res = await handleAdminPage({ a }, deps)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('Pend')
    expect(html).toContain('Appr')
    expect(html).not.toContain('Rejd')
    expect(html).toContain(`/review/a/approve?a=${a}`)
    expect(html).toContain(`/review/b/remove?a=${a}`)
  })
  it('a review token gets 403', async () => {
    const { deps } = setup([seed({})])
    expect((await handleAdminPage({ a: await review('all') }, deps)).status).toBe(403)
    expect((await handleAdminPage({ a: await review('p1') }, deps)).status).toBe(403)
    expect((await handleAdminPage({}, deps)).status).toBe(403)
  })
})
