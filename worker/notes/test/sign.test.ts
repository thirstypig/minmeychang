import { describe, expect, it } from 'vitest'
import { signLink, verifyLink } from '../src/sign'

const now = new Date('2026-12-24T00:00:00Z')
const days = (n: number) => new Date(now.getTime() + n * 86_400_000)
const keys = { '2': 'secret-two', '1': 'secret-one' }

describe('signed links', () => {
  it('a fresh link verifies', async () => {
    const t = await signLink('review', 'abc', keys, now)
    expect(await verifyLink(t, 'review', 'abc', keys, now)).toBe(true)
  })
  it('a tampered id fails', async () => {
    const t = await signLink('review', 'abc', keys, now)
    expect(await verifyLink(t, 'review', 'abd', keys, now)).toBe(false)
  })
  it('a link for another action fails', async () => {
    const t = await signLink('review', 'abc', keys, now)
    expect(await verifyLink(t, 'admin', 'abc', keys, now)).toBe(false)
  })
  it('a link 31 days old fails', async () => {
    const t = await signLink('review', 'abc', keys, now)
    expect(await verifyLink(t, 'review', 'abc', keys, days(31))).toBe(false)
    expect(await verifyLink(t, 'review', 'abc', keys, days(29))).toBe(true)
  })
  it('a link signed with a key no longer listed fails', async () => {
    const t = await signLink('review', 'abc', keys, now)
    expect(await verifyLink(t, 'review', 'abc', { '1': 'secret-one' }, now)).toBe(false)
  })
  it('an older listed key still verifies', async () => {
    const t = await signLink('review', 'abc', { '1': 'secret-one' }, now)
    expect(await verifyLink(t, 'review', 'abc', keys, now)).toBe(true)
  })
  it('garbage tokens fail', async () => {
    expect(await verifyLink('nonsense', 'review', 'abc', keys, now)).toBe(false)
    expect(await verifyLink('', 'review', 'abc', keys, now)).toBe(false)
  })
})
