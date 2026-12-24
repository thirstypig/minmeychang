import { describe, expect, it } from 'vitest'
import { LIMITS, detectLang, validatePost } from '../src/validate'

const good = { name: 'Amy', relation: 'Former student', message: 'Thank you', consent: 'yes', website: '' }
const jpeg = { type: 'image/jpeg', size: 1000 }

function errorsOf(fields: Record<string, string>, photo: { type: string; size: number } | null = null) {
  const r = validatePost(fields, photo)
  return r.ok ? [] : r.errors
}

describe('validatePost', () => {
  it('rejects a 61-character name', () => {
    expect(errorsOf({ ...good, name: 'a'.repeat(61) })).toContain('name')
  })
  it('rejects an 81-character relationship', () => {
    expect(errorsOf({ ...good, relation: 'a'.repeat(81) })).toContain('relation')
  })
  it('rejects a 1,501-character note', () => {
    expect(errorsOf({ ...good, message: 'a'.repeat(1501) })).toContain('message-long')
  })
  it('counts a CRLF line break as one character, as the browser does', () => {
    const fits = 'a\r\n'.repeat(700) + 'b'.repeat(100) // 1,500 characters in the browser, 2,200 raw
    const ok = validatePost({ ...good, message: fits }, null)
    expect(ok.ok).toBe(true)
    expect(ok.ok && ok.value.message).toHaveLength(1500)
    expect(ok.ok && ok.value.message).not.toContain('\r')
    expect(errorsOf({ ...good, message: 'a\r\n'.repeat(700) + 'b'.repeat(101) })).toContain('message-long')
  })
  it('turns a lone CR into a newline and normalizes name and relation too', () => {
    const r = validatePost({ ...good, name: 'A\rB', relation: 'x\r\ny', message: 'm\rn' }, null)
    expect(r.ok && [r.value.name, r.value.relation, r.value.message]).toEqual(['A\nB', 'x\ny', 'm\nn'])
  })
  it('an empty message is message, not message-long', () => {
    expect(errorsOf({ ...good, message: '  ' })).toEqual(['message'])
  })
  it('a removal request needs no consent; a normal note still does', () => {
    expect(errorsOf({ ...good, consent: '', removal: 'yes' })).toEqual([])
    expect(errorsOf({ ...good, consent: '' })).toContain('consent')
  })
  it('accepts exactly the limits', () => {
    const r = validatePost(
      { ...good, name: 'a'.repeat(LIMITS.name), relation: 'b'.repeat(LIMITS.relation), message: 'c'.repeat(LIMITS.message) },
      { type: 'image/jpeg', size: LIMITS.photoBytes },
    )
    expect(r.ok).toBe(true)
  })
  it('rejects empty name and message after trimming', () => {
    expect(errorsOf({ ...good, name: '   ', message: ' ' })).toEqual(expect.arrayContaining(['name', 'message']))
  })
  it('trims values', () => {
    const r = validatePost({ ...good, name: '  Amy  ' }, null)
    expect(r.ok && r.value.name).toBe('Amy')
  })
  it('requires consent=yes', () => {
    expect(errorsOf({ ...good, consent: '' })).toContain('consent')
    expect(errorsOf({ ...good, consent: 'no' })).toContain('consent')
  })
  it('rejects a filled honeypot', () => {
    expect(errorsOf({ ...good, website: 'http://spam' })).toContain('honeypot')
  })
  it('rejects a non-JPEG photo and one over 2,000,000 bytes', () => {
    expect(errorsOf(good, { type: 'image/png', size: 10 })).toContain('photo')
    expect(errorsOf(good, { type: 'image/jpeg', size: 2_000_001 })).toContain('photo')
    expect(errorsOf(good, jpeg)).toEqual([])
  })
  it('removal=yes sets removalRequest', () => {
    const r = validatePost({ ...good, removal: 'yes' }, null)
    expect(r.ok && r.value.removalRequest).toBe(true)
    const r2 = validatePost(good, null)
    expect(r2.ok && r2.value.removalRequest).toBe(false)
  })
})

describe('detectLang', () => {
  it("'謝謝校長' is zh-Hant and 'Thank you' is en", () => {
    expect(detectLang('謝謝校長')).toBe('zh-Hant')
    expect(detectLang('Thank you')).toBe('en')
  })
})
