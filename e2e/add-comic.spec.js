import { test, expect, signIn, openCollection, mockComicVine, comicVineResult, listComics, api } from './helpers.js'

// COM-55: look up first, review what ComicVine filled in, add. ComicVine and
// the cover upload are stand-ins; saving the comic is real (preview database).

const SERIES = 'E2E Test Comic'
const match = comicVineResult({ id: 'e2e-90001', volumeName: SERIES, issueNumber: 1, year: 1991, month: 4, publisher: 'Test Comics' })
const credits = [
  { name: 'Ada Writer', roles: ['writer'] },
  { name: 'Ben Penciler', roles: ['penciler'] },
  { name: 'Cy Colorist', roles: ['colorist'] },
]

async function removeTestComic(page) {
  for (const comic of (await listComics(page)).filter((c) => c.series === SERIES)) {
    await api(page, `/api/comics/${comic.id}`, { method: 'DELETE' })
  }
}

test('finds an issue, fills in its details and credits, and adds it', async ({ page }) => {
  const calls = await mockComicVine(page, { results: [match], credits })
  await signIn(page)
  await removeTestComic(page)

  try {
    await page.getByRole('tab', { name: 'Add Comic' }).click()
    await page.getByLabel('Series *').fill(SERIES)
    await page.getByLabel('Issue Number *').fill('1')
    await page.getByRole('button', { name: 'Find on ComicVine' }).click()

    // One match: straight to review, filled in
    await expect(page.getByLabel('Writer(s)')).toHaveValue('Ada Writer')
    await expect(page.getByLabel('Artist(s)')).toHaveValue('Ben Penciler')
    await expect(page.getByLabel('Publisher')).toHaveValue('Test Comics')
    await expect(page.getByLabel('Year')).toHaveValue('1991')
    await expect(page.getByLabel('Month')).toHaveValue('4')
    await expect(page.getByText(/Also credited: Colors Cy Colorist/)).toBeVisible()
    expect(calls.credits).toEqual(['e2e-90001'])

    await page.getByRole('button', { name: 'Add to collection' }).click()
    await expect(page.getByRole('button', { name: 'Find on ComicVine' })).toBeVisible()

    const saved = (await listComics(page)).find((c) => c.series === SERIES)
    expect(saved).toMatchObject({ issueNumber: '1', publisher: 'Test Comics', year: 1991, month: 4, comicVineId: 'e2e-90001' })
    expect(saved.credits).toEqual(credits)
    expect(calls.uploads).toBe(1)

    await openCollection(page)
    await expect(page.getByRole('listbox', { name: 'Series' }).getByRole('option', { name: new RegExp(SERIES) })).toBeVisible()
  } finally {
    await removeTestComic(page)
  }
})
