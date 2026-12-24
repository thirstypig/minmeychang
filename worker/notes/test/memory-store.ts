import type { PostStore } from '../src/store'
import type { Post } from '../src/types'

export function memoryStore(seed: Post[] = []): PostStore & { all(): Post[] } {
  const rows = new Map<string, Post>(seed.map((p) => [p.id, { ...p }]))
  return {
    all: () => [...rows.values()],
    async insert(p) {
      rows.set(p.id, { ...p })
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
    async setStatus(id, s, at) {
      const p = rows.get(id)
      if (p) {
        p.status = s
        p.decidedAt = at
      }
    },
    async countSince(ipHash, sinceIso) {
      return [...rows.values()].filter((p) => p.ipHash === ipHash && p.created >= sinceIso).length
    },
    async purgeDecidedBefore(iso) {
      const keys: string[] = []
      for (const p of [...rows.values()]) {
        if ((p.status === 'rejected' || p.status === 'removed') && p.decidedAt && p.decidedAt < iso) {
          if (p.photoKey) keys.push(p.photoKey)
          rows.delete(p.id)
        }
      }
      return keys
    },
  }
}
