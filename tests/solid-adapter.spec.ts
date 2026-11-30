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
    await expect
      .poll(() => warnings.some((text) => text.startsWith('[Inertia]') && text.includes('[ArrowLayout]')))
      .toBe(true)
  })

  test('an arrow layout in an array renders around the page', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.goto('/solid-adapter/arrow-layout-in-array')

    await expect(page.locator('#arrow-layout #page-content')).toHaveText('Arrow layout in array page')
    expect(warnings.filter((text) => text.startsWith('[Inertia]'))).toEqual([])
  })
})

test('every swap without preserveState re-creates the page, even two in the same millisecond', async ({ page }) => {
  // Timers keep running, and every Date.now() returns the same value, as two swaps within one millisecond see
  await page.clock.setFixedTime(new Date('2026-01-01T00:00:00Z'))
  await page.goto('/solid-adapter/same-tick-swaps')
  await expect(page.locator('#mount')).toHaveText('1')

  await page.getByRole('button', { name: 'Swap twice' }).click()

  await expect(page.locator('#step')).toHaveText('2')
  await expect(page.locator('#mount')).toHaveText('3')
})

test('WhenVisible observes the new wrapper element after its `as` changes', async ({ page }) => {
  await page.goto('/solid-adapter/when-visible-as')
  await page.getByRole('button', { name: 'Use section' }).click()
  await expect(page.locator('section')).toHaveText('Loading content...')

  await page.locator('section').scrollIntoViewIfNeeded()

  await expect(page.locator('#loaded')).toHaveText('Content loaded')
})
