import { describe, expect, it } from 'vitest'
import { buildNotification } from '../src/email'
import type { Post } from '../src/types'

const post = (o: Partial<Post> = {}): Post => ({
  id: 'abc', created: '2026-12-24T00:00:00Z', name: '王小明', relation: 'Former student', message: 'She taught me to read.',
  lang: 'en', photoKey: null, status: 'pending', removalRequest: false, ipHash: 'h', decidedAt: null, ...o,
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
