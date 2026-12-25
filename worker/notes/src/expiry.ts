import type { PostStore } from './store'
import type { R2Like } from './types'

export const EXPIRY_DAYS = 30

/** Deletes rejected/removed posts older than 30 days: R2 object first, then the row. Returns rows deleted. */
export async function runExpiry(store: PostStore, photos: R2Like, now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - EXPIRY_DAYS * 86_400_000).toISOString()
  let deleted = 0
  for (const { id, photoKey } of await store.listExpired(cutoff)) {
    try {
      if (photoKey) await photos.delete(photoKey)
      await store.deleteRow(id)
      deleted++
    } catch (e) {
      console.error(`notes: expiry skipped ${id} (${e instanceof Error ? e.message : String(e)})`)
    }
  }
  console.log(`notes: expiry removed ${deleted} post(s)`)
  return deleted
}
