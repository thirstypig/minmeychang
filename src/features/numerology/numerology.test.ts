import { describe, expect, it } from 'vitest'
import {
  readNumber,
  meanings,
  startingMeanings,
  pairMeanings,
  allMeanings,
  handLayout,
  stepGist,
  examples,
  customs,
} from './numerology'
import { getTranslation } from '../../i18n/ui'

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
  })

  // James, 2026-11-30: a leading 0 has nothing before it to multiply, so it is
  // dropped from the reading. First place still means the number's own first
  // digit, so the 9 of a Taiwanese mobile (09…) reads as 3, not as "9 first".
  it('drops leading zeros; the next digit does not become "first"', () => {
    const five = readNumber('05').steps
    expect(five.map((s) => [s.digit, s.position])).toEqual([[5, 1]])
    expect(readNumber('0005').steps.map((s) => s.digit)).toEqual([5])
    expect(readNumber('000').steps).toEqual([])
    const mobile = readNumber('0912').steps[0]!
    expect(mobile.digit).toBe(9)
    expect(mobile.readsAs).toBe(3)
    expect(mobile.meanings).toEqual([meanings.three])
    // A 0 later in the number is still read.
    expect(readNumber('0905').steps.map((s) => s.digit)).toEqual([9, 0, 5])
  })

  it('gives every remaining 0 a digit to multiply, so its summary line is filled in by the page', () => {
    for (const n of ['0912345678', '0500', '1405', '33700', '000102']) {
      for (const step of readNumber(n).steps.filter((s) => s.digit === 0)) {
        expect(step.strengthens, n).toBeDefined()
        expect(stepGist(step), n).toBeNull()
      }
    }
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
    const { examples } = await import('./numerology')
    expect(examples.map((e) => e.number)).toEqual(['33700', '1405'])
  })
})

// James's picks from the 2026-12-07 design review (built 2026-12-24).
describe('review picks 2026-12-07: wording', () => {
  const en = (k: Parameters<typeof getTranslation>[1]) => getTranslation('en', k)
  const zh = (k: Parameters<typeof getTranslation>[1]) => getTranslation('zh-hant', k)
  const plate = examples.find((e) => e.number === '33700')!

  it('(2) says "first digit" everywhere, never "first place"', () => {
    const visible = [
      en('numerologyRule2'),
      en('numerologyPairingBefore'),
      plate.summary.en,
      ...allMeanings.flatMap((m) => m.points.map((p) => p.en)),
      // Every English string in the customs section (her-reading notes included).
      ...JSON.stringify(customs).match(/"en":"[^"]*"/g)!,
    ]
    for (const s of visible) expect(s, s).not.toMatch(/first place/i)
    expect(en('numerologyRule2')).toContain('as the first digit')
    expect(plate.summary.en).toContain('The 7 is not the first digit')
  })

  it('(2) the Chinese pairing note reads 視同 and 每一組共用一張卡片', () => {
    expect(zh('numerologyPairingBefore')).toContain('7 視同 1，8 視同 2，9 視同 3，所以每一組共用一張卡片')
  })

  it('(8) the plate summary says 也, not 亦', () => {
    expect(plate.summary.zhHant).toContain('沒有大好也沒有大壞')
    expect(plate.summary.zhHant).not.toContain('亦')
  })

  it('(1) the summary tag for a digit read as another says which', () => {
    expect(en('numerologySummaryAs')).toBe('(as {n})')
    expect(zh('numerologySummaryAs')).toBe('（同 {n}）')
  })

  it('(4) the footer heading names her pages', () => {
    expect(en('mediaHeading')).toBe('Her pages')
    expect(zh('mediaHeading')).toBe('她的社群網站')
  })
})
