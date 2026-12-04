import { test, expect, signIn, openCollection } from './helpers.js'
import { FIXTURE_COMICS, FIXTURE_SERIES_COUNT } from './fixtures/comics.js'

test('signs in as the test user and shows the collection', async ({ page }) => {
  await signIn(page)
  await openCollection(page)

  const stat = (label) => page.locator('.ucv__stat', { hasText: label }).locator('.ucv__stat-value')
  await expect(stat('Issues Owned')).toHaveText(String(FIXTURE_COMICS.length))
  await expect(stat('Titles')).toHaveText(String(FIXTURE_SERIES_COUNT))
  await expect(page.getByRole('listbox', { name: 'Series' }).getByRole('option')).toHaveCount(FIXTURE_SERIES_COUNT)
})
