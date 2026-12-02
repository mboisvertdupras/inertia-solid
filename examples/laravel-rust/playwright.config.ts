import { defineConfig, devices } from '@playwright/test'

const port = process.env.SERVER_PORT ?? '8794'
const baseURL = `http://127.0.0.1:${port}`
const database = 'storage/app/e2e.sqlite'
const binary = './target/release/laravel-rust'

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  reporter: 'list',
  use: { baseURL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Build first with `pnpm build` and `cargo build --release`. Each run starts on a fresh, migrated and seeded database.
  webServer: {
    command: `rm -f ${database} && ${binary} migrate --seed --force && ${binary}`,
    url: `${baseURL}/up`,
    env: { APP_URL: baseURL, SERVER_PORT: port, DATABASE_URL: `sqlite://${database}?mode=rwc` },
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
