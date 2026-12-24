import { describe, expect, it } from 'vitest'
import {
  GA4_PLACEHOLDER,
  measurementIdOrNull,
  gtagScriptSrc,
} from '../../src/data/analytics'
import { getTranslation } from '../../src/i18n/ui'

// GA4 (James, 2026-12-23). The tag ships only once a real Measurement ID
// replaces the placeholder, so the branch can merge before the property exists
// without sending anything anywhere.
describe('GA4 measurement ID', () => {
  it('the placeholder turns the tag off', () => {
    expect(measurementIdOrNull(GA4_PLACEHOLDER)).toBeNull()
  })

  it('a well-formed ID turns it on', () => {
    expect(measurementIdOrNull('G-AB12CD34EF')).toBe('G-AB12CD34EF')
  })

  it('anything else turns it off rather than loading a broken tag', () => {
    for (const bad of ['', 'UA-12345-1', 'GTM-ABC123', 'G-', 'g-ab12cd34ef', 'G-AB12 CD34']) {
      expect(measurementIdOrNull(bad)).toBeNull()
    }
  })

  it('loads gtag.js for exactly that ID', () => {
    expect(gtagScriptSrc('G-AB12CD34EF')).toBe(
      'https://www.googletagmanager.com/gtag/js?id=G-AB12CD34EF',
    )
  })
})

describe('analytics notice in the footer', () => {
  it('says the same thing in both languages', () => {
    expect(getTranslation('en', 'analyticsNote')).toBe(
      'This site uses Google Analytics to count visits.',
    )
    expect(getTranslation('zh-hant', 'analyticsNote')).toBe(
      '本網站使用 Google Analytics 統計造訪人次。',
    )
  })
})
