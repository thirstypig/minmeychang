import type { PostStore } from '../src/store'
import type { Post } from '../src/types'

export function memoryStore(seed: Post[] = []): PostStore & { all(): Post[] } {
  const rows = new Map<string, Post>(seed.map((p) => [p.id, { ...p }]))
  return {
    all: () => [...rows.values()],
    async insertIfUnderLimit(p, sinceIso, limit) {
      const n = [...rows.values()].filter((r) => r.ipHash === p.ipHash && r.created >= sinceIso).length
      if (n >= limit) return false
      rows.set(p.id, { ...p })
      return true
    },
    async get(id) {
      const p = rows.get(id)
      return p ? { ...p } : null
    },
    async listApproved() {
      return [...rows.values()]
        .filter((p) => p.status === 'approved' && !p.removalRequest)
        .sort((a, b) => (a.created < b.created ? 1 : -1))
    },
    async listByStatus(s) {
      return [...rows.values()].filter((p) => p.status === s).sort((a, b) => (a.created < b.created ? 1 : -1))
    },
    async setStatus(id, s, at) {
      const p = rows.get(id)
      if (p) {
        p.status = s
        p.decidedAt = at
        p.ipHash = null
        if (s === 'removed') {
          p.reply = null
          p.replyAt = null
        }
      }
    },
    async setReply(id, text, iso) {
      const p = rows.get(id)
      if (p) {
        p.reply = text
        p.replyAt = iso
      }
    },
    async deleteRow(id) {
      rows.delete(id)
    },
    async listExpired(iso) {
      return [...rows.values()]
        .filter((p) => (p.status === 'rejected' || p.status === 'removed') && p.decidedAt && p.decidedAt < iso)
        .map((p) => ({ id: p.id, photoKey: p.photoKey }))
    },
  }
}
