import { test, expect } from '@playwright/test'
test('landing page fits desktops and phones', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: /Meet. Connect/ }),
  ).toBeVisible()
  for (const width of [1366, 390]) {
    await page.setViewportSize({ width, height: 864 })
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width)
    await page.screenshot({
      path: 'test-results/home-' + width + '.png',
      fullPage: true,
    })
  }
})
