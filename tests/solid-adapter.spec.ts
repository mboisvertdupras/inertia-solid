import { expect, test, type Page } from '@playwright/test'

const collectWarnings = (page: Page) => {
  const warnings: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'warning') {
      warnings.push(message.text())
    }
  })

  return warnings
}

test.describe('Arrow function layouts', () => {
  test('a bare arrow layout warns and the page renders without it', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.goto('/solid-adapter/arrow-layout')

    await expect(page.locator('#page-content')).toHaveText('Arrow layout page')
    await expect(page.locator('#arrow-layout')).toHaveCount(0)
    expect(warnings.some((text) => text.startsWith('[Inertia]') && text.includes('[ArrowLayout]'))).toBe(true)
  })

  test('an arrow layout in an array renders around the page', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.goto('/solid-adapter/arrow-layout-in-array')

    await expect(page.locator('#arrow-layout #page-content')).toHaveText('Arrow layout in array page')
    expect(warnings.filter((text) => text.startsWith('[Inertia]'))).toEqual([])
  })
})
