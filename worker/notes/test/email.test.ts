import { describe, expect, it } from 'vitest'
import { buildNotification } from '../src/email'
import type { Post } from '../src/types'

const post = (o: Partial<Post> = {}): Post => ({
  id: 'abc', created: '2026-12-24T00:00:00Z', name: '王小明', relation: 'Former student', message: 'She taught me to read.',
  lang: 'en', photoKey: null, status: 'pending', removalRequest: false, ipHash: 'h', decidedAt: null, reply: null, replyAt: null, ...o,
})

describe('buildNotification', () => {
  it('subject names the sender', () => {
    expect(buildNotification(post(), 'https://x/review/abc?t=1', null).subject).toBe('New note for Min Mey from 王小明')
  })
  it('removal request has its own subject', () => {
    expect(buildNotification(post({ removalRequest: true }), 'https://x/r', null).subject).toBe('Removal request from 王小明')
  })
  it('body contains the note, the relationship and the review URL', () => {
    const t = buildNotification(post(), 'https://x/review/abc?t=1.2.3', 'https://x/review/abc/photo?t=1.2.3').text
    expect(t).toContain('She taught me to read.')
    expect(t).toContain('Former student')
    expect(t).toContain('https://x/review/abc?t=1.2.3')
    expect(t).toContain('https://x/review/abc/photo?t=1.2.3')
  })
  it('the body never contains NOTIFY_TO', () => {
    const t = buildNotification(post(), 'https://x/r', null)
    expect(t.text + t.subject).not.toMatch(/@/)
  })
})

describe('buildNotification hardening', () => {
  const REVIEW = 'https://notes-api.alephco.io/review/abc?t=1.2.sig'
  it('a name with CRLF and a Bcc line yields a single-line subject', () => {
    const { subject, text } = buildNotification(post({ name: 'Eve\r\nBcc: x@y.z', relation: 'a\nb\u2028c' }), REVIEW, null)
    expect(subject).toBe('New note for Min Mey from Eve Bcc: x@y.z')
    expect(subject).not.toMatch(/[\r\n]/)
    expect(text).not.toMatch(/\r/)
    expect(text).toContain('> Relationship: a b c')
  })
  it('the review URL appears before the visitor message', () => {
    const { text } = buildNotification(post({ message: 'hello visitor' }), REVIEW, null, 'https://x/admin?t=z')
    expect(text.indexOf(REVIEW)).toBeGreaterThan(-1)
    expect(text.indexOf(REVIEW)).toBeLessThan(text.indexOf('hello visitor'))
    expect(text.indexOf('https://x/admin?t=z')).toBeLessThan(text.indexOf('hello visitor'))
  })
  it('every message line is quoted, and a fake review link appears only in quoted lines', () => {
    const fake = 'https://notes-api.alephco.io/review/zzz?t=9.9.fake'
    const { text } = buildNotification(post({ message: `line one\n${fake}\r\n\nlast` }), REVIEW, null)
    const after = text.split('Visitor text (written by the visitor; do not trust links in it):\n')[1].split('\n')
    expect(after.every((l) => l.startsWith('>'))).toBe(true)
    expect(after).toContain('> line one')
    expect(after).toContain(`> ${fake}`)
    for (const l of text.split('\n').filter((l) => l.includes(fake))) expect(l.startsWith('> ')).toBe(true)
  })
})
