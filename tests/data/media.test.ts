import { describe, expect, it } from 'vitest'
import { mediaAccounts, linkableAccounts } from '../../src/data/media'

// The family channel (@minmeychang9273: "Chang family", "Oregon trip",
// "Peter chang speeches" at 46-100 views) was held back for consent until
// 2026-12-07, when James chose to link it. Until then these tests failed any
// attempt to link it. Now they keep the decision on record: the channel stays
// in the data, and its note must say when and on whose word it was linked.

const FAMILY_CHANNEL = 'youtube-family'

describe('media accounts', () => {
  it('the family channel is linked, and its note records the consent', () => {
    const family = mediaAccounts.find((a) => a.id === FAMILY_CHANNEL)
    expect(family, 'the family channel entry was removed').toBeTruthy()
    expect(linkableAccounts.map((a) => a.id)).toContain(FAMILY_CHANNEL)
    expect(family!.note, 'the consent record was dropped from the note').toMatch(/LINKED 2026-12-07 with James/)
  })

  it('linkableAccounts contains only confirmed accounts', () => {
    for (const account of linkableAccounts) {
      expect(account.confirmed, `'${account.id}' is linkable but not confirmed`).toBe(true)
    }
  })

  it('every account has a label in both locales', () => {
    for (const account of mediaAccounts) {
      expect(account.en.length, `'${account.id}' has no English label`).toBeGreaterThan(0)
      expect(account.zhHant.length, `'${account.id}' has no Chinese label`).toBeGreaterThan(0)
    }
  })

  it('account ids are unique', () => {
    const ids = mediaAccounts.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('every url is absolute https', () => {
    for (const account of mediaAccounts) {
      expect(account.url, `'${account.id}' url is not https`).toMatch(/^https:\/\//)
    }
  })
})
