import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { d1Store } from '../src/store'
import type { D1Like, D1StatementLike, Post } from '../src/types'

// node:sqlite prints an ExperimentalWarning on first load. Drop only that one
// warning (everything else still prints) before importing the module.
const originalEmit = process.emitWarning
process.emitWarning = ((w: unknown, ...rest: unknown[]) => {
  const msg = typeof w === 'string' ? w : (w as Error)?.message
  if (typeof msg === 'string' && msg.includes('SQLite')) return
  return (originalEmit as (...a: unknown[]) => void).call(process, w, ...rest)
}) as typeof process.emitWarning
const { DatabaseSync } = await import('node:sqlite')
process.emitWarning = originalEmit

function adapter(db: InstanceType<typeof DatabaseSync>): D1Like {
  const stmt = (sql: string, values: unknown[] = []): D1StatementLike => ({
    bind: (...v) => stmt(sql, v),
    async run() {
      const r = db.prepare(sql).run(...(values as never[]))
      return { success: true, meta: { changes: Number(r.changes) } }
    },
    async first<T>() {
      return (db.prepare(sql).get(...(values as never[])) as T | undefined) ?? null
    },
    async all<T>() {
      return { results: db.prepare(sql).all(...(values as never[])) as T[] }
    },
  })
  return { prepare: (sql) => stmt(sql) }
}

const post = (o: Partial<Post>): Post => ({
  id: 'p',
  created: '2026-12-01T00:00:00.000Z',
  name: 'N',
  relation: 'R',
  message: 'M',
  lang: 'en',
  photoKey: null,
  status: 'pending',
  removalRequest: false,
  ipHash: 'ip1',
  decidedAt: null,
  reply: null,
  replyAt: null,
  ...o,
})

let store: ReturnType<typeof d1Store>
beforeAll(() => {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'))
  store = d1Store(adapter(db))
})

describe('d1Store against schema.sql', () => {
  it('insertIfUnderLimit inserts, round-trips every field, and enforces the limit per ip', async () => {
    const since = '2026-11-30T00:00:00.000Z'
    const full = post({ id: 'a', photoKey: 'photos/a.jpg', removalRequest: true, lang: 'zh-Hant', ipHash: 'rl' })
    expect(await store.insertIfUnderLimit(full, since, 2)).toBe(true)
    expect(await store.get('a')).toEqual(full)
    expect(await store.insertIfUnderLimit(post({ id: 'b', ipHash: 'rl' }), since, 2)).toBe(true)
    expect(await store.insertIfUnderLimit(post({ id: 'c', ipHash: 'rl' }), since, 2)).toBe(false)
    expect(await store.get('c')).toBeNull()
    expect(await store.insertIfUnderLimit(post({ id: 'd', ipHash: 'other' }), since, 2)).toBe(true)
    // posts older than the window do not count
    expect(await store.insertIfUnderLimit(post({ id: 'e', ipHash: 'rl' }), '2026-12-02T00:00:00.000Z', 2)).toBe(true)
    expect(await store.get('missing')).toBeNull()
  })

  it('listApproved: approved only, no removal requests, newest first', async () => {
    const ins = (o: Partial<Post>) => store.insertIfUnderLimit(post({ ipHash: 'list', ...o }), '0', 100)
    await ins({ id: 'l-old', status: 'approved', created: '2026-12-02T00:00:00.000Z' })
    await ins({ id: 'l-new', status: 'approved', created: '2026-12-05T00:00:00.000Z' })
    await ins({ id: 'l-pend', status: 'pending', created: '2026-12-06T00:00:00.000Z' })
    await ins({ id: 'l-rej', status: 'rejected', created: '2026-12-07T00:00:00.000Z' })
    await ins({ id: 'l-rem', status: 'removed', created: '2026-12-08T00:00:00.000Z' })
    await ins({ id: 'l-rr', status: 'approved', removalRequest: true, created: '2026-12-09T00:00:00.000Z' })
    const ids = (await store.listApproved()).map((p) => p.id).filter((i) => i.startsWith('l-'))
    expect(ids).toEqual(['l-new', 'l-old'])
  })

  it('setStatus clears the stored IP hash', async () => {
    await store.insertIfUnderLimit(post({ id: 'ip-clear', ipHash: 'to-clear' }), '0', 100)
    expect((await store.get('ip-clear'))?.ipHash).toBe('to-clear')
    await store.setStatus('ip-clear', 'rejected', '2026-12-10T00:00:00.000Z')
    expect((await store.get('ip-clear'))?.ipHash).toBeNull()
  })

  it('setStatus updates status and decidedAt', async () => {
    await store.insertIfUnderLimit(post({ id: 's1', ipHash: 'st' }), '0', 100)
    await store.setStatus('s1', 'approved', '2026-12-10T00:00:00.000Z')
    expect(await store.get('s1')).toMatchObject({ status: 'approved', decidedAt: '2026-12-10T00:00:00.000Z' })
  })

  it('listExpired returns rejected/removed decided before the cutoff; deleteRow removes one row', async () => {
    const ins = (o: Partial<Post>) => store.insertIfUnderLimit(post({ ipHash: 'exp', ...o }), '0', 100)
    await ins({ id: 'x-rej-old', status: 'rejected', decidedAt: '2026-01-01T00:00:00.000Z', photoKey: 'photos/x1.jpg' })
    await ins({ id: 'x-rem-old', status: 'removed', decidedAt: '2026-01-02T00:00:00.000Z' })
    await ins({ id: 'x-rej-new', status: 'rejected', decidedAt: '2026-12-20T00:00:00.000Z' })
    await ins({ id: 'x-app-old', status: 'approved', decidedAt: '2026-01-01T00:00:00.000Z' })
    await ins({ id: 'x-pend', status: 'pending' })
    const exp = (await store.listExpired('2026-12-01T00:00:00.000Z')).filter((e) => e.id.startsWith('x-'))
    expect(exp.sort((a, b) => a.id.localeCompare(b.id))).toEqual([
      { id: 'x-rej-old', photoKey: 'photos/x1.jpg' },
      { id: 'x-rem-old', photoKey: null },
    ])
    await store.deleteRow('x-rej-old')
    expect(await store.get('x-rej-old')).toBeNull()
    expect(await store.get('x-rem-old')).not.toBeNull()
  })
})

describe('d1Store replies', () => {
  it('setReply stores and clears; listApproved returns it; removing the note clears it', async () => {
    await store.insertIfUnderLimit(post({ id: 'rp1', ipHash: 'rp', status: 'approved' }), '0', 100)
    await store.setReply('rp1', 'Thank you', '2026-12-24T00:00:00.000Z')
    expect(await store.get('rp1')).toMatchObject({ reply: 'Thank you', replyAt: '2026-12-24T00:00:00.000Z' })
    expect((await store.listApproved()).find((p) => p.id === 'rp1')).toMatchObject({ reply: 'Thank you' })
    await store.setReply('rp1', null, null)
    expect(await store.get('rp1')).toMatchObject({ reply: null, replyAt: null })
    await store.setReply('rp1', 'Again', '2026-12-24T00:00:00.000Z')
    await store.setStatus('rp1', 'removed', '2026-12-25T00:00:00.000Z')
    expect(await store.get('rp1')).toMatchObject({ status: 'removed', reply: null, replyAt: null })
  })
})
