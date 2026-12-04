import { test as base, expect } from '@playwright/test'
import { clerk, clerkSetup } from '@clerk/testing/playwright'

export { expect }

export const TEST_USER_EMAIL = process.env.E2E_CLERK_USER_EMAIL || 'e2e+clerk_test@example.com'

/**
 * Every test gets a page that is already past Vercel's preview protection.
 * The bypass secret goes in one request whose cookie the browser then reuses,
 * rather than as a header on every request, which would also send it to Clerk
 * and ComicVine image hosts.
 */
export const test = base.extend({
  // Clerk testing token, once per worker (bot protection blocks automated sign-ins otherwise)
  clerkTesting: [async ({}, use) => {
    if (!process.env.CLERK_TESTING_TOKEN) await clerkSetup()
    await use(true)
  }, { scope: 'worker', auto: true }],

  page: async ({ page, baseURL }, use) => {
    const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
    if (!secret) throw new Error('VERCEL_AUTOMATION_BYPASS_SECRET is missing from .env.e2e.local')
    const response = await page.context().request.get(`${baseURL}/`, {
      headers: { 'x-vercel-protection-bypass': secret, 'x-vercel-set-bypass-cookie': 'true' },
    })
    if (!response.ok()) throw new Error(`Vercel bypass failed: HTTP ${response.status()} for ${baseURL}`)
    await use(page)
  },
})

/** Sign in as the Clerk test user and wait for the app shell. */
export async function signIn(page) {
  await page.goto('/')
  await clerk.signIn({ page, emailAddress: TEST_USER_EMAIL })
  await page.goto('/')
  await expect(page.getByRole('tablist', { name: 'Main sections' })).toBeVisible()
}

/** Call the app's API from the signed-in page, with its Clerk session token. */
export async function api(page, path, { method = 'GET', body } = {}) {
  return page.evaluate(async ({ path, method, body }) => {
    const token = await window.Clerk.session.getToken()
    const response = await fetch(path, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
    const text = await response.text()
    let json = null
    try { json = JSON.parse(text) } catch { /* not JSON */ }
    return { status: response.status, json, text: json ? null : text.slice(0, 300) }
  }, { path, method, body })
}

export async function listComics(page) {
  const { status, json } = await api(page, '/api/comics')
  if (status !== 200) throw new Error(`GET /api/comics failed: HTTP ${status}`)
  return json.comics
}

/** The collection view, waiting for the comics to load. */
export async function openCollection(page) {
  await page.getByRole('tab', { name: 'My Collection' }).click()
  await expect(page.locator('.ucv__stat-label', { hasText: 'Issues Owned' })).toBeVisible()
  await expect(page.locator('.save-chip--loading')).toHaveCount(0)
}

// A real, decodable JPEG for the image pipeline to resize
async function sampleCoverJpeg() {
  const { default: sharp } = await import('sharp')
  return sharp({ create: { width: 300, height: 450, channels: 3, background: '#b33a3a' } }).jpeg().toBuffer()
}

/**
 * Stand-ins for everything that would reach ComicVine or S3, so tests are
 * repeatable and don't use the ComicVine request allowance or leave cover
 * files in the bucket. The app's own code still runs; only these responses
 * are fixed.
 *
 * @param {object} options
 * @param {object[]} options.results - what a cover search returns
 * @param {object[]} [options.credits] - creator credits for any issue id
 */
export async function mockComicVine(page, { results, credits = [] }) {
  const calls = { search: [], credits: [], uploads: 0 }
  const cover = await sampleCoverJpeg()

  await page.route((url) => url.pathname === '/api/cover-search', (route) => {
    const params = new URL(route.request().url()).searchParams
    if (params.has('issueId')) {
      calls.credits.push(params.get('issueId'))
      return route.fulfill({ json: { success: true, credits } })
    }
    calls.search.push(Object.fromEntries(params))
    return route.fulfill({ json: { success: true, results } })
  })
  // No other account has these issues, so the shared-library shortcut finds nothing
  await page.route((url) => url.pathname === '/api/comics/metadata-lookup', (route) =>
    route.fulfill({ json: { success: true, metadata: null } }))
  await page.route((url) => url.pathname === '/api/download', (route) =>
    route.fulfill({ body: cover, contentType: 'image/jpeg' }))
  await page.route((url) => url.pathname === '/api/images/upload', (route) => {
    calls.uploads++
    return route.fulfill({ json: { success: true, coverAssetId: 'e2e-fake-asset', storage: 's3', message: 'stand-in' } })
  })
  // Search result thumbnails point at fake URLs; answer them with the sample cover
  await page.route('https://e2e.invalid/**', (route) => route.fulfill({ body: cover, contentType: 'image/jpeg' }))
  return calls
}

/** A cover search result in the shape /api/cover-search returns. */
export function comicVineResult({ id, volumeName, issueNumber, year, month = null, publisher = 'Marvel', volumeId = `v-${id}` }) {
  return {
    id: String(id),
    imageUrl: `https://e2e.invalid/${id}.jpg`,
    thumbnailUrl: `https://e2e.invalid/${id}-thumb.jpg`,
    quality: 'medium',
    dimensions: { width: 300, height: 450 },
    variant: '',
    provider: 'comicvine',
    providerName: 'Comic Vine',
    attribution: 'Cover image provided by Comic Vine',
    licenseInfo: 'Used under Comic Vine API terms',
    metadata: {
      title: volumeName, issueNumber: String(issueNumber), publisher, description: '',
      coverDate: null, storeDate: null, year, month, apiId: String(id),
      originalUrl: null, volumeId, volumeName,
    },
  }
}
