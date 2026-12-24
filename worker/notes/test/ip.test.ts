import { describe, expect, it } from 'vitest'
import { ipBucket } from '../src/ip'

describe('ipBucket', () => {
  it('keeps the full IPv4 address', () => {
    expect(ipBucket('1.2.3.4')).toBe('1.2.3.4')
    expect(ipBucket('1.2.3.4')).not.toBe(ipBucket('1.2.3.5'))
  })
  it('puts addresses in the same /64 in one bucket and different /64s in different ones', () => {
    expect(ipBucket('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe(ipBucket('2001:db8:1:2::1'))
    expect(ipBucket('2001:db8:1:3::1')).not.toBe(ipBucket('2001:db8:1:2::1'))
    expect(ipBucket('2001:db8:2:2::1')).not.toBe(ipBucket('2001:db8:1:2::1'))
  })
  it('matches compressed, expanded, upper-case and unpadded forms of one address', () => {
    const a = ipBucket('2001:db8::1')
    for (const f of ['2001:0db8:0000:0000:0000:0000:0000:0001', '2001:DB8:0:0:0:0:0:1', '[2001:db8::1]', '2001:db8:0::1', '2001:db8::1%eth0']) {
      expect(ipBucket(f), f).toBe(a)
    }
    expect(a).toBe('2001:0db8:0000:0000::/64')
  })
  it('treats IPv4-mapped IPv6 as the IPv4 address', () => {
    expect(ipBucket('::ffff:1.2.3.4')).toBe('1.2.3.4')
    expect(ipBucket('::FFFF:102:304')).toBe('1.2.3.4')
    expect(ipBucket('0:0:0:0:0:ffff:1.2.3.4')).toBe('1.2.3.4')
  })
  it('returns a stable fallback for garbage and never throws', () => {
    for (const g of ['', 'nope', '1.2.3', '1.2.3.999', '1:2:3', ':::', '1::2::3', 'g::1', '::ffff:1.2.3.999', '1.2.3.4.5', undefined as unknown as string]) {
      expect(ipBucket(g), String(g)).toBe('invalid')
    }
  })
})
