import { test, expect } from '@playwright/test'

test('the home page loads in both languages', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Min Mey Chang/)
  await page.goto('/zh-hant/')
  await expect(page).toHaveTitle(/張馬敏妹/)
})
