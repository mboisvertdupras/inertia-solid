import { expect, test, type Page } from '@playwright/test'

type Marked = Window & { marker?: string }

async function markWindow(page: Page) {
  await page.evaluate(() => {
    ;(window as Marked).marker = 'same document'
  })
}

async function expectSameDocument(page: Page) {
  expect(await page.evaluate(() => (window as Marked).marker)).toBe('same document')
}

test('the first visit renders the page from the server HTML', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  const response = await page.goto('/')

  expect(await response!.text()).toContain('"component":"Home"')
  await expect(page.locator('h1')).toHaveText('Home')
  await expect(page.locator('#user')).toHaveText('Signed in as Ada Example')
  expect(errors).toEqual([])
})

test('links navigate without a full page load and Head sets the title', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Home')
  await markWindow(page)

  await page.locator('nav a[href="/about"]').click()
  await expect(page.locator('h1')).toHaveText('About')
  await expect(page).toHaveURL(/\/about$/)
  await expect(page).toHaveTitle('About')
  await expect(page.locator('nav a[aria-current="page"]')).toHaveAttribute('href', '/about')
  await expectSameDocument(page)

  await page.locator('nav a[href="/books"]').click()
  await expect(page.locator('h1')).toHaveText('Books')
  await expect(page).toHaveTitle('Books')
  await expectSameDocument(page)

  await page.locator('nav a[href="/me"]').click()
  await expect(page.locator('h1')).toHaveText('Me')
  await expect(page).toHaveTitle('Me')
  await expectSameDocument(page)
})

test('the contact form shows the validation errors from the server', async ({ page }) => {
  await page.goto('/contact')
  await markWindow(page)

  await page.getByRole('button', { name: 'Send' }).click()

  await expect(page.locator('#error-name')).toBeVisible()
  await expect(page.locator('#error-email')).toBeVisible()
  await expect(page.locator('#error-message')).toBeVisible()
  await expect(page.locator('#flash')).toHaveCount(0)
  await expectSameDocument(page)
})

test('a valid contact form redirects back and shows the flash message', async ({ page }) => {
  await page.goto('/contact')
  await markWindow(page)

  await page.locator('#name').fill('Ada')
  await page.locator('#email').fill('ada@example.test')
  await page.locator('#message').fill('A long enough message')
  await page.getByRole('button', { name: 'Send' }).click()

  await expect(page.locator('#flash')).toHaveText('Thanks, your message was sent.')
  await expect(page.locator('#error-name')).toHaveCount(0)
  await expect(page.locator('#name')).toHaveValue('')
  await expect(page).toHaveURL(/\/contact$/)
  await expectSameDocument(page)
})

test('a router post flashes a message from the server', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Send flash' }).click()

  await expect(page.locator('#flash')).toContainText('Flashed from the server at')
})

test('the Books deferred stats show a fallback first and then load', async ({ page }) => {
  let releaseStats!: () => void
  const statsHeld = new Promise<void>((resolve) => {
    releaseStats = resolve
  })
  await page.route('**/books', async (route) => {
    if (route.request().headers()['x-inertia-partial-data'] === 'stats') {
      await statsHeld
    }
    await route.continue()
  })

  await page.goto('/books')

  await expect(page.locator('#books tr')).toHaveCount(20)
  await expect(page.locator('#books tr').first()).toContainText('Foundation')
  await expect(page.locator('#books tr').first()).toContainText('1951')
  await expect(page.locator('#stats-loading')).toBeVisible()
  await expect(page.locator('#stats-loading [data-slot="skeleton"]')).toBeVisible()
  await expect(page.locator('#stats')).toHaveCount(0)

  releaseStats()

  await expect(page.locator('#stats')).toHaveText('20 books, 1951–2015')
  await expect(page.locator('#stats-loading')).toHaveCount(0)
})

test('a partial reload asks for the books only and the response leaves out the stats', async ({ page }) => {
  await page.goto('/books')
  await expect(page.locator('#stats')).toHaveText('20 books, 1951–2015')

  const [response] = await Promise.all([
    page.waitForResponse((candidate) => candidate.request().headers()['x-inertia-partial-data'] === 'books'),
    page.locator('#reload-books').click(),
  ])

  expect(response.request().headers()['x-inertia-partial-component']).toBe('Books')
  const body = await response.json()
  expect(Object.keys(body.props)).toContain('books')
  expect(Object.keys(body.props)).not.toContain('stats')
  expect(body.props.books).toHaveLength(20)
  await expect(page.locator('#stats')).toHaveText('20 books, 1951–2015')
  await expect(page.locator('#books tr')).toHaveCount(20)
})
