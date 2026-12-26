import { readFileSync } from 'node:fs'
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
  reply: null,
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

  // Deliberate change (final review, finding 4): a bad post is dropped alone, not the whole list.
  it('a post with a disallowed photo is dropped and the others are kept', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const bad = { ...post, photoUrl: 'javascript:alert(1)' }
    const f = vi.fn(async () => new Response(JSON.stringify([post, bad]), { status: 200 })) as unknown as typeof fetch
    expect(await loadBuiltInPosts(f, { NOTES_BUILD_FETCH: '1' })).toEqual([post])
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
  it('returns null when the top level is not a list', () => {
    expect(parsePosts({ a: 1 })).toBeNull()
    expect(parsePosts(null)).toBeNull()
  })
  // Deliberate change (final review, finding 4): this used to be all-or-nothing.
  it('drops a malformed post on its own, keeps the rest, and warns with the count', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const other = { ...post, id: 'other' }
    expect(parsePosts([post, { ...post, photoUrl: 'javascript:alert(1)' }, other])).toEqual([post, other])
    expect(warn).toHaveBeenCalledWith('notes: dropped 1 malformed post from the list')
    warn.mockClear()
    expect(parsePosts([{ ...post, lang: 'fr' }, 5, null])).toEqual([])
    expect(warn).toHaveBeenCalledWith('notes: dropped 3 malformed posts from the list')
    warn.mockClear()
    parsePosts([post])
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })
})

describe('family replies (data)', () => {
  const reply = { message: 'We are so glad you wrote.', at: '2026-12-25T09:00:00.000Z', lang: 'en' as const }
  it('7a. parsePosts accepts a reply of the right shape or null, and drops a post with any other shape', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const withReply = { ...post, id: 'r', reply }
    expect(parsePosts([post, withReply])).toEqual([post, withReply])
    for (const bad of ['text', 5, [], {}, { message: 'x' }, { at: 'x' }, { message: 1, at: 'x' }, { message: 'x', at: 2 }, { message: 'x', at: 'y' }, { message: 'x', at: 'y', lang: 'fr' }]) {
      expect(parsePosts([{ ...post, reply: bad }]), JSON.stringify(bad)).toEqual([])
    }
    // an older server that sends no reply field at all is also not accepted: the field is part of the shape
    const { reply: _omit, ...noField } = post
    expect(parsePosts([noField])).toEqual([])
    warn.mockRestore()
  })
  it('7b. the built-in page markup puts the reply inside the note, labelled, with pre-line wrapping', () => {
    const src = readFileSync(new URL('./NotesPage.astro', import.meta.url), 'utf8')
    expect(src).toContain('data-note-reply')
    expect(src).toContain("t('notesReplyLabel')")
    expect(src).toContain('post.reply.message')
    expect(src).toContain('lang={post.reply.lang}')
    expect(src).not.toMatch(/<[^>]*set:html/)
    const css = readFileSync(new URL('../../styles/global.css', import.meta.url), 'utf8')
    expect(css).toMatch(/\.note-reply-message\s*\{[^}]*white-space:\s*pre-line[^}]*overflow-wrap:\s*anywhere/s)
  })
})

describe('privacy note', () => {
  it('tells people where the removal option is, naming the disclosure exactly as labeled', async () => {
    const { ui } = await import('../../i18n/ui')
    for (const l of Object.keys(ui) as (keyof typeof ui)[]) {
      expect(ui[l].notesPrivacy, l).toContain(ui[l].notesRemovalToggle)
      expect(ui[l].notesPrivacy, l).not.toMatch(/removal box|勾選刪除選項/)
    }
  })
})
