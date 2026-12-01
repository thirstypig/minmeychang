import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { confirmedFacts } from '../../src/data/facts'

// Dr. Chang's civic history is moving off the practice site's About page to
// his own family-published site, life.shengchangmd.com (2026-11-30). Two
// consequences here:
//
// 1. sheng-chang-mayor cited "shengchangmd.com About page" for the term years.
//    That page is being slimmed, so the citation would point at text that no
//    longer exists. It now cites the Arcadia Weekly permalinks directly.
//    Permalinks only: never the archive's search results (see the fact's note).
// 2. Her Story links his site, as his Story links hers.

const mayor = confirmedFacts.find((f) => f.id === 'sheng-chang-mayor')!

describe('sheng-chang-mayor citation', () => {
  it('sheng-chang-mayor source no longer cites the shengchangmd About page', () => {
    expect(mayor.source).not.toMatch(/shengchangmd\.com About page/)
  })

  it('cites both Arcadia Weekly permalinks as full URLs, and no archive search', () => {
    expect(mayor.source).toContain('https://arcadiahistory.andornot.net/en/permalink/newspaper31226')
    expect(mayor.source).toContain('https://arcadiahistory.andornot.net/en/permalink/newspaper31744')
    expect(mayor.source).not.toMatch(/arcadiahistory\.andornot\.net\/(en\/)?(results|search)/i)
    expect(mayor.source).toContain('life.shengchangmd.com')
  })
})

describe('Story links his site', () => {
  it('English links Dr. Sheng Chang to life.shengchangmd.com', () => {
    const en = readFileSync('src/content/story/en.md', 'utf8')
    expect(en).toContain('[Dr. Sheng Chang](https://life.shengchangmd.com/)')
  })

  it('Chinese links 張勝雄醫師 to the zh-hant life site', () => {
    const zh = readFileSync('src/content/story/zh-hant.md', 'utf8')
    expect(zh).toContain('[張勝雄醫師](https://life.shengchangmd.com/zh-hant/)')
  })

  it('story links are styled', () => {
    const css = readFileSync('src/styles/global.css', 'utf8')
    expect(css).toMatch(/\.prose-story a\s*\{[^}]*color:\s*var\(--brand\)/)
  })
})
