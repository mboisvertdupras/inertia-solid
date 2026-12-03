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

test('useHttp keeps processing until the latest request ends', async ({ page }) => {
  // The test holds each request and releases it, so the order the requests end in does not depend on timing
  const release: Record<string, () => void> = {}

  for (const name of ['a', 'b']) {
    const held = new Promise<void>((resolve) => (release[name] = resolve))

    await page.route(`**/api/held/${name}`, async (route) => {
      await held
      await route.fulfill({ json: { result: name } })
    })
  }

  await page.goto('/solid-adapter/http-processing')
  await page.getByRole('button', { name: 'Start A, then B' }).click()
  await expect(page.locator('#processing')).toBeVisible()

  release.a()
  await expect(page.locator('#log')).toHaveText('a: done')
  await expect(page.locator('#processing')).toBeVisible()

  release.b()
  await expect(page.locator('#log')).toHaveText('a: done, b: done')
  await expect(page.locator('#processing')).toBeHidden()
})

test.describe('useHttp with a failing response that is not a validation error', () => {
  test('a 422 whose body is not JSON is an HTTP error', async ({ page }) => {
    await page.route('**/api/unprocessable-html', (route) =>
      route.fulfill({ status: 422, contentType: 'text/html', body: '<h1>Unprocessable</h1>' }),
    )
    await page.goto('/solid-adapter/http-error-responses')

    await page.locator('#unprocessable').click()

    await expect(page.locator('#rejection')).toHaveText('HttpResponseError')
    await expect(page.locator('#callbacks')).toHaveText('onHttpException 422')
    await expect(page.locator('#processing')).toBeHidden()
  })

  test('a 3xx the client resolves is an HTTP error', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Playwright WebKit rejects route.fulfill with a redirect status')

    await page.route('**/api/redirect-without-location', (route) =>
      route.fulfill({ status: 302, contentType: 'text/plain', body: 'Moved' }),
    )
    await page.goto('/solid-adapter/http-error-responses')

    await page.locator('#redirect').click()

    await expect(page.locator('#rejection')).toHaveText('HttpResponseError')
    await expect(page.locator('#callbacks')).toHaveText('onHttpException 302')
    await expect(page.locator('#processing')).toBeHidden()
  })
})

test('Link and Form run onBeforeUpdate before the page updates', async ({ page }) => {
  await page.goto('/solid-adapter/before-update-callbacks')

  await page.getByRole('link', { name: 'Visit' }).click()
  await expect(page.locator('#calls')).toHaveText('link')

  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.locator('#calls')).toHaveText('link, form')
})

test('a Link with cacheFor 0 does not cache its hover prefetch', async ({ page }) => {
  await page.goto('/solid-adapter/link-cache-for-zero')
  let prefetches = 0
  page.on('requestfinished', (request) => {
    if (request.headers().purpose === 'prefetch') {
      prefetches++
    }
  })
  const link = page.getByRole('link', { name: 'Prefetch' })

  await link.hover()
  await expect.poll(() => prefetches).toBe(1)
  await page.mouse.move(0, 0)
  await link.hover()

  await expect.poll(() => prefetches).toBe(2)
})

test('usePoll stopped before it settles sends no poll request', async ({ page }) => {
  let polls = 0
  page.on('request', (request) => {
    if (request.headers()['x-inertia']) {
      polls++
    }
  })
  await page.goto('/solid-adapter/poll-stopped-early')

  await expect(page.locator('#polling')).toHaveText('false')
  await page.waitForTimeout(500)

  expect(polls).toBe(0)
})
