export const ALLOWED_ORIGIN = 'https://minmeychang.com'

/** CORS headers for the one allowed origin; null for anything else. */
export function corsHeaders(origin: string | null): Headers | null {
  if (origin !== ALLOWED_ORIGIN) return null
  return new Headers({
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  })
}
