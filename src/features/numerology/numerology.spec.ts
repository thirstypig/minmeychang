import { test, expect, type Page } from '@playwright/test'
import { unlock } from '../../../tests/e2e/helpers'
import { allMeanings, customs } from './numerology'

// The Numerology reader (#72) and its worked examples (#73), on the hidden
// /numbers page since 2026-11-30 (behind its passphrase). The examples are
// rendered at build time from the same readNumber() the reader uses, so the
// reader's output for 33700 must match the plate example word for word.

async function read(page: Page, number: string) {
  await page.locator('#numerology-input').fill(number)
  await page.locator('.numerology-reader-button').click()
  return page.locator('.numerology-result')
}

test.beforeEach(async ({ page }) => page.setViewportSize({ width: 390, height: 844 }))

test('33700: first digit, the 7 reads as 1, a double 3, and it matches the example', async ({ page }) => {
  await unlock(page)
  const result = await read(page, '33700')
  const steps = result.locator('.numerology-step')
  await expect(steps).toHaveCount(5)
  await expect(steps.nth(0).locator('.numerology-step-tag')).toHaveText('First digit')
  await expect(steps.nth(2).locator('.numerology-step-tag')).toHaveText('Reads as 1')
  await expect(steps.nth(3)).toContainText('Multiplies the 7 before it')
  await expect(result.locator('.numerology-pairs')).toContainText('Double 3')

  const readerSteps = await steps.allInnerTexts()
  const exampleSteps = await page.locator('#example-plate .numerology-step').allInnerTexts()
  expect(readerSteps).toEqual(exampleSteps)
})

test('1405: the 0 multiplies the 4 and marks a pause; no pairs', async ({ page }) => {
  await unlock(page)
  const result = await read(page, '1405')
  const zero = result.locator('.numerology-step').nth(2)
  await expect(zero).toContainText('Multiplies the 4 before it')
  await expect(zero).toContainText('A zero between highs and lows means a pause')
  await expect(result.locator('.numerology-pairs')).toHaveCount(0)
})

test('input with no digits, or only zeros, shows the empty message', async ({ page }) => {
  await unlock(page)
  // Only zeros counts as empty too: leading zeros are skipped (2026-11-30).
  for (const input of ['ABC-', '000']) {
    const result = await read(page, input)
    await expect(result.locator('.numerology-result-empty')).toHaveText('Type a number with at least one digit from 1 to 9.')
    await expect(result.locator('.numerology-step')).toHaveCount(0)
  }
})

test('the reader works in Chinese', async ({ page }) => {
  await unlock(page, '/zh-hant/numbers/')
  const result = await read(page, '33700')
  const steps = result.locator('.numerology-step')
  await expect(steps.nth(0).locator('.numerology-step-tag')).toHaveText('開頭數字')
  await expect(steps.nth(2).locator('.numerology-step-tag')).toHaveText('同 1')
  await expect(result.locator('.numerology-pairs')).toContainText('兩個三：有喜事')
})

test('tapping a number on the hand jumps to its meaning', async ({ page }) => {
  await unlock(page)
  await page.locator('.hand-marker[href="#digit-5"]').click()
  await expect(page).toHaveURL(/#digit-5$/)
  await expect(page.locator('#digit-5')).toBeInViewport()
})

// The public /numerology page must carry none of her method (2026-11-30). Every
// line of it, in both languages: each card's points, and each "her reading"
// comparison in the customs list. Very short lines ("Average", 平平) are
// skipped, since ordinary prose can contain them.
const methodLines = [...allMeanings.flatMap((m) => m.points), ...customs.map((c) => c.hers)]
  .flatMap((b) => [b.en, b.zhHant])
  .filter((l) => (/[\u4e00-\u9fff]/.test(l) ? l.length >= 4 : l.length >= 12))

for (const path of ['/numerology/', '/zh-hant/numerology/']) {
  test(`public ${path} shows no line of her method`, async ({ page }) => {
    expect(methodLines.length).toBeGreaterThan(40)
    await page.goto(path)
    const text = await page.locator('main').innerText()
    for (const line of methodLines) {
      expect(text, `public page shows her method: "${line}"`).not.toContain(line)
    }
  })
}

test('the hidden page still shows how her reading compares with each custom', async ({ page }) => {
  await unlock(page)
  await expect(page.locator('.numerology-customs')).toContainText(customs[0]!.hers.en)
})

// James's picks from the 2026-11-30 design review, built 2026-12-07:
// (1) the 1 / 7, 2 / 8, 3 / 9 pairing explained above the digit cards,
// (3) the typed number shown as a plate above the reading, with "read another",
// (4) a link to the reader after each worked example (the reader sits below the
//     examples, so it reuses "Read your own number" rather than "Back to").
const PICKS = [
  { tag: 'en', path: '/numbers/', pairing: '7 reads as 1, 8 as 2 and 9 as 3', another: 'Read another number', jump: 'Read your own number' },
  { tag: 'zh', path: '/zh-hant/numbers/', pairing: '7 視同 1，8 視同 2，9 視同 3', another: '解讀另一個號碼', jump: '解讀您自己的號碼' },
] as const

for (const { tag, path, pairing, another, jump } of PICKS) {
  test.describe(`review picks (${tag})`, () => {
    test('the pairing of 7, 8 and 9 is explained above the digit cards', async ({ page }) => {
      await unlock(page, path)
      const note = page.locator('#meanings-heading + .numerology-pairing')
      await expect(note).toContainText(pairing)
      const link = note.locator('a[href="#starting-heading"]')
      await expect(link).toHaveCount(1)
      await expect(page.locator('#starting-heading')).toHaveCount(1)
    })

    test('the typed number heads the reading as a plate, and "read another" starts over', async ({ page }) => {
      await unlock(page, path)
      const result = await read(page, '33-700')
      await expect(result.locator(':scope > :first-child')).toHaveClass(/numerology-number/)
      await expect(result.locator('.numerology-number')).toHaveText('33-700')

      const again = result.locator('.numerology-read-another')
      await expect(again).toHaveText(another)
      await again.click()
      await expect(page.locator('#numerology-input')).toHaveValue('')
      await expect(page.locator('#numerology-input')).toBeFocused()
      await expect(result).toBeEmpty()
    })

    test('each worked example ends with a link to the reader', async ({ page }) => {
      await unlock(page, path)
      const links = page.locator('.numerology-example a.numerology-to-reader')
      await expect(links).toHaveCount(2)
      for (const link of await links.all()) {
        await expect(link).toHaveText(jump)
        await expect(link).toHaveAttribute('href', '#reader-heading')
      }
    })
  })
}

test('a long number with no spaces stays on screen as a plate (320px, 1.6x text)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await unlock(page)
  await page.evaluate(() => document.documentElement.style.setProperty('--type-scale', '1.6'))
  await read(page, '3'.repeat(40))
  const sw = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(sw).toBeLessThanOrEqual(320)
})
