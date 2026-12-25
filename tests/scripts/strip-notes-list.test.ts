import { describe, expect, it } from 'vitest'
import { stripNotesList } from '../../scripts/strip-notes-list.mjs'

const strip = stripNotesList as (html: string) => string

describe('stripNotesList', () => {
  it('removes the list content and nothing around it', () => {
    const html =
      '<main><p>before</p><div data-notes-list><article><p>visitor quote</p></article><div>nested</div></div><p>after</p></main>'
    const out = strip(html)
    expect(out).not.toContain('visitor quote')
    expect(out).not.toContain('nested')
    expect(out).toContain('<p>before</p>')
    expect(out).toContain('<p>after</p>')
  })
  it('leaves a page without the list untouched, and a lookalike attribute alone', () => {
    const plain = '<div data-notes-listing>keep</div><p>keep too</p>'
    expect(strip(plain)).toBe(plain)
  })
  it('handles several lists and an empty one', () => {
    const out = strip('<div data-notes-list></div>x<div class="a" data-notes-list>gone</div>y')
    expect(out).not.toContain('gone')
    expect(out).toContain('x')
    expect(out).toContain('y')
  })
})
