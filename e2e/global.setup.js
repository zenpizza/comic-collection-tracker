import { createClerkClient } from '@clerk/backend'
import { test, expect, signIn, api, listComics, TEST_USER_EMAIL } from './helpers.js'
import { FIXTURE_COMICS, fixtureKey } from './fixtures/comics.js'

test.describe.configure({ mode: 'serial' })

// The Clerk test user. "+clerk_test" addresses are never emailed; the tests
// sign in with a server-side sign-in token instead of a code.
test('test user exists', async () => {
  const secretKey = process.env.CLERK_SECRET_KEY
  if (!secretKey?.startsWith('sk_test_')) {
    throw new Error('CLERK_SECRET_KEY in .env.e2e.local must be the development instance secret key (sk_test_…)')
  }
  const clerk = createClerkClient({ secretKey })
  const { data } = await clerk.users.getUserList({ emailAddress: [TEST_USER_EMAIL] })
  if (data.length === 0) {
    await clerk.users.createUser({ emailAddress: [TEST_USER_EMAIL], skipPasswordRequirement: true })
  }
})

// Reset the test user's collection to exactly the fixture set: add what's
// missing, delete anything a failed run left behind.
test('test collection matches the fixtures', async ({ page }) => {
  await signIn(page)

  const wanted = new Set(FIXTURE_COMICS.map(fixtureKey))
  let comics = await listComics(page)
  for (const extra of comics.filter((c) => !wanted.has(fixtureKey(c)))) {
    const { status } = await api(page, `/api/comics/${extra.id}`, { method: 'DELETE' })
    expect(status, `delete leftover ${extra.series} #${extra.issueNumber}`).toBe(200)
  }

  const have = new Set(comics.map(fixtureKey))
  const missing = FIXTURE_COMICS.filter((c) => !have.has(fixtureKey(c)))
  if (missing.length) {
    const { status, json, text } = await api(page, '/api/comics/bulk', { method: 'POST', body: { comics: missing } })
    expect(status, `seed: ${JSON.stringify(json) || text}`).toBe(200)
  }

  comics = await listComics(page)
  expect(comics.map(fixtureKey).sort()).toEqual([...wanted].sort())
})
