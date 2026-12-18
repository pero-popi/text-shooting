import { BELOW_TEXT, expect, game, test } from './fixtures'

test('the game loads with the start screen and the control bar', async ({ page }) => {
  const g = game(page)
  await expect(g.startButton).toBeVisible()
  await expect(g.bar.locator('.bar')).toBeVisible()
  await expect(g.score).toHaveText('0')
})

test('Start game turns the text into enemies, Reset puts the page back, End removes the game', async ({ page }) => {
  const g = game(page)
  await expect(g.startButton).toBeVisible()
  const original = await page.locator('main').innerHTML()

  await g.startButton.click()
  await page.mouse.move(BELOW_TEXT.x, BELOW_TEXT.y)
  await expect(g.startButton).toBeHidden()
  await expect(g.targets.first()).toBeAttached()

  await g.resetButton.click()
  await expect(g.chars).toHaveCount(0)
  expect(await page.locator('main').innerHTML()).toBe(original)
  await expect(g.startButton).toBeVisible()

  await g.endButton.click()
  await expect(g.bar).toHaveCount(0)
  await expect(g.center).toHaveCount(0)
  await expect(page.locator('link[href^="chrome-extension://"]')).toHaveCount(0)
  expect(await page.locator('main').innerHTML()).toBe(original)
})
