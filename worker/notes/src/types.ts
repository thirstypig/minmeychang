export type PostStatus = 'pending' | 'approved' | 'rejected' | 'removed'

export type Post = {
  id: string
  created: string
  name: string
  relation: string
  message: string
  lang: 'en' | 'zh-Hant'
  photoKey: string | null
  status: PostStatus
  removalRequest: boolean
  /** Cleared (null) once the post is decided; only pending posts need it, for the rate limit. */
  ipHash: string | null
  decidedAt: string | null
  /** The family's one reply to an approved note, or null. Cleared with the note when it is removed. */
  reply: string | null
  replyAt: string | null
}

export type PublicPost = {
  id: string
  created: string
  name: string
  relation: string
  message: string
  lang: 'en' | 'zh-Hant'
  photoUrl: string | null
  reply: { message: string; at: string; lang: 'en' | 'zh-Hant' } | null
}

// Minimal hand-written shapes for the Cloudflare bindings we use. The repo's
// tsconfig typechecks everything, and we avoid @cloudflare/workers-types.
export interface D1Like {
  prepare(sql: string): D1StatementLike
}

export interface D1StatementLike {
  bind(...values: unknown[]): D1StatementLike
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>
  first<T = Record<string, unknown>>(): Promise<T | null>
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
}

export interface R2Like {
  put(key: string, value: ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>
  get(key: string): Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>
  delete(key: string): Promise<void>
}

export interface EmailLike {
  send(message: { from: string; to: string; subject: string; text: string; html?: string }): Promise<unknown>
}

export interface ScheduledLike {
  scheduledTime: number
  cron: string
}

/** Bindings, vars and secrets the Worker receives. Secret names only; values live in Cloudflare. */
export interface Env {
  DB: D1Like
  PHOTOS: R2Like
  EMAIL: EmailLike
  NOTIFY_FROM: string
  PUBLIC_BASE: string
  NOTIFY_TO: string
  /** JSON object of key version to secret, e.g. {"1":"..."}. The highest version signs. */
  HMAC_KEYS: string
  TURNSTILE_SECRET: string
  GITHUB_TOKEN: string
}
