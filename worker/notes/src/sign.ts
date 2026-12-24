// Signed, expiring links for moderation. Token = "<keyVersion>.<expiryEpochSeconds>.<signature>".
// The newest (highest-numbered) key signs; any key still listed can verify.

const encoder = new TextEncoder()

function b64url(bytes: ArrayBuffer): string {
  let s = ''
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function mac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ])
  return b64url(await crypto.subtle.sign('HMAC', key, encoder.encode(message)))
}

function payload(action: string, id: string, version: string, expiry: number): string {
  return `${action}:${id}:${version}:${expiry}`
}

function newestVersion(keys: Record<string, string>): string {
  const versions = Object.keys(keys)
  if (versions.length === 0) throw new Error('no signing keys configured')
  return versions.sort((a, b) => Number(b) - Number(a))[0]
}

/** Admin links ride in new-post emails only, so they must outlast a quiet stretch with no posts. */
export const ADMIN_TTL_DAYS = 365

export async function signLink(
  action: 'review' | 'admin',
  id: string,
  keys: Record<string, string>,
  now: Date,
  ttlDays = 30,
): Promise<string> {
  const version = newestVersion(keys)
  const expiry = Math.floor(now.getTime() / 1000) + ttlDays * 86_400
  const sig = await mac(keys[version], payload(action, id, version, expiry))
  return `${version}.${expiry}.${sig}`
}

export async function verifyLink(
  token: string,
  action: 'review' | 'admin',
  id: string,
  keys: Record<string, string>,
  now: Date,
): Promise<boolean> {
  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [version, expiryText, sig] = parts
  const secret = Object.hasOwn(keys, version) ? keys[version] : undefined
  const expiry = Number(expiryText)
  if (secret === undefined || !Number.isInteger(expiry)) return false
  if (Math.floor(now.getTime() / 1000) > expiry) return false
  const expected = await mac(secret, payload(action, id, version, expiry))
  return timingSafeEqual(expected, sig)
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
