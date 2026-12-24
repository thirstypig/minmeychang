import type { D1Like, Post, PostStatus } from './types'

export interface PostStore {
  /** Atomically inserts unless `ipHash` already has `limit` posts created since `sinceIso`. False when over the limit. */
  insertIfUnderLimit(p: Post, sinceIso: string, limit: number): Promise<boolean>
  get(id: string): Promise<Post | null>
  /** Approved, non-removal-request posts, newest first. */
  listApproved(): Promise<Post[]>
  /** Posts with one status (including removal requests), newest first. For the admin page. */
  listByStatus(s: PostStatus): Promise<Post[]>
  /** Records the decision and clears the stored IP hash: it is kept only while a post is pending. */
  setStatus(id: string, s: PostStatus, at: string): Promise<void>
  /** Stores the family's reply and when it was written, or clears both with nulls. */
  setReply(id: string, text: string | null, iso: string | null): Promise<void>
  deleteRow(id: string): Promise<void>
  /** Rejected/removed posts decided before `iso`. The caller deletes the R2 object first, then the row. */
  listExpired(iso: string): Promise<{ id: string; photoKey: string | null }[]>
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
  ip_hash: string | null
  decided_at: string | null
  reply: string | null
  reply_at: string | null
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
  reply: r.reply,
  replyAt: r.reply_at,
})

export function d1Store(db: D1Like): PostStore {
  return {
    async insertIfUnderLimit(p, sinceIso, limit) {
      const r = await db
        .prepare(
          'INSERT INTO posts (id, created, name, relation, message, lang, photo_key, status, removal_request, ip_hash, decided_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM posts WHERE ip_hash = ? AND created >= ?) < ?',
        )
        .bind(p.id, p.created, p.name, p.relation, p.message, p.lang, p.photoKey, p.status, p.removalRequest ? 1 : 0, p.ipHash, p.decidedAt, p.ipHash, sinceIso, limit)
        .run()
      return (r.meta?.changes ?? 0) > 0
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
    async listByStatus(s) {
      const { results } = await db.prepare('SELECT * FROM posts WHERE status = ? ORDER BY created DESC').bind(s).all<Row>()
      return results.map(fromRow)
    },
    async setStatus(id, s, at) {
      // A removed note takes its reply with it.
      const clearReply = s === 'removed' ? ', reply = NULL, reply_at = NULL' : ''
      await db.prepare(`UPDATE posts SET status = ?, decided_at = ?, ip_hash = NULL${clearReply} WHERE id = ?`).bind(s, at, id).run()
    },
    async setReply(id, text, iso) {
      await db.prepare('UPDATE posts SET reply = ?, reply_at = ? WHERE id = ?').bind(text, iso, id).run()
    },
    async deleteRow(id) {
      await db.prepare('DELETE FROM posts WHERE id = ?').bind(id).run()
    },
    async listExpired(iso) {
      const { results } = await db
        .prepare("SELECT id, photo_key FROM posts WHERE status IN ('rejected', 'removed') AND decided_at < ?")
        .bind(iso)
        .all<{ id: string; photo_key: string | null }>()
      return results.map((r) => ({ id: r.id, photoKey: r.photo_key }))
    },
  }
}
