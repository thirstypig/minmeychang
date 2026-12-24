import type { D1Like, Post, PostStatus } from './types'

export interface PostStore {
  insert(p: Post): Promise<void>
  get(id: string): Promise<Post | null>
  /** Approved, non-removal-request posts, newest first. */
  listApproved(): Promise<Post[]>
  setStatus(id: string, s: PostStatus, at: string): Promise<void>
  countSince(ipHash: string, sinceIso: string): Promise<number>
  /** Deletes rejected/removed posts decided before `iso`; returns their photo keys. */
  purgeDecidedBefore(iso: string): Promise<string[]>
}

type Row = {
  id: string
  created: string
  name: string
  relation: string
  message: string
  lang: 'en' | 'zh-Hant'
  photo_key: string | null
  status: PostStatus
  removal_request: number
  ip_hash: string
  decided_at: string | null
}

const fromRow = (r: Row): Post => ({
  id: r.id,
  created: r.created,
  name: r.name,
  relation: r.relation,
  message: r.message,
  lang: r.lang,
  photoKey: r.photo_key,
  status: r.status,
  removalRequest: r.removal_request === 1,
  ipHash: r.ip_hash,
  decidedAt: r.decided_at,
})

export function d1Store(db: D1Like): PostStore {
  return {
    async insert(p) {
      await db
        .prepare(
          'INSERT INTO posts (id, created, name, relation, message, lang, photo_key, status, removal_request, ip_hash, decided_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(p.id, p.created, p.name, p.relation, p.message, p.lang, p.photoKey, p.status, p.removalRequest ? 1 : 0, p.ipHash, p.decidedAt)
        .run()
    },
    async get(id) {
      const r = await db.prepare('SELECT * FROM posts WHERE id = ?').bind(id).first<Row>()
      return r ? fromRow(r) : null
    },
    async listApproved() {
      const { results } = await db
        .prepare("SELECT * FROM posts WHERE status = 'approved' AND removal_request = 0 ORDER BY created DESC")
        .all<Row>()
      return results.map(fromRow)
    },
    async setStatus(id, s, at) {
      await db.prepare('UPDATE posts SET status = ?, decided_at = ? WHERE id = ?').bind(s, at, id).run()
    },
    async countSince(ipHash, sinceIso) {
      const r = await db
        .prepare('SELECT COUNT(*) AS n FROM posts WHERE ip_hash = ? AND created >= ?')
        .bind(ipHash, sinceIso)
        .first<{ n: number }>()
      return r?.n ?? 0
    },
    async purgeDecidedBefore(iso) {
      const { results } = await db
        .prepare("SELECT photo_key FROM posts WHERE status IN ('rejected', 'removed') AND decided_at < ? AND photo_key IS NOT NULL")
        .bind(iso)
        .all<{ photo_key: string }>()
      await db
        .prepare("DELETE FROM posts WHERE status IN ('rejected', 'removed') AND decided_at < ?")
        .bind(iso)
        .run()
      return results.map((r) => r.photo_key)
    },
  }
}
