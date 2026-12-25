import { defineConfig, devices } from '@playwright/test'

// End-to-end tests run against the BUILT site (`astro preview`), the same
// files GitHub Pages serves. Build first: `npm run build && npm run test:e2e`.
// Specs are *.spec.ts under tests/e2e; Vitest only picks up *.test.ts, so the
// two runners never collect each other's files.
const PORT = 3170

export default defineConfig({
  // tests/e2e for cross-page flows; feature folders keep their own specs.
  testDir: '.',
  testMatch: ['tests/e2e/**/*.spec.ts', 'src/features/**/*.spec.ts'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // No test may reach the real internet (the notes API, Turnstile, Google): everything except the local
    // preview goes to a dead proxy and fails fast. A test that needs an outside host mocks it with
    // page.route(), which is answered before the proxy is consulted. See tests/e2e/no-external-network.spec.ts.
    proxy: { server: 'http://127.0.0.1:9', bypass: 'localhost,127.0.0.1' },
  },
  // WebKit is Safari's engine: many of her readers use iPhones and iPads.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    // The preview script already passes --port 3170. Passing it again makes
    // Astro fall back to its default port (4321), and the wait times out.
    command: "npm run preview",
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
