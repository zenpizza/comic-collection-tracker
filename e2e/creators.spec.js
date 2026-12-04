import { test, expect, signIn, openCollection } from './helpers.js'

// COM-59 (browse by creator) and COM-56 (title search finds creators)

const creatorNames = (page) =>
  page.getByRole('listbox', { name: 'Creators' }).locator('.ucv__series-name').allTextContents()

test.beforeEach(async ({ page }) => {
  await signIn(page)
  await openCollection(page)
})

test('browses creators by issue count, with role filters and series groups', async ({ page }) => {
  await page.getByRole('button', { name: 'Creators' }).click()

  // John Byrne: X-Men 5 + Fantastic Four 4 + Alpha Flight 3
  expect((await creatorNames(page))[0]).toBe('John Byrne')
  await expect(page.getByRole('heading', { name: 'John Byrne' })).toBeVisible()

  await page.getByRole('button', { name: 'Writers' }).click()
  let names = await creatorNames(page)
  expect(names).toContain('Louise Simonson')
  expect(names).not.toContain('Terry Austin') // inks only

  await page.getByRole('button', { name: 'Artists' }).click()
  names = await creatorNames(page)
  expect(names).toContain('Terry Austin')
  expect(names).not.toContain('Chris Claremont') // writer only

  await page.getByRole('button', { name: 'All' }).click()
  await page.getByRole('option', { name: /Walt Simonson/ }).click()
  await expect(page.getByRole('heading', { name: 'Walt Simonson' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Thor: writer, art' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'X-Factor: pencils' })).toBeVisible()
})

test('title search finds series through their creators', async ({ page }) => {
  await page.getByLabel('Search titles or creators').fill('sienk')

  const rows = page.getByRole('listbox', { name: 'Series' }).getByRole('option')
  await expect(rows).toHaveCount(2)
  await expect(rows.filter({ hasText: 'Moon Knight' })).toContainText('• Bill Sienkiewicz')
  await expect(rows.filter({ hasText: 'Elektra: Assassin' })).toContainText('• Bill Sienkiewicz')
})

test('a creator link in a comic\'s details switches to that creator', async ({ page }) => {
  await page.getByRole('button', { name: 'Creators' }).click()
  await page.getByRole('option', { name: /Walt Simonson/ }).click()
  await page.getByRole('button', { name: 'X-Factor #10: view details' }).click()

  await page.locator('.comic-detail-overlay').getByRole('button', { name: 'Louise Simonson' }).click()

  await expect(page.locator('.comic-detail-overlay')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Louise Simonson' })).toBeVisible()
})
