import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { archive, captionRepeatsTitle } from '../../src/data/archive'
import { getTranslation } from '../../src/i18n/ui'

// Design-review fixes (2026-11-23, James accepted items 1–6).
describe('design-review fixes', () => {
  // Was "Share this page" / 分享此頁 (2026-11-23). Shortened 2026-12-06 when
  // the top bar was tightened (James's pick): in the top bar it can only mean
  // the page, and photos keep their own "Share this photo".
  it('labels the top share button by what it shares', () => {
    expect(getTranslation('en', 'share')).toBe('Share')
    expect(getTranslation('zh-hant', 'share')).toBe('分享')
  })

  // Was a source check for the bare "A−" / "A+" (2026-11-23). Since the
  // 2026-12-07 design review (James's pick) Chinese pages say 字小 / 字大,
  // because "A" may not read as text size to a Chinese-first reader.
  it('labels the text-size buttons in each language', () => {
    expect(getTranslation('en', 'textSmallerShort')).toBe('A−')
    expect(getTranslation('en', 'textLargerShort')).toBe('A+')
    expect(getTranslation('zh-hant', 'textSmallerShort')).toBe('字小')
    expect(getTranslation('zh-hant', 'textLargerShort')).toBe('字大')
    const bar = readFileSync('src/components/TopBar.astro', 'utf8')
    expect(bar).toContain("t('textSmallerShort')")
    expect(bar).toContain("t('textLargerShort')")
  })

  // 建置 reads as IT wording ("built"); James picked 製作 (2026-12-07).
  it('says the family made the site, not built it', () => {
    expect(getTranslation('zh-hant', 'publishedBy')).toBe('家人製作')
    const zh = readFileSync('src/i18n/ui.ts', 'utf8')
    expect(zh).not.toContain('建置')
  })

  it('has a back-to-top label and a decade-jump label in both languages', () => {
    expect(getTranslation('en', 'backToTop')).toBe('Back to top')
    expect(getTranslation('zh-hant', 'backToTop')).toBe('回到頁首')
    expect(getTranslation('zh-hant', 'decadeJump')).not.toBe(getTranslation('en', 'decadeJump'))
  })

  it('points the Hsi Lai intro at the Calligraphy page in one line', () => {
    expect(getTranslation('en', 'templeCalligraphyLine')).toBe(
      'Each Lunar New Year she also writes calligraphy for visitors at Hsi Lai Temple; see the Calligraphy page.',
    )
    expect(getTranslation('zh-hant', 'templeCalligraphyLine')).toBe(
      '每逢農曆新年，她也在西來寺為來訪民眾當場揮毫，詳見『書法』頁。',
    )
  })

  describe('captionRepeatsTitle', () => {
    it('is true when the caption opens with the title, ignoring case', () => {
      expect(captionRepeatsTitle('Crab fishing', 'Crab fishing, with a landing net between them.')).toBe(true)
    })
    it('is false when the caption adds to the title', () => {
      expect(captionRepeatsTitle('捕蟹', '兩人一同捕蟹，手中提著撈網。')).toBe(false)
    })
    it('is false with no caption', () => {
      expect(captionRepeatsTitle('Crab fishing', '')).toBe(false)
    })
    it('matches exactly the three English captions the review found', () => {
      const hits = archive
        .filter((i) => i.caption && captionRepeatsTitle(i.en, i.caption.en))
        .map((i) => i.id)
        .sort()
      expect(hits).toEqual(['blia-certificate-from-monastic', 'crab-fishing', 'min-mey-chang-with-guests'])
    })
  })
})
