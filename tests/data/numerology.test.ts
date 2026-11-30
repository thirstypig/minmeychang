import { describe, expect, it } from 'vitest'
import {
  readNumber,
  meanings,
  startingMeanings,
  pairMeanings,
  allMeanings,
  handLayout,
} from '../../src/data/numerology'

// The rules James settled on 2026-11-30 (see the header of numerology.ts).
// Each case is one rule; if a family member corrects a rule, change the case
// and the code together.

const ids = (input: string) => readNumber(input).steps.map((s) => s.meanings.map((m) => m.id))

describe('readNumber', () => {
  it('reads every digit left to right and skips everything else', () => {
    expect(readNumber('(626) 445-3851').digits).toEqual([6, 2, 6, 4, 4, 5, 3, 8, 5, 1])
    expect(readNumber('8ABC523').digits).toEqual([8, 5, 2, 3])
    expect(readNumber('no digits').steps).toEqual([])
  })

  it('gives 7, 8 and 9 their own meaning only in first place', () => {
    expect(ids('7')[0]).toEqual([startingMeanings[7].id])
    expect(ids('8')[0]).toEqual([startingMeanings[8].id])
    expect(ids('9')[0]).toEqual([startingMeanings[9].id])
    // Later, they fold into 1, 2 and 3.
    const later = readNumber('1789')
    expect(later.steps.slice(1).map((s) => s.readsAs)).toEqual([1, 2, 3])
    expect(ids('1789').slice(1)).toEqual([[meanings.one.id], [meanings.two.id], [meanings.three.id]])
  })

  it('adds "spend first" to a 5 only in first place', () => {
    expect(ids('55')).toEqual([[meanings.five.id, startingMeanings[5].id], [meanings.five.id]])
  })

  it('counts a double 3 or double 6 only side by side, once per run', () => {
    expect(readNumber('1331').pairs.map((p) => p.meaning.id)).toEqual([pairMeanings[33].id])
    expect(readNumber('3133').pairs.map((p) => p.position)).toEqual([2])
    expect(readNumber('313').pairs).toEqual([])
    expect(readNumber('333').pairs).toHaveLength(1)
    expect(readNumber('2662').pairs.map((p) => p.meaning.id)).toEqual([pairMeanings[66].id])
    // 9 does not stand in for 3.
    expect(readNumber('139').pairs).toEqual([])
    expect(readNumber('399').pairs).toEqual([])
  })

  it('has a 0 strengthen the digit before it, and mark a pause between digits', () => {
    const fifty = readNumber('50').steps[1]!
    expect(fifty.strengthens).toBe(5)
    expect(fifty.pause).toBe(false)
    const nine = readNumber('909').steps[1]!
    expect(nine.strengthens).toBe(9)
    expect(nine.pause).toBe(true)
    // A run of zeros strengthens the last nonzero digit.
    expect(readNumber('500').steps[2]!.strengthens).toBe(5)
    // A leading zero has nothing to strengthen.
    expect(readNumber('05').steps[0]!.strengthens).toBeUndefined()
    expect(readNumber('05').steps[0]!.pause).toBe(false)
  })
})

describe('numerology copy', () => {
  it('has both languages on every line, and they differ', () => {
    for (const m of allMeanings) {
      for (const p of [m.label, ...m.points]) {
        expect(p.en, `${m.id}: empty English`).toBeTruthy()
        expect(p.zhHant, `${m.id}: empty Chinese`).toBeTruthy()
      }
      for (const p of m.points) expect(p.zhHant, `${m.id}: untranslated`).not.toBe(p.en)
    }
  })

  it('has unique card ids, and the hand links only to real cards', () => {
    const all = allMeanings.map((m) => m.id)
    expect(new Set(all).size).toBe(all.length)
    for (const spot of handLayout) expect(all).toContain(spot.card)
  })

  // Her Chinese slides, line for line. A change here is a change to her
  // teaching, not a copy edit: check with the family first.
  it('keeps her Chinese wording', () => {
    expect(meanings.six.points.map((p) => p.zhHant)).toContain('夫妻不一樣，才能活到天亮')
    expect(meanings.four.points.map((p) => p.zhHant)).toContain('像救火隊')
    expect(startingMeanings[5].points[0]!.zhHant).toBe('五開頭要先花錢再賺錢')
    expect(pairMeanings[66].points[0]!.zhHant).toBe('兩個六會容易分開')
  })
})

describe('worked examples', () => {
  // The summaries are hand-written; these pin the reading they describe, so a
  // rule change that alters an example fails here and the summary gets rewritten.
  it('plate 33700: a double 3, the 7 reads as 1, both 0s strengthen the 7, no pause', () => {
    const r = readNumber('33700')
    expect(r.pairs.map((p) => p.meaning.id)).toEqual([pairMeanings[33].id])
    expect(r.steps[2]!.readsAs).toBe(1)
    expect(r.steps.slice(3).map((s) => s.strengthens)).toEqual([7, 7])
    expect(r.steps.slice(3).some((s) => s.pause)).toBe(false)
  })

  it('address 1405: the 0 strengthens the 4 and marks a pause; the 5 has no first-place meaning', () => {
    const r = readNumber('1405')
    expect(r.steps[2]!.strengthens).toBe(4)
    expect(r.steps[2]!.pause).toBe(true)
    expect(r.steps[3]!.meanings.map((m) => m.id)).toEqual([meanings.five.id])
    expect(r.pairs).toEqual([])
  })

  it('shows exactly the two numbers James chose', async () => {
    const { examples } = await import('../../src/data/numerology')
    expect(examples.map((e) => e.number)).toEqual(['33700', '1405'])
  })
})
