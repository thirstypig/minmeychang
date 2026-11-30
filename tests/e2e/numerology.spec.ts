import { test, expect, type Page } from '@playwright/test'

// The Numerology reader (#72) and its worked examples (#73). The examples are
// rendered at build time from the same readNumber() the reader uses, so the
// reader's output for 33700 must match the plate example word for word.

async function read(page: Page, number: string) {
  await page.locator('#numerology-input').fill(number)
  await page.locator('.numerology-reader-button').click()
  return page.locator('.numerology-result')
}

test.beforeEach(async ({ page }) => page.setViewportSize({ width: 390, height: 844 }))

test('33700: first digit, the 7 reads as 1, a double 3, and it matches the example', async ({ page }) => {
  await page.goto('/numerology/')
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
  await page.goto('/numerology/')
  const result = await read(page, '1405')
  const zero = result.locator('.numerology-step').nth(2)
  await expect(zero).toContainText('Multiplies the 4 before it')
  await expect(zero).toContainText('A zero between highs and lows means a pause')
  await expect(result.locator('.numerology-pairs')).toHaveCount(0)
})

test('input with no digits shows the empty message', async ({ page }) => {
  await page.goto('/numerology/')
  const result = await read(page, 'ABC-')
  await expect(result.locator('.numerology-result-empty')).toHaveText('Type a number with at least one digit.')
  await expect(result.locator('.numerology-step')).toHaveCount(0)
})

test('the reader works in Chinese', async ({ page }) => {
  await page.goto('/zh-hant/numerology/')
  const result = await read(page, '33700')
  const steps = result.locator('.numerology-step')
  await expect(steps.nth(0).locator('.numerology-step-tag')).toHaveText('開頭數字')
  await expect(steps.nth(2).locator('.numerology-step-tag')).toHaveText('同 1')
  await expect(result.locator('.numerology-pairs')).toContainText('兩個三：有喜事')
})

test('tapping a number on the hand jumps to its meaning', async ({ page }) => {
  await page.goto('/numerology/')
  await page.locator('.hand-marker[href="#digit-5"]').click()
  await expect(page).toHaveURL(/#digit-5$/)
  await expect(page.locator('#digit-5')).toBeInViewport()
})
