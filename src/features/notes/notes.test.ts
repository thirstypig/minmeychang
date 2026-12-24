import { describe, it, expect, vi } from 'vitest'
import { parsePosts, loadBuiltInPosts, formatNoteDate, isAllowedPhotoUrl, NOTES_API, type PublicPost } from './notes-data'

const post: PublicPost = {
  id: 'p1',
  created: '2026-12-24T10:00:00.000Z',
  name: 'A friend',
  relation: 'Former student',
  message: 'Thank you.',
  lang: 'en',
  photoUrl: null,
}

const okFetch = () =>
  vi.fn(async () => new Response(JSON.stringify([post]), { status: 200 })) as unknown as typeof fetch

describe('loadBuiltInPosts', () => {
  it('returns [] without NOTES_BUILD_FETCH and never fetches', async () => {
    const f = okFetch()
    expect(await loadBuiltInPosts(f, {})).toEqual([])
    expect(f).not.toHaveBeenCalled()
  })

  it('returns the posts when the fetch succeeds', async () => {
    const f = okFetch()
    expect(await loadBuiltInPosts(f, { NOTES_BUILD_FETCH: '1' })).toEqual([post])
    expect(f).toHaveBeenCalledWith(`${NOTES_API}/posts`, expect.anything())
  })

  it('returns [] and logs on a 500', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const f = vi.fn(async () => new Response('no', { status: 500 })) as unknown as typeof fetch
    expect(await loadBuiltInPosts(f, { NOTES_BUILD_FETCH: '1' })).toEqual([])
    expect(log.mock.calls[0]![0]).toMatch(/^notes: could not load posts at build \(.+\); building with none$/)
    log.mockRestore()
  })

  it('returns [] and logs when the request fails or times out', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const f = vi.fn(async () => {
      throw new Error('timeout')
    }) as unknown as typeof fetch
    expect(await loadBuiltInPosts(f, { NOTES_BUILD_FETCH: '1' })).toEqual([])
    expect(log).toHaveBeenCalled()
    log.mockRestore()
  })

  it('returns [] and logs when the body is not a post list', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const f = vi.fn(async () => new Response('{"a":1}', { status: 200 })) as unknown as typeof fetch
    expect(await loadBuiltInPosts(f, { NOTES_BUILD_FETCH: '1' })).toEqual([])
    log.mockRestore()
  })
})

describe('photo URLs', () => {
  it('accepts only the notes server photo path', () => {
    expect(isAllowedPhotoUrl(`${NOTES_API}/photo/abc`)).toBe(true)
    for (const bad of [
      'data:image/png;base64,AAAA',
      'javascript:alert(1)',
      'https://evil.example/photo/x',
      'http://notes-api.alephco.io/photo/x',
      `${NOTES_API}/posts`,
      'not a url',
    ]) {
      expect(isAllowedPhotoUrl(bad), bad).toBe(false)
    }
  })

  it('a post with a disallowed photo makes the whole list fall back to none', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const bad = { ...post, photoUrl: 'javascript:alert(1)' }
    const f = vi.fn(async () => new Response(JSON.stringify([post, bad]), { status: 200 })) as unknown as typeof fetch
    expect(await loadBuiltInPosts(f, { NOTES_BUILD_FETCH: '1' })).toEqual([])
    const good = { ...post, photoUrl: `${NOTES_API}/photo/abc` }
    const g = vi.fn(async () => new Response(JSON.stringify([good]), { status: 200 })) as unknown as typeof fetch
    expect(await loadBuiltInPosts(g, { NOTES_BUILD_FETCH: '1' })).toEqual([good])
    log.mockRestore()
  })
})

describe('formatNoteDate', () => {
  it('gives a plain date per locale', () => {
    expect(formatNoteDate('2026-12-24T10:00:00.000Z', 'en')).toBe('December 24, 2026')
    expect(formatNoteDate('2026-12-24T10:00:00.000Z', 'zh-hant')).toBe('2026年12月24日')
  })
})

describe('parsePosts', () => {
  it('returns a valid list, including an empty one', () => {
    expect(parsePosts([post])).toEqual([post])
    expect(parsePosts([])).toEqual([])
  })
  it('returns null for anything else', () => {
    expect(parsePosts({ a: 1 })).toBeNull()
    expect(parsePosts(null)).toBeNull()
    expect(parsePosts([post, { ...post, photoUrl: 'javascript:alert(1)' }])).toBeNull()
    expect(parsePosts([{ ...post, lang: 'fr' }])).toBeNull()
  })
})
