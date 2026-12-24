import { describe, expect, it } from 'vitest'
import { videos } from '../../data/videos'
import {
  summaries,
  publishedSummary,
  timestampUrl,
  formatAt,
  type TalkSummary,
} from './index'

const allSummaries = Object.entries(summaries) as [string, TalkSummary][]

describe('talk summaries', () => {
  it('shows a summary only once someone in the family has approved it', () => {
    // James reviews every summary against the video before it goes live
    // (2026-12-24). An unreviewed draft must not render.
    const draft: TalkSummary = {
      durationSec: 60,
      gist: { en: 'x', zhHant: 'x' },
      points: [{ at: 1, en: 'x', zhHant: 'x' }],
    }
    expect(publishedSummary('ABCDEFGHIJK', { ABCDEFGHIJK: draft })).toBeUndefined()
    const approved = { ...draft, reviewedBy: 'James Chang, 2026-12-24' }
    expect(publishedSummary('ABCDEFGHIJK', { ABCDEFGHIJK: approved })).toBe(approved)
    expect(publishedSummary('missing0000', { ABCDEFGHIJK: approved })).toBeUndefined()
  })

  it('every summary belongs to a talk listed on the site', () => {
    const ids = new Set(videos.map((v) => v.youtubeId))
    for (const [id] of allSummaries) expect(ids, id).toContain(id)
  })

  it('every gist and point has English and Chinese, with no review markers left', () => {
    for (const [id, s] of allSummaries) {
      for (const text of [s.gist, ...s.points]) {
        expect(text.en.trim(), id).not.toBe('')
        expect(text.zhHant.trim(), id).not.toBe('')
        // ⚠ marks a point James still has to check by watching (drafts.md).
        expect(`${text.en}${text.zhHant}`, id).not.toMatch(/⚠|TODO|\?\?/)
      }
    }
  })

  it('every point has a whole-second time, in order, inside the video', () => {
    for (const [id, s] of allSummaries) {
      expect(s.points.length, id).toBeGreaterThanOrEqual(3)
      const times = s.points.map((p) => p.at)
      for (const t of times) {
        expect(Number.isInteger(t), `${id} ${t}`).toBe(true)
        expect(t, id).toBeGreaterThanOrEqual(0)
        expect(t, id).toBeLessThan(s.durationSec)
      }
      expect(times, id).toEqual([...times].sort((a, b) => a - b))
    }
  })

  it('builds a YouTube link that starts at the point', () => {
    expect(timestampUrl('LsL4MZIKIaw', 979)).toBe(
      'https://www.youtube.com/watch?v=LsL4MZIKIaw&t=979s',
    )
    expect(formatAt(57)).toBe('0:57')
    expect(formatAt(979)).toBe('16:19')
    expect(formatAt(3605)).toBe('60:05')
  })

  it('both copies of the 2023 talk share one summary', () => {
    // Same recording, both 25:28 long, so the timestamps fit either copy.
    expect(summaries.qcPWF8X8KZ4).toBeDefined()
    expect(summaries.qcPWF8X8KZ4).toBe(summaries.LsL4MZIKIaw)
  })
})
