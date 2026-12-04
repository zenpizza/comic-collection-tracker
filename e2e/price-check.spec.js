import { test, expect, signIn, mockComicVine, comicVineResult } from './helpers.js'

// COM-61: built for a phone in a comic shop, so it runs at phone size

test('@mobile checks an owned issue and links to eBay sold listings', async ({ page }) => {
  // Thor #337 is in the fixtures without a ComicVine id: owned by series and issue
  await mockComicVine(page, { results: [comicVineResult({ id: 'e2e-thor-337', volumeName: 'Thor', issueNumber: 337, year: 1983 })] })
  await signIn(page)

  await page.getByRole('tab', { name: 'Price Check' }).click()
  await page.getByLabel('Series').fill('Thor')
  await page.getByLabel('Issue Number').fill('337')
  await page.getByRole('button', { name: 'Find on ComicVine' }).click()

  await expect(page.getByText('✓ In your collection')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add to collection' })).toHaveCount(0)

  const ebay = page.getByRole('link', { name: /Check eBay sold prices/ })
  const href = new URL(await ebay.getAttribute('href'))
  expect(href.hostname).toBe('www.ebay.com')
  expect(href.searchParams.get('_nkw')).toBe('Thor 337 1983 comic')
  expect(href.searchParams.get('LH_Sold')).toBe('1')

  // Fits the phone: no sideways scrolling, and a thumb-sized main button
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  expect((await ebay.boundingBox()).height).toBeGreaterThanOrEqual(44)
})

test('@mobile offers Add for an issue that isn\'t owned', async ({ page }) => {
  await mockComicVine(page, { results: [comicVineResult({ id: 'e2e-thor-339', volumeName: 'Thor', issueNumber: 339, year: 1984 })] })
  await signIn(page)

  await page.getByRole('tab', { name: 'Price Check' }).click()
  await page.getByLabel('Series').fill('Thor')
  await page.getByLabel('Issue Number').fill('339')
  await page.getByRole('button', { name: 'Find on ComicVine' }).click()

  await expect(page.getByText('Not in your collection')).toBeVisible()
  await page.getByRole('button', { name: 'Add to collection' }).click()

  // Hands the search to Add Comic, which runs Find itself
  await expect(page.getByRole('tab', { name: 'Add Comic' })).toHaveAttribute('aria-selected', 'true')
})
