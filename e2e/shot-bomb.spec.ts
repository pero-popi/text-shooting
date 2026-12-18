import { BELOW_TEXT, expect, game, numberIn, test } from './fixtures'

test('Z shots destroy text and raise the score, X bombs clear the screen and use a bomb', async ({ page }) => {
  const g = game(page)
  await g.startButton.click()
  await page.mouse.move(BELOW_TEXT.x, BELOW_TEXT.y)
  await expect(g.targets.first()).toBeAttached()
  await expect(g.bombs).toHaveText('💥💥💥')

  await page.keyboard.down('z')
  await expect.poll(() => numberIn(g.score)).toBeGreaterThan(0)
  await page.keyboard.up('z')
  await expect(page.locator('ts-char[data-target="false"]').first()).toBeAttached()

  const before = await g.targets.count()
  await page.keyboard.press('x')
  await expect(g.bombs).toHaveText('💥💥')
  await expect.poll(() => g.targets.count()).toBeLessThan(before)
})
