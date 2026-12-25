import { describe, expect, it, vi } from 'vitest'
import { runExpiry } from '../src/expiry'
import type { Post, R2Like } from '../src/types'
import { memoryStore } from './memory-store'
import { dispatchDeploy } from '../src/rebuild'

const old = (id: string, photoKey: string | null): Post => ({
  id, created: 'x', name: 'n', relation: 'r', message: 'm', lang: 'en', photoKey, status: 'rejected',
  removalRequest: false, ipHash: 'h', decidedAt: '2026-01-01T00:00:00.000Z', reply: null, replyAt: null,
})

describe('runExpiry', () => {
  it('deletes the photo then the row; a failed R2 delete keeps the row for the next run', async () => {
    const store = memoryStore([old('a', 'photos/a.jpg'), old('b', 'photos/b.jpg'), old('c', null)])
    const deleted: string[] = []
    const photos = {
      delete: vi.fn(async (k: string) => { if (k === 'photos/b.jpg') throw new Error('r2 down'); deleted.push(k) }),
    } as unknown as R2Like
    const n = await runExpiry(store, photos, new Date('2026-12-24T00:00:00Z'))
    expect(n).toBe(2)
    expect(deleted).toEqual(['photos/a.jpg'])
    expect(store.all().map((p) => p.id)).toEqual(['b'])
  })
})

describe('dispatchDeploy', () => {
  it('POSTs a workflow_dispatch for main and reports ok', async () => {
    const f = vi.fn(async () => new Response(null, { status: 204 }))
    const r = await dispatchDeploy(f as unknown as typeof fetch, 'tok')
    expect(r).toEqual({ ok: true, status: 204 })
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.github.com/repos/thirstypig/minmeychang/actions/workflows/deploy.yml/dispatches')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ ref: 'main' })
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok')
  })
  it('reports not ok on failure or a thrown fetch', async () => {
    expect((await dispatchDeploy((async () => new Response('no', { status: 403 })) as typeof fetch, 't')).ok).toBe(false)
    expect(await dispatchDeploy((async () => { throw new Error('net') }) as typeof fetch, 't')).toEqual({ ok: false, status: 0 })
  })
})

describe('memory store setStatus', () => {
  it('clears ipHash like the D1 store does', async () => {
    const store = memoryStore([{ ...old('a', null), status: 'pending', decidedAt: null }])
    await store.setStatus('a', 'approved', '2026-12-24T00:00:00.000Z')
    expect((await store.get('a'))?.ipHash).toBeNull()
  })
})
