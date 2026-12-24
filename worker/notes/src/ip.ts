/** Normalizes an IP address into the bucket used for rate limiting: the full address for IPv4 (including
 *  IPv4-mapped IPv6), and the /64 prefix for IPv6, since one household or phone carrier holds a whole /64.
 *  Pure and total: any input gives a stable string, and garbage maps to `invalid`. */
export function ipBucket(ip: string): string {
  const s = (ip ?? '').trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/%.*$/, '')
  const v4 = parseV4(s)
  if (v4) return v4
  if (!s.includes(':')) return 'invalid'
  let head = s
  // A trailing dotted quad (::ffff:1.2.3.4) stands for two hextets.
  const m = s.match(/^(.*:)(\d{1,3}(?:\.\d{1,3}){3})$/)
  if (m) {
    const q = parseV4(m[2])
    if (!q) return 'invalid'
    const [a, b, c, d] = q.split('.').map(Number)
    head = m[1] + ((a << 8) | b).toString(16) + ':' + ((c << 8) | d).toString(16)
  }
  const groups = expand(head)
  if (!groups) return 'invalid'
  // IPv4-mapped: ::ffff:a.b.c.d
  if (groups.slice(0, 5).every((g) => g === 0) && groups[5] === 0xffff) {
    return `${groups[6] >> 8}.${groups[6] & 255}.${groups[7] >> 8}.${groups[7] & 255}`
  }
  return groups.slice(0, 4).map((g) => g.toString(16).padStart(4, '0')).join(':') + '::/64'
}

function parseV4(s: string): string | null {
  const parts = s.split('.')
  if (parts.length !== 4) return null
  const nums: number[] = []
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null
    const n = Number(p)
    if (n > 255) return null
    nums.push(n)
  }
  return nums.join('.')
}

function expand(s: string): number[] | null {
  const halves = s.split('::')
  if (halves.length > 2) return null
  const toNums = (part: string): number[] | null => {
    if (part === '') return []
    const out: number[] = []
    for (const h of part.split(':')) {
      if (!/^[0-9a-f]{1,4}$/.test(h)) return null
      out.push(parseInt(h, 16))
    }
    return out
  }
  const left = toNums(halves[0])
  const right = halves.length === 2 ? toNums(halves[1]) : []
  if (!left || !right) return null
  if (halves.length === 1) return left.length === 8 ? left : null
  const fill = 8 - left.length - right.length
  if (fill < 1) return null
  return [...left, ...Array(fill).fill(0), ...right]
}
