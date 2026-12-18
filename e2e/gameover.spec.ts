import { BELOW_TEXT, expect, game, test } from './fixtures'

test('losing all life shows GAME OVER with the score, and Play again returns to the start screen', async ({ page }) => {
  const g = game(page)
  await g.startButton.click()
  // Stay still without shooting: the enemies aim at the fighter
  await page.mouse.move(BELOW_TEXT.x, BELOW_TEXT.y)

  // The panel is always on the page, hidden until the game is over
  await expect(g.overTitle).toBeVisible({ timeout: 30_000 })
  await expect(g.overTitle).toHaveText('GAME OVER')
  await expect(g.overScore).toHaveText(/^\d[\d,]*$/)

  await g.againButton.click()
  await expect(g.startButton).toBeVisible()
  await expect(g.chars).toHaveCount(0)
})
