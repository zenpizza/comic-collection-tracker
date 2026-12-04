import { test, expect, signIn, openCollection } from './helpers.js'

// COM-53: the title list and the issues panel scroll on their own; the page
// itself doesn't. jsdom can't check this (no layout), so it lives here.

async function expectPanesScrollSeparately(page, list) {
  const body = page.locator('.ucv__body')
  const viewportHeight = page.viewportSize().height

  // The two-panel area ends inside the window...
  const box = await body.boundingBox()
  expect(box.y + box.height).toBeLessThanOrEqual(viewportHeight)

  // ...and its list is taller than its box, so it has something to scroll
  const sizes = await list.evaluate((el) => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }))
  expect(sizes.scrollHeight).toBeGreaterThan(sizes.clientHeight)

  const panelTop = (await page.locator('.ucv__panel-right').boundingBox()).y
  await list.hover()
  await page.mouse.wheel(0, 600)

  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  expect((await page.locator('.ucv__panel-right').boundingBox()).y).toBe(panelTop)
}

test('the title list scrolls without moving the page or the issues panel', async ({ page }) => {
  await signIn(page)
  await openCollection(page)
  await page.getByRole('listbox', { name: 'Series' }).getByRole('option', { name: /Thor/ }).click()

  await expectPanesScrollSeparately(page, page.getByRole('listbox', { name: 'Series' }))
})

test('the creator list scrolls the same way', async ({ page }) => {
  await signIn(page)
  await openCollection(page)
  await page.getByRole('button', { name: 'Creators' }).click()

  await expectPanesScrollSeparately(page, page.getByRole('listbox', { name: 'Creators' }))
})
