import { defineConfig, devices } from '@playwright/test'
import dotenv from 'dotenv'

// Browser checks against a Vercel preview (COM-58). See docs/testing/e2e.md.
dotenv.config({ path: '.env.e2e.local', quiet: true })

/**
 * The suite signs in as a test user and adds and deletes comics, so it only
 * runs against a branch preview, which has its own database. A branch alias
 * (…-git-<branch>-…) is the one URL that can't point at production; deployment
 * URLs can, and `main` builds are production.
 */
export function assertPreviewUrl(value) {
  if (!value) {
    throw new Error('Set PREVIEW_URL to a branch preview, e.g. https://comic-collection-tracker-git-<branch>-davds-projects-f6b20bc7.vercel.app')
  }
  const { protocol, hostname } = new URL(value)
  const branchAlias = /^comic-collection-tracker-git-(.+)-davds-projects-f6b20bc7\.vercel\.app$/.exec(hostname)
  if (protocol !== 'https:' || !branchAlias || ['main', 'master'].includes(branchAlias[1])) {
    throw new Error(`Refusing to run e2e tests against ${hostname}: only branch preview aliases (comic-collection-tracker-git-<branch>-davds-projects-f6b20bc7.vercel.app, not main) are allowed, because they use the preview database.`)
  }
  return value.replace(/\/$/, '')
}

const baseURL = assertPreviewUrl(process.env.PREVIEW_URL)

export default defineConfig({
  testDir: 'e2e',
  testMatch: /.*\.(spec|setup)\.js$/,
  // One test user and one collection: run in order, one at a time
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /global\.setup\.js$/ },
    {
      name: 'desktop',
      testMatch: /.*\.spec\.js$/,
      grepInvert: /@mobile/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
      dependencies: ['setup'],
    },
    {
      name: 'mobile',
      testMatch: /.*\.spec\.js$/,
      grep: /@mobile/,
      // iPhone-sized, in Chromium (the only browser installed)
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
      dependencies: ['setup'],
    },
  ],
})
